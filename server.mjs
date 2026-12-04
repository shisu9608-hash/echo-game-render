// 《回声》联机服务器 · 零依赖
// 静态文件 + 房间 API + 轮询/SSE 转发
//
// 启动： node server.mjs [端口]
// 房间： /?room=ABC123  两个人在各自电脑上打开同一个房间码

import http from 'node:http';
import os from 'node:os';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.argv[2] || process.env.PORT || 8848);
const TTL = 1000 * 60 * 60 * 3; // 房间 3 小时不活动就清理
const ROLE_TTL = 1000 * 30; // 角色 30 秒没有心跳就释放

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
};

/** @type {Map<string, any>} */
const rooms = new Map();

function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += A[Math.floor(Math.random() * A.length)];
  return s;
}

function makeRoom(code) {
  return {
    code,
    created: Date.now(),
    seen: Date.now(),
    roles: { A: null, B: null },
    presence: new Map(),
    advanceFor: null,
    advanceAt: 0,
    clients: new Map(),
    log: [],
    seq: 0,
    last: null,
  };
}

function getRoom(code) {
  const r = rooms.get(code);
  if (!r) return null;
  r.seen = Date.now();
  return r;
}

function roomMissing(res) {
  return json(res, 404, { error: '房间不存在或已过期，请让房主重新创建。' });
}

function touch(room, pid) {
  if (pid) room.presence.set(pid, Date.now());
}

function releaseStaleRoles(room) {
  let changed = false;
  const now = Date.now();
  for (const role of ['A', 'B']) {
    const holder = room.roles[role];
    if (!holder) continue;
    const last = room.presence.get(holder) || 0;
    if (now - last > ROLE_TTL) {
      room.roles[role] = null;
      room.presence.delete(holder);
      changed = true;
    }
  }
  return changed;
}

function createRoom() {
  let code = newCode();
  while (rooms.has(code)) code = newCode();
  const room = makeRoom(code);
  rooms.set(code, room);
  return room;
}

// 把消息写进房间日志，轮询的客户端按 seq 取
function push(room, payload) {
  room.seq += 1;
  room.log.push({ seq: room.seq, payload });
  if (room.log.length > 300) room.log.shift();
  if (payload && (payload.type === 'state' || payload.type === 'snapshot')) room.last = payload;
}

function json(res, status, body) {
  const s = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(s);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > 1 << 20) return reject(new Error('too large'));
      data += c;
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new Error('bad json'));
      }
    });
    req.on('error', reject);
  });
}

function broadcast(room, senderPid, payload) {
  const line = `data: ${JSON.stringify(payload)}\n\n`;
  for (const [pid, res] of room.clients) {
    if (pid === senderPid) continue;
    try {
      res.write(line);
    } catch {
      /* 断开的连接交给 close 处理 */
    }
  }
}

// ---------------- 静态文件 ----------------
// 不对外的文件：剧透文档、服务端源码、工具
const DENY = [
  /^\/[^/]+\.md$/i,
  /^\/server\.mjs$/i,
  /^\/worker\.mjs$/i,
  /^\/wrangler\.toml$/i,
  /^\/start\.cmd$/i,
  /^\/联机\.mjs$/i,
  /^\/联机\.cmd$/i,
  /^\/package\.json$/i,
  /^\/package-lock\.json$/i,
  /^\/\.assetsignore$/i,
  /^\/tools\//i,
  /^\/test\//i,
  /^\/\.node\//i,
  /^\/node_modules\//i,
  /^\/cloudflared[^/]*\.exe$/i,
];

