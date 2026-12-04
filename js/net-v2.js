// 同步层，三种传输按环境自动选：
//   联机 + Cloudflare  → WebSocket（/room/:code/ws）
//   联机 + 本地 Node   → SSE（/api/stream）
//   不填房间码         → BroadcastChannel（同一台电脑两个窗口）
//
// 联机地址：/?room=ABC123

const params = new URLSearchParams(location.search);
const ROOM = (params.get('room') || '').toUpperCase();
const DEV = params.has('dev'); // 场景测试版：不读也不写正式存档

export const online = !!ROOM;
export const roomCode = ROOM;

function makePid() {
  const k = 'echo2-pid';
  let v = sessionStorage.getItem(k);
  if (!v) {
    v = Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem(k, v);
  }
  return v;
}
export const pid = makePid();

let handlers = [];
let bc = null;
let ws = null;
let es = null;
let mode = null; // 'ws' | 'sse' | 'local'
let claimWaiter = null;
let everConnected = false;

export function onMessage(fn) {
  handlers.push(fn);
}

function dispatch(msg) {
  handlers.forEach((fn) => {
    try {
      fn(msg);
    } catch (e) {
      console.error(e);
    }
  });
}

// ---------------- HTTP 辅助 ----------------
const API = {
  async create() {
    const r = await fetch('/api/create', { method: 'POST' });
    if (!r.ok) throw new Error('创建房间失败');
    return (await r.json()).code;
  },
  async info(code) {
    const r = await fetch('/api/room?code=' + encodeURIComponent(code));
    return r.ok ? r.json() : null;
  },
  async claim(role) {
    const r = await fetch('/api/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: ROOM, role, pid }),
    });
    const data = await r.json().catch(() => ({}));
    return r.ok ? { ok: true, roles: data.roles } : { ok: false, error: data.error || '这个角色已经有人了' };
  },
  async send(payload) {
    await fetch('/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: ROOM, pid, payload }),
    }).catch(() => {});
  },
  async release(role) {
    await fetch('/api/release', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: ROOM, role, pid }), keepalive: true,
    }).catch(() => {});
  },
  async advance(chapter) {
    try {
      const r = await fetch('/api/advance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: ROOM, pid, chapter }),
      });
      if (!r.ok) return null;
      const d = await r.json();
      return d.advance === true;
    } catch {
      return null;
    }
  },
};

export const createRoom = () => API.create();
export const roomInfo = (code) => API.info(code);
export const claimAdvance = (chapter) => API.advance(chapter);
export const releaseRole = (role) => API.release(role);

// ---------------- 占角色 ----------------
export async function claimRole(role) {
  if (mode === 'ws' && ws && ws.readyState === WebSocket.OPEN) {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        claimWaiter = null;
        resolve({ ok: false, error: '服务器没有回应' });
      }, 5000);
      claimWaiter = (msg) => {
        clearTimeout(timer);
        claimWaiter = null;
        resolve({ ok: msg.ok, error: msg.error, roles: msg.roles });
      };
      ws.send(JSON.stringify({ type: 'claim', role }));
    });
  }
  return API.claim(role);
}

// ---------------- WebSocket ----------------
function wsUrl() {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}/room/${ROOM}/ws?pid=${encodeURIComponent(pid)}`;
}

function tryWS() {
  return new Promise((resolve) => {
    let settled = false;
    let sock;
    try {
      sock = new WebSocket(wsUrl());
    } catch {
      return resolve(false);
    }
    const done = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(ok);
    };
    const timer = setTimeout(() => {
      try {
        sock.close();
      } catch {}
      done(false);
    }, 2500);

    sock.onopen = () => {
      mode = 'ws';
      ws = sock;
      const wasConnected = everConnected;
      everConnected = true;
      done(true);
      if (wasConnected) dispatch({ type: 'net-status', status: 'reconnected' });
    };
    sock.onerror = () => done(false);
    sock.onmessage = (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (msg.type === 'claim-result' && claimWaiter) return claimWaiter(msg);
      dispatch(msg);
    };
    sock.onclose = () => {
      if (mode !== 'ws') return;
      ws = null;
      if (everConnected) dispatch({ type: 'net-status', status: 'disconnected' });
      // 掉线后重连
      setTimeout(() => {
        if (!ws) tryWS().then((ok) => ok || connectPoll());
      }, 1500);
    };
  });
}

// ---------------- 轮询（走隧道时用，任何代理都不会缓冲） ----------------
function connectPoll() {
  mode = 'poll';
  let since = null;
  const tick = async () => {
    if (mode !== 'poll') return;
    try {
      const r = await fetch('/api/poll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: ROOM, pid, since }),
      });
      if (r.ok) {
        const d = await r.json();
        since = d.seq;
        (d.messages || []).forEach((m) => {
          if (m && m.pid !== pid) dispatch(m);
        });
      }
    } catch {
      /* 网络抖一下，下一轮再试 */
    }
    if (mode === 'poll') setTimeout(tick, 700);
  };
  tick();
}

// ---------------- 本机 ----------------
function connectLocal() {
  mode = 'local';
  bc = new BroadcastChannel('echo2-room-local');
  bc.onmessage = (ev) => {
    const msg = ev.data;
    if (msg && msg.pid === pid) return;
    dispatch(msg);
  };
}

// ---------------- 对外 ----------------
export async function connect() {
  if (!online) return connectLocal();
  const ok = await tryWS();
  if (!ok) connectPoll();
}

export function send(payload) {
  const msg = { ...payload, pid };
  if (mode === 'ws' && ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
  else if (online) API.send(msg);
  else if (bc) bc.postMessage(msg);
}

// ---------------- 存档 ----------------
// 两层存档并存：
//   echo2-save        全局存档，最后一次进度（服务器休眠/换房间都能接回）
//   echo2-state-<房间码>  房间存档，同一个房间码能找回同一个房间的进度
const KEY = 'echo2-save';
const ROOM_KEY = online ? `echo2-state-${ROOM}` : null;

export function save(obj) {
  if (DEV) return;
  const payload = JSON.stringify({ ...obj, savedAt: Date.now() });
  try {
    if (ROOM_KEY) localStorage.setItem(ROOM_KEY, payload);
    else localStorage.setItem(KEY, payload);
  } catch {
    /* 存不下就算了 */
  }
}

export function load() {
  if (DEV) return null;
  const keys = [];
  if (ROOM_KEY) keys.push(ROOM_KEY); // 联机只读本房间，不把上一局结局带进新房
  else {
    keys.push(KEY);
    keys.push('echo2-state-local'); // 兼容旧版本机存档
  }
  for (const k of keys) {
    try {
      const s = localStorage.getItem(k);
      if (!s) continue;
      const parsed = JSON.parse(s);
      if (parsed && parsed.world) return parsed;
    } catch {
      /* 这条坏了看下一条 */
    }
  }
  return null;
}

export function clear() {
  if (DEV) return;
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && (k === KEY || k.startsWith('echo2-state-'))) localStorage.removeItem(k);
    }
  } catch {
    /* ignore */
  }
}

export function hasSave() {
  if (DEV) return false;
  try {
    return !!(ROOM_KEY ? localStorage.getItem(ROOM_KEY) : localStorage.getItem(KEY));
  } catch {
    return false;
  }
}