async function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (rel === '/' || rel === '') rel = '/index.html';
  if (DENY.some((re) => re.test(rel))) return notFound(res);
  const full = path.join(ROOT, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
  if (!full.startsWith(ROOT)) return notFound(res);
  try {
    const st = await stat(full);
    if (st.isDirectory()) return notFound(res);
    const buf = await readFile(full);
    const ext = path.extname(full).toLowerCase();

    // 开发期防缓存：JS/HTML 里的互相引用自动带时间戳，
    // 浏览器永远拿不到旧模块
    if (ext === '.js' || ext === '.mjs') {
      const v = Math.floor(st.mtimeMs / 1000);
      const src = buf
        .toString('utf8')
        .replace(/(from\s*['"])(\.\/[^'"?]+\.js)(?:\?[^'"]*)?(['"])/g, `$1$2?v=${v}$3`)
        .replace(/(import\s*\(\s*['"])(\.\/[^'"?]+\.js)(?:\?[^'"]*)?(['"])/g, `$1$2?v=${v}$3`);
      const out = Buffer.from(src, 'utf8');
      res.writeHead(200, {
        'Content-Type': 'text/javascript; charset=utf-8',
        'Content-Length': out.length,
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      });
      return res.end(out);
    }

    if (ext === '.html') {
      const v = Math.floor(st.mtimeMs / 1000);
      const src = buf.toString('utf8').replace(/(src|href)="(?!https?:)([^"?]+\.(?:js|css))"/g, `$1="$2?v=${v}"`);
      const out = Buffer.from(src, 'utf8');
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': out.length,
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      });
      return res.end(out);
    }

    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': buf.length,
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      Pragma: 'no-cache',
      Expires: '0',
    });
    res.end(buf);
  } catch {
    notFound(res);
  }
}

function notFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('404');
}

// ---------------- 主入口 ----------------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  const p = url.pathname;

  try {
    // 建房间
    if (p === '/api/create' && req.method === 'POST') {
      const room = createRoom();
      return json(res, 200, { code: room.code });
    }

    // 房间信息
    if (p === '/api/room' && req.method === 'GET') {
      const code = url.searchParams.get('code') || '';
      const room = getRoom(code);
      if (!room) return json(res, 404, { error: '房间还没建' });
      return json(res, 200, {
        code: room.code,
        roles: room.roles,
        players: [...room.clients.keys()],
        hasState: !!room.last,
        state: room.last || null,
      });
    }

    // 占角色
    if (p === '/api/claim' && req.method === 'POST') {
      const body = await readBody(req);
      const room = getRoom(String(body.code || ''));
      if (!room) return roomMissing(res);
      const role = body.role === 'A' ? 'A' : body.role === 'B' ? 'B' : null;
      if (!role) return json(res, 400, { error: '角色不对' });
      const pid = String(body.pid || '');
      if (!pid) return json(res, 400, { error: '缺少 pid' });
      touch(room, pid);
      releaseStaleRoles(room);

      const holder = room.roles[role];
      if (holder && holder !== pid) return json(res, 409, { error: '这个角色已经有人了' });
      const other = role === 'A' ? 'B' : 'A';
      if (room.roles[other] === pid) room.roles[other] = null;
      room.roles[role] = pid;
      broadcast(room, pid, { type: 'roles', roles: room.roles });
      return json(res, 200, { ok: true, roles: room.roles, state: room.last || null });
    }

    if (p === '/api/release' && req.method === 'POST') {
      const body = await readBody(req);
      const room = getRoom(String(body.code || ''));
      if (!room) return json(res, 200, { ok: true });
      const pid = String(body.pid || '');
      const role = body.role === 'A' ? 'A' : body.role === 'B' ? 'B' : null;
      if (role && room.roles[role] === pid) {
        room.roles[role] = null;
        room.presence.delete(pid);
        broadcast(room, pid, { type: 'roles', roles: room.roles });
      }
      return json(res, 200, { ok: true, roles: room.roles });
    }

    // SSE 长连接（本机/局域网用，隧道会被缓冲，所以主用轮询）
    if (p === '/api/stream' && req.method === 'GET') {
      const code = url.searchParams.get('code') || '';
      const pid = url.searchParams.get('pid') || '';
      const room = getRoom(code);
      if (!room) return roomMissing(res);
      touch(room, pid);
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.write('retry: 2000\n\n');
      res.write(`data: ${JSON.stringify({ type: 'hello', roles: room.roles })}\n\n`);
      if (room.last) res.write(`data: ${JSON.stringify({ type: 'state', payload: room.last })}\n\n`);

      room.clients.set(pid, res);
      broadcast(room, pid, { type: 'peer', pid, online: true });

      const hb = setInterval(() => {
        try {
          res.write(': ping\n\n');
        } catch {
          /* ignore */
        }
      }, 25000);

      req.on('close', () => {
        clearInterval(hb);
        room.clients.delete(pid);
        room.presence.delete(pid);
        if (room.roles.A === pid) room.roles.A = null;
        if (room.roles.B === pid) room.roles.B = null;
        broadcast(room, pid, { type: 'peer', pid, online: false });
      });
      return;
    }

    // 轮询取消息
    if (p === '/api/poll' && req.method === 'POST') {
      const body = await readBody(req);
      const room = getRoom(String(body.code || ''));
      if (!room) return roomMissing(res);
      const pid = String(body.pid || '');
      touch(room, pid);
      const since = body.since === null || body.since === undefined ? null : Number(body.since);
      if (since === null) return json(res, 200, { seq: room.seq, messages: [], roles: room.roles });
      const messages = room.log
        .filter((m) => m.seq > since)
        .map((m) => m.payload)
        .filter((m) => !m || m.pid !== pid);
      return json(res, 200, { seq: room.seq, messages, roles: room.roles });
    }

    // 章节推进锁：两个人同时点继续，只允许一个人真正推进
    if (p === '/api/advance' && req.method === 'POST') {
      const body = await readBody(req);
      const room = getRoom(String(body.code || ''));
      if (!room) return roomMissing(res);
      const pid = String(body.pid || '');
      touch(room, pid);
      const chapter = String(body.chapter || '');
      if (!chapter) return json(res, 400, { error: '缺少章节' });
      const now = Date.now();
      if (room.advanceFor === chapter && now - room.advanceAt < 8000) {
        return json(res, 200, { advance: false });
      }
      room.advanceFor = chapter;
      room.advanceAt = now;
      return json(res, 200, { advance: true });
    }

    // 发消息
    if (p === '/api/send' && req.method === 'POST') {
      const body = await readBody(req);
      const room = getRoom(String(body.code || ''));
      if (!room) return roomMissing(res);
      const pid = String(body.pid || '');
      touch(room, pid);
      const payload = body.payload;
      if (payload && payload.type === 'reset') {
        room.last = null;
        room.log = [];
        room.seq = 0;
        room.roles = { A: null, B: null };
        room.presence.clear();
        room.advanceFor = null;
        room.advanceAt = 0;
      } else if (payload) {
        push(room, { ...payload, pid });
      }
      broadcast(room, pid, payload);
      return json(res, 200, { ok: true });
    }

    return serveStatic(req, res, p);
  } catch (e) {
    return json(res, 500, { error: String(e.message || e) });
  }
});

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (releaseStaleRoles(room)) broadcast(room, null, { type: 'roles', roles: room.roles });
    if (now - room.seen > TTL) rooms.delete(code);
  }
}, 5000).unref();

server.listen(PORT, () => {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const list of Object.values(nets)) {
    for (const n of list || []) {
      if (n.family === 'IPv4' && !n.internal) ips.push(n.address);
    }
  }
  console.log('回声 · 服务器已启动');
  if (process.env.RENDER) {
    console.log(`  端口 ${PORT}（Render 托管）`);
  } else {
    console.log(`  本机：     http://127.0.0.1:${PORT}/`);
    for (const ip of ips) console.log(`  局域网：   http://${ip}:${PORT}/`);
  }
  console.log('');
  console.log('  两个人都打开这个地址，一方点「创建联机房间」，把房间码给对方。');
});
