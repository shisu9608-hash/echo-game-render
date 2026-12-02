// ============================================================
//  主控：场景、证据板、询问、章节、同步
// ============================================================
import * as L from './logic.js';
import * as Net from './net.js';
import * as An from './anim.js';
import * as Room from './room.js';
import * as Sfx from './audio.js';
import { bodySvg, bodyLayer, BODY_REGIONS } from './body.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

const S = {
  me: null,
  world: null,
  players: { A: null, B: null },
  equipped: null,
  busy: false,
  lastPeerAt: 0,
  hintTimer: 0,
  submitTimer: 0,
  roomKey: '',
  askSid: null,
  peerAnimUntil: 0,
  endShown: false,
  finaleShown: false,
};

const other = () => (S.me === 'A' ? 'B' : 'A');
const me = () => (S.me ? S.players[S.me] : null);

window.addEventListener('error', (e) => {
  document.body.dataset.bootError = String(e.message || e.error || 'unknown');
  showFatal(String(e.message || e.error || 'unknown'));
});
window.addEventListener('unhandledrejection', (e) => {
  const msg = e.reason && e.reason.message ? e.reason.message : String(e.reason);
  document.body.dataset.bootError = msg;
  showFatal(msg);
});

// 出错直接糊在屏幕上，方便远程排查
function showFatal(msg) {
  let el = document.getElementById('fatal');
  if (!el) {
    el = document.createElement('div');
    el.id = 'fatal';
    document.body.appendChild(el);
  }
  if (el.dataset.msg === msg) return;
  el.dataset.msg = msg;
  el.textContent = '运行出错：' + msg;
}

// ---------------- 合并 ----------------
function mergePlayer(a, b) {
  if (!a) return b;
  if (!b) return a;
  return {
    role: a.role,
    inv: { ...a.inv, ...b.inv },
    asked: { ...a.asked, ...b.asked },
    judged: { ...(a.judged || {}), ...(b.judged || {}) },
    confront: { ...(a.confront || {}), ...(b.confront || {}) },
    finale: a.finale || b.finale || null,
    room: b.room !== undefined ? b.room : a.room,
    pos: b.pos || a.pos,
    intuition: Math.min(a.intuition, b.intuition),
    submitAt: Math.max(a.submitAt || 0, b.submitAt || 0),
    submitCh: (a.submitAt || 0) >= (b.submitAt || 0) ? a.submitCh : b.submitCh,
  };
}

function mergeWorld(a, b) {
  if (!a) return b;
  if (!b) return a;
  const newer = (a.rev || 0) >= (b.rev || 0) ? a : b;
  return {
    rev: Math.max(a.rev || 1, b.rev || 1),
    chapter: newer.chapter,
    room: newer.room,
    flags: { ...(a.flags || {}), ...(b.flags || {}) },
    ended: a.ended || b.ended || null,
    ending: newer.ending || a.ending || b.ending || null,
    claim: Math.max(a.claim || 0, b.claim || 0),
    since: Math.max(a.since || 0, b.since || 0),
  };
}

function snapshot() {
  return { type: 'snapshot', world: S.world, players: S.players, role: S.me };
}

function commit() {
  Net.save({ world: S.world, players: S.players });
  Net.send(snapshot());
  render();
}

function adopt(msg) {
  S.lastPeerAt = Date.now();
  S.world = mergeWorld(S.world, msg.world);
  S.players.A = mergePlayer(S.players.A, msg.players?.A);
  S.players.B = mergePlayer(S.players.B, msg.players?.B);
  render();
}

// ---------------- 记录 / 提示 ----------------
function log(text, cls = '') {
  const li = document.createElement('li');
  li.className = cls;
  li.innerHTML = text;
  const list = $('#log-list');
  list.appendChild(li);
  while (list.children.length > 60) list.firstElementChild.remove();
  list.scrollTop = list.scrollHeight;
}

function toast(text, kind = '', ms = 4600) {
  if (kind === 'bad') Sfx.error();
  const box = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.textContent = text;
  box.appendChild(el);
  while (box.children.length > 4) box.firstElementChild.remove();
  setTimeout(() => {
    el.style.transition = 'opacity .4s, transform .4s';
    el.style.opacity = '0';
    el.style.transform = 'translateX(16px)';
    setTimeout(() => el.remove(), 420);
  }, ms);
}

function emit(text) {
  if (!S.me) return;
  log(`<b>${L.ROLE_INFO[S.me].name}</b> ${text}`, 'mine');
  Net.send({ type: 'event', role: S.me, text });
}

// ---------------- 渲染 ----------------
function myRoomId() {
  const p = me();
  return (p && p.room) || S.world.room;
}

function peerRoomId() {
  const o = S.players[other()];
  return o ? o.room || S.world.room : null;
}

function render() {
  const p = me();
  if (!p || !S.world) return;

  const badge = $('#role-badge');
  badge.textContent = `${L.ROLE_INFO[S.me].name} · ${L.ROLE_INFO[S.me].title}`;
  badge.className = 'badge role-' + S.me;
  $('#intuition-count').textContent = p.intuition;

  // 对方在线：靠心跳判断，静止不发声也算在线
  const online = S.lastPeerAt && Date.now() - S.lastPeerAt < 8000;
  const peerEl = $('#peer-status');
  if (S.netDown) {
    peerEl.textContent = '服务器连接中…';
    peerEl.className = 'peer';
  } else if (online) {
    peerEl.textContent = `${L.ROLE_INFO[other()].name} 在线`;
    peerEl.className = 'peer online';
  } else {
    peerEl.textContent = `${L.ROLE_INFO[other()].name} 未连接`;
    peerEl.className = 'peer';
  }

  if (S.roomKey !== myRoomId()) buildProps();
  markTakenProps();
  $$('.hot').forEach((el) => el.classList.toggle('is-live', isLive(el.dataset.h)));
  renderHotbar();
  $('#chapter-label').textContent = L.currentChapter(S.world).title;

  if (document.getElementById('ov-board').classList.contains('open')) renderBoard();
  if (S.world.ended === 'chapter' && !S.endShown) showChapterEnd();
  else if (S.world.ended === 'finale' && !S.endShown) showEnding();
  else if (L.isFinale(S.world) && !S.endShown) openFinale();
}

function isLive(id) {
  return L.liveHotspots(S.world, me()).includes(id);
}

function buildProps() {
  const p = me();
  const room = L.roomOf(S.world, p);
  const scene = $('#scene');
  scene.dataset.room = room.scene || myRoomId();

  // 有生成好的场景图就用图，没有就用 SVG 房间
  const photo = $('#room-photo');
  if (photo) {
    const rid = myRoomId();
    photo.onload = () => {
      photo.hidden = false;
      $('#room').style.visibility = 'hidden';
      scene.dataset.photo = '1';
    };
    photo.onerror = () => {
      photo.hidden = true;
      $('#room').style.visibility = '';
      delete scene.dataset.photo;
    };
    photo.src = `assets/rooms/${rid}.png?v=${Date.now()}`;
  }

  $('#props').innerHTML = room.props ? room.props() : '';
  ensureTags();
  bindHotspots();
  markTakenProps();

  const peerRole = other();
  const peer = S.players[peerRole];
  const peerOnline = S.lastPeerAt && Date.now() - S.lastPeerAt < 8000;
  const sameRoom = !!peer && peerRoomId() === myRoomId();
  An.useRoom(room.spots, room.npcs || [], {
    me: S.me,
    peerHere: sameRoom,
    peerPos: sameRoom ? peer.pos || room.spots?.[peerRole] : null,
  });
  // 搭档不在线时留在原地，只是变暗，不再凭空消失
  const peerEl = document.getElementById('actor-' + peerRole);
  if (peerEl) peerEl.classList.toggle('offline', !peerOnline);
  S.roomKey = myRoomId();
}

// ---------------- 场景转场 ----------------
const delay = (ms) => new Promise((res) => setTimeout(res, ms));
const transitionEl = () => document.getElementById('room-transition');

function setTransitionCaption() {
  const el = transitionEl();
  if (!el || !S.world) return;
  const room = S.me ? L.roomOf(S.world, me()) : null;
  el.querySelector('#rt-kicker').textContent = L.currentChapter(S.world).title;
  el.querySelector('#rt-name').textContent = room?.name || '';
}

// 首次进入：黑场已经盖好，房名浮出、停留、再淡出
async function playRoomIntro() {
  const el = transitionEl();
  if (!el) return;
  if (S.devRoom) {
    el.classList.remove('cover', 'show', 'leaving');
    $('#scene').classList.remove('scene-veiled');
    return;
  }
  $('#scene').classList.add('scene-veiled');
  el.classList.remove('leaving', 'show');
  el.classList.add('cover');
  await delay(60);
  setTransitionCaption();
  el.classList.add('show');
  await delay(900);
  el.classList.add('leaving');
  await delay(1400);
  el.classList.remove('cover', 'show', 'leaving');
  $('#scene').classList.remove('scene-veiled');
}

// 换房间：先黑场，换完再显示新房名，最后淡出
async function coverRoomChange(apply) {
  const el = transitionEl();
  if (!el || S.devRoom) {
    apply();
    return;
  }
  $('#scene').classList.add('scene-veiled');
  el.classList.remove('leaving', 'show');
  el.classList.add('cover');
  await delay(340);
  apply();
  setTransitionCaption();
  el.classList.add('show');
  await delay(900);
  el.classList.add('leaving');
  await delay(1400);
  el.classList.remove('cover', 'show', 'leaving');
  $('#scene').classList.remove('scene-veiled');
}

// 保证每个可交互物件都有名字标签，缺的自动补
function ensureTags() {
  $$('#props .hot').forEach((el) => {
    if (el.querySelector('.tag')) return;
    const h = L.hotspotOf(S.world, me(), el.dataset.h);
    if (!h) return;
    const s = document.createElement('span');
    s.className = 'tag';
    s.textContent = h.label || el.dataset.h;
    el.appendChild(s);
  });
}

// 已经被人拿走的东西：不该在换房间后重新长出来
function markTakenProps() {
  const held = new Set();
  ['A', 'B'].forEach((r) => Object.keys(S.players[r]?.inv || {}).forEach((id) => held.add(id)));
  $$('#props .hot').forEach((el) => {
    const h = L.hotspotOf(S.world, me(), el.dataset.h);
    if (!h?.take) return;
    const ids = L.takeIds(h);
    if (!ids.length || !ids.every((id) => held.has(id))) return;
    // 整件被带走的物件直接消失；容器类只做灰化
    el.classList.add(h.vanish ? 'gone' : 'taken');
  });
}

// ---------------- 场景交互 ----------------
function bindHotspots() {
  $$('.hot').forEach((el) => {
    const id = el.dataset.h;
    let downX = 0, downY = 0, active = false;
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || S.busy) return;
      active = true;
      downX = e.clientX;
      downY = e.clientY;
    });
    el.addEventListener('pointerup', (e) => {
      if (!active) return;
      active = false;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 12) return;
      onClick(id);
    });
    el.addEventListener('pointercancel', () => { active = false; });
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const r = L.actLook(S.world, me(), id);
      toast(r.title ? `${r.title}：${r.text}` : '……', 'look', 4200);
    });
  });
}

async function walkTo(h) {
  const spot = h.spot || { x: 50, y: 90 };
  await walkMeTo(spot.x, spot.y);
}

// 动作同步：自己播动画的同时，让对面按同样的动作播一遍
function emitAnim(kind, data = {}) {
  if (!S.me) return;
  Net.send({ type: 'anim', role: S.me, room: myRoomId(), kind, ...data });
}

async function walkMeTo(x, y) {
  const from = An.posOf(S.me);
  const ms = An.walkMs(S.me, { x, y });
  emitAnim(ms > 0 ? 'walk' : 'place', { x, y, ms, from });
  await An.goTo(S.me, x, y);
}

async function bendMe(ms = 500, deg = 16) {
  emitAnim('bend', { ms, deg });
  await An.bend(S.me, ms, deg);
}

async function gestureMe(name = 'talk', ms = 500) {
  emitAnim('gesture', { name, ms });
  await An.gesture(S.me, name, ms);
}

async function onClick(id) {
  if (S.busy) return;
  Sfx.tap();
  const p = me();
  const h = L.hotspotOf(S.world, me(), id);
  if (!h) return;
  if (S.equipped) return useEquipped(id);
  if (h.goto) return goRoom(id, h);
  if (h.judge) {
    if (p.role !== 'B') return lookAt(id, h);
    return openJudge(h.judge);
  }
  if (h.exam) {
    if (p.role !== 'B') return lookAt(id, h);
    return openExam();
  }

  const canTake = L.canTake(S.world, p, id);
  if (canTake) return takeAt(id, h);
  return lookAt(id, h);
}

async function goRoom(id, h) {
  if (S.busy) return;
  S.busy = true;
  try {
    if (h.spot) await walkMeTo(h.spot.x, h.spot.y);
    closeAll();
    await coverRoomChange(() => {
      // 只改自己的房间，对方不受影响
      S.players[S.me].room = h.goto;
      S.players[S.me].pos = null;
      S.world.rev++;
      S.roomKey = '';
      commit();
      log(`移动到：${L.roomOf(S.world, me()).name}`, 'mine');
    });
  } finally {
    S.busy = false;
  }
}

async function takeAt(id, h) {
  S.busy = true;
  try {
    await walkTo(h);
    await bendMe(420, 16);
    const r = L.actTake(S.world, me(), id);
    if (!r.ok) {
      if (r.msg) toast(r.msg, 'bad');
      return;
    }
    emit(`取得「${L.EVID[r.got]?.label || '物证'}」`);
    toast(r.msg || '收好了。');
    Sfx.pickup();
    commit();
  } finally {
    S.busy = false;
  }
}

async function lookAt(id, h) {
  const p = me();
  const pre = h.take && h.take.role !== p.role && !L.has(p, h.take.id) ? h.take.deny : null;
  S.busy = true;
  try {
    await walkTo(h);
    const r = L.actLook(S.world, me(), id);
    toast((r.title ? r.title + '｜' : '') + r.text + (r.tip ? '　' + r.tip : ''), 'look', 5600);
    if (pre) toast(pre, 'bad');
  } finally {
    S.busy = false;
  }
}

async function useEquipped(hotId) {
  const r = L.actUse(S.world, me(), S.equipped, hotId);
  if (!r.ok) {
    if (r.msg) toast(r.msg, 'bad');
    return;
  }
  toast(r.msg);
  Sfx.pickup();
  commit();
}

// ---------------- 装备栏 ----------------
function renderHotbar() {
  const bar = $('#hotbar');
  const p = me();
  if (!bar || !p) return;
  // 角色专用工具，不是背包物品
  const items = Object.entries(L.TOOLS)
    .filter(([, t]) => !t.role || t.role === p.role)
    .map(([id, t]) => ({ id, ...t }));
  if (S.equipped && !items.some((i) => i.id === S.equipped)) S.equipped = null;

  if (!items.length) {
    bar.innerHTML = '<span class="hotbar-empty">本角色没有装备</span>';
    $('#scene').classList.remove('equipped');
    return;
  }
  bar.innerHTML =
    items
      .map(
        (i) =>
          `<button class="slot${S.equipped === i.id ? ' on' : ''}" data-item="${i.id}" title="${i.desc}">
             <span class="slot-glyph">${i.glyph || i.label.slice(0, 1)}</span>
             <span class="slot-name">${i.label}</span>
           </button>`
      )
      .join('') +
    `<span class="hotbar-tip">${
      S.equipped ? `已装备「${L.labelOf(S.equipped)}」　左键作用于目标　Esc 卸下` : '点一件装备，再点目标使用'
    }</span>`;
  $$('#hotbar .slot').forEach((b) => {
    b.onclick = () => {
      Sfx.tap();
      S.equipped = S.equipped === b.dataset.item ? null : b.dataset.item;
      renderHotbar();
      if (S.equipped) toast(`已装备「${L.labelOf(S.equipped)}」，左键点目标使用。`, '', 3000);
    };
  });
  $('#scene').classList.toggle('equipped', !!S.equipped);
}

// ---------------- 证据板 ----------------
const KIND_ORDER = [
  ['keyword', '关键词'],
  ['object', '物证'],
  ['trace', '痕迹'],
  ['negative', '否定证据'],
  ['conflict', '矛盾'],
];

function evIcon(kind, size = 26) {
  const head = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"`;
  switch (kind) {
    case 'keyword':
      return `<svg ${head}><path d="M10 7c-2.6 0-4 1.9-4 4.2V18h5.2v-6.6H8.6c0-1.7.9-2.7 2.2-2.7z" fill="currentColor" stroke="none"/><path d="M18 7c-2.6 0-4 1.9-4 4.2V18h5.2v-6.6h-2.4c0-1.7.9-2.7 2.2-2.7z" fill="currentColor" stroke="none"/></svg>`;
    case 'object':
      return `<svg ${head}><rect x="9" y="8.5" width="6" height="10.5" rx="1.6"/><path d="M10.2 8.5V5.8h3.6v2.7"/></svg>`;
    case 'trace':
      return `<svg ${head}><ellipse cx="12" cy="12" rx="4.6" ry="7"/><ellipse cx="12" cy="12" rx="2.2" ry="3.4"/><path d="M12 5v1.4M12 17.6V19"/></svg>`;
    case 'negative':
      return `<svg ${head}><circle cx="12" cy="12" r="7.4"/><path d="M8.8 15.2l6.4-6.4"/></svg>`;
    case 'conflict':
      return `<svg ${head}><path d="M12 5.4l6.8 13H5.2z"/><path d="M12 10.4v3.2"/><circle cx="12" cy="15.9" r="0.7" fill="currentColor" stroke="none"/></svg>`;
    default:
      return `<svg ${head}><circle cx="12" cy="12" r="7"/></svg>`;
  }
}

function evCard(e) {
  const card = document.createElement('div');
  card.className = 'card k-' + e.kind;
  card.innerHTML = `<span class="card-icon k-${e.kind}">${evIcon(e.kind, 22)}</span>
    <span class="card-body"><span class="card-name">${e.label}</span><span class="card-desc">${e.desc}</span></span>`;
  return card;
}

function evidencePane(title, player, cls) {
  const wrap = document.createElement('div');
  wrap.className = 'pane ' + cls;
  const list = player ? L.invList(player) : [];
  const head = document.createElement('div');
  head.className = 'pane-head';
  head.innerHTML = `${title}<span class="pane-count">${list.length}</span>`;
  wrap.appendChild(head);

  if (!list.length) {
    const d = document.createElement('div');
    d.className = 'col-empty';
    d.textContent = '—';
    wrap.appendChild(d);
    return wrap;
  }

  KIND_ORDER.forEach(([kind, label]) => {
    const items = list.filter((e) => e.kind === kind);
    if (!items.length) return;
    const sec = document.createElement('div');
    sec.className = 'pane-sec';
    const h = document.createElement('div');
    h.className = 'col-head';
    h.textContent = label;
    sec.appendChild(h);
    items.forEach((e) => sec.appendChild(evCard(e)));
    wrap.appendChild(sec);
  });
  return wrap;
}

function renderBoard() {
  const cols = $('#board-cols');
  cols.innerHTML = '';
  cols.appendChild(evidencePane(`我 · ${L.ROLE_INFO[S.me].name}`, me(), 'mine'));
  cols.appendChild(evidencePane(`对方 · ${L.ROLE_INFO[other()].name}`, S.players[other()], 'peer'));
  renderConclude();
}

function renderConclude() {
  const p = me();
  const w = S.world;
  const ch = L.currentChapter(w);
  if (!ch.verdict) {
    $('#conclude').innerHTML = '<h3>本章</h3><p class="sub">这一章不需要结案。</p>';
    return;
  }
  const need = L.needsFor(w, S.me);
  const peerReady = L.canConclude(w, S.players[other()]);
  const ready = L.canConclude(w, p);
  const peerName = S.me === 'A' ? '乙' : '甲';

  const reqs = need
    .map((id) => `<div class="req ${L.has(p, id) ? 'done' : ''}"><span class="dot"></span>${L.EVID[id]?.label || id}</div>`)
    .join('');

  $('#conclude').innerHTML = `
    <h3>${ch.verdict.question}</h3>
    <p class="sub">两个人都得把手按下去，而且必须在同一个窗口期内。</p>
    <div class="col-head">我这边</div>
    ${reqs}
    <div class="peer-req">
      <div class="col-head">${peerName}那边</div>
      <span class="state ${peerReady ? 'ready' : ''}">${peerReady ? '已齐备' : '未齐备'}</span>
    </div>
    <button class="btn btn-primary" id="btn-submit" ${ready ? '' : 'disabled'}>提交合议</button>
    <div class="submit-note" id="submit-note">${ready ? '证据齐备，等待对方确认。' : '证据不足。'}</div>
  `;
  const btn = $('#btn-submit');
  if (btn) btn.onclick = doSubmit;
}

async function doSubmit() {
  if (S.busy) return;
  const r = L.actSubmit(S.world, S.players, S.me);
  if (!r.ok) return toast(r.msg, 'bad');
  S.busy = true;
  try {
    emit('提交合议');
    commit();
    if (r.ended) return showChapterEnd();
    Sfx.confirm();
    toast(r.msg);
    startSubmitCountdown();
  } finally {
    S.busy = false;
  }
}

function startSubmitCountdown() {
  clearInterval(S.submitTimer);
  const paint = (n) => {
    const el = $('#submit-note');
    if (el) el.textContent = `已确认，剩余 ${n} 秒。`;
  };
  let left = Math.ceil(L.SUBMIT_WINDOW / 1000);
  paint(left);
  S.submitTimer = setInterval(() => {
    left--;
    if (S.world.ended === 'chapter') {
      clearInterval(S.submitTimer);
      return;
    }
    if (left <= 0) {
      clearInterval(S.submitTimer);
      const p = me();
      if (p && p.submitAt) {
        p.submitAt = 0;
        commit();
        toast('确认超时，本轮无效。', 'bad');
      }
      return;
    }
    paint(left);
    Sfx.tick(left <= 3);
  }, 1000);
}

// ---------------- 判断 ----------------
function openJudge() {
  const j = L.judgeOf(S.world);
  if (!j) return;
  const p = me();
  $('#judge-q').textContent = j.question;
  $('#judge-clue').textContent = j.clue ? '线索：' + j.clue : '';
  $('#judge-result').textContent = '';
  const box = $('#judge-opts');
  box.innerHTML = '';
  const missing = (j.need || []).filter((id) => !L.has(p, id));
  if (missing.length) {
    $('#judge-result').textContent = '先把两个数都拿到手（缺：' + missing.map((id) => L.EVID[id]?.label || id).join('、') + '）。';
  }
  j.options.forEach((o) => {
    const b = document.createElement('button');
    b.className = 'judge-opt';
    b.textContent = o.label;
    b.disabled = missing.length > 0;
    b.onclick = () => doJudge(o.id);
    box.appendChild(b);
  });
  open('ov-judge');
}

function doJudge(choiceId) {
  const r = L.actJudge(S.world, me(), choiceId);
  if (!r.ok) {
    $('#judge-result').textContent = r.msg;
    return;
  }
  $('#judge-result').textContent = r.text;
  if (r.right) {
    emit('下了结论');
    $$('#judge-opts .judge-opt').forEach((b) => (b.disabled = true));
    commit();
  }
}

// ---------------- 验尸 ----------------
async function openExam() {
  if (S.busy) return;
  const h = L.hotspotOf(S.world, me(), 'body');
  S.busy = true;
  try {
    await walkTo(h);
    await bendMe(500, 18);
  } finally {
    S.busy = false;
  }
  open('ov-body');
}

function renderExam() {
  const p = me();
  const wrap = $('#exam-body');
  wrap.innerHTML = `<div class="exam-tilt">${bodyLayer()}</div>`;
  const tilt = wrap.querySelector('.exam-tilt');
  BODY_REGIONS.forEach((r) => {
    const done = L.examDone(p, r.id);
    const b = document.createElement('button');
    b.className = 'exam-region' + (done ? ' done' : '');
    b.style.left = r.x + '%';
    b.style.top = r.y + '%';
    b.style.width = r.w + '%';
    b.style.height = r.h + '%';
    b.innerHTML = `<span>${r.label}</span>`;
    b.onclick = () => doExam(r);
    tilt.appendChild(b);
  });
  const last = $('#exam-text');
  if (!last.textContent) last.textContent = '点击身体分区检验。';
}

function doExam(r) {
  const p = me();
  const res = L.actExam(S.world, p, r.id);
  if (!res.ok) {
    // 已经验过的地方，再点一次只回看记录，不重复记
    if (L.examDone(p, r.id)) {
      $('#exam-text').textContent = r.text;
      return;
    }
    return toast(res.msg, 'bad');
  }
  $('#exam-text').textContent = res.text;
  emit(`验尸：${r.label}`);
  renderExam();
  renderBoard();
  commit();
}
// ---------------- 询问 ----------------
function renderAsk() {
  const p = me();
  const s = L.SUSPECTS[S.askSid];
  if (!s) return;
  $('#ask-name').textContent = s.name;
  $('#ask-title').textContent = s.title + ' · ' + s.intro;
  const box = $('#qlist');
  box.innerHTML = '';
  s.topics
    .filter((t) => !t.ch || t.ch === S.world.chapter)
    .filter((t) => !t.requires || t.requires(S.world, p))
    .forEach((q) => {
    const asked = !!p.asked[S.askSid + ':' + q.id];
    const b = document.createElement('button');
    b.className = 'qcard' + (asked ? ' asked' : '');
    b.disabled = asked;
    b.innerHTML = `<span class="q-topic">${q.text}</span><span class="q-note">${
      asked ? '已问询' : '仅得一句回答'
    }</span>`;
    b.onclick = () => doAsk(S.askSid, q);
    box.appendChild(b);
  });
  const locked = L.lockedTopics(S.world, p, S.askSid);
  if (locked) {
    const d = document.createElement('div');
    d.className = 'q-locked';
    d.textContent = `他还有 ${locked} 句话没说。`;
    box.appendChild(d);
  }
}

function doAsk(sid, q) {
  const r = L.actAsk(S.world, me(), sid, q.id);
  if (!r.ok) return toast(r.msg, 'bad');
  $('#answer-box').hidden = false;
  $('#answer-quote').textContent = '「' + r.answer + '」';
  $('#answer-key').innerHTML =
    '记下：' + r.grant.map((id) => `<b>${L.EVID[id]?.label || id}</b>`).join('、') + `<br><span class="muted">${r.hint}</span>`;
  emit(`问询 ${L.SUSPECTS[sid].name}`);
  renderAsk();
  Sfx.page();
  commit();
}

// 问话站位：站到对方侧边，避开被问的人和旁边的 NPC / 搭档
function talkSpot(npc) {
  const p = An.posOf(S.me) || { x: 50, y: 90 };
  const room = L.roomOf(S.world, me());
  const avoid = (room.npcs || [])
    .filter((n) => n.id !== npc.id)
    .map((n) => ({ x: n.spot.x, y: n.spot.y }));
  const partner = S.players[other()];
  if (partner && partner.room === myRoomId()) {
    const pp = An.posOf(other());
    if (pp) avoid.push({ x: pp.x, y: pp.y });
  }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const pref = p.x <= npc.spot.x ? [-10, 10, -7, 7, -13, 13, -16, 16] : [10, -10, 7, -7, 13, -13, 16, -16];
  const free = (x, y) => {
    if (Math.abs(x - npc.spot.x) < 8.8) return false;
    return avoid.every((o) => Math.abs(x - o.x) >= 8.8);
  };
  for (const dy of [0, 3, -2, 5]) {
    for (const dx of pref) {
      const x = clamp(npc.spot.x + dx, 6, 94);
      const y = clamp(npc.spot.y + dy, 5, 96);
      if (free(x, y)) return { x, y };
    }
  }
  const side = p.x <= npc.spot.x ? -1 : 1;
  return { x: clamp(npc.spot.x + side * 12, 6, 94), y: clamp(npc.spot.y + 3, 5, 96) };
}

async function approachNpc(npc) {
  const spot = talkSpot(npc);
  if (!An.isNear(S.me, spot, 2.4)) await walkMeTo(spot.x, spot.y);
  An.faceTo(S.me, npc.spot.x);
  An.faceTo(npc.slot, An.posOf(S.me).x);
  await gestureMe('talk', 420);
}

async function openAsk(sid) {
  if (S.busy) return;
  const room = L.roomOf(S.world, me());
  const list = room.npcs || [];
  const npc = list.find((n) => n.id === sid) || list[0];
  if (!npc) return;
  S.askSid = npc.id;
  S.busy = true;
  try {
    await approachNpc(npc);
  } finally {
    S.busy = false;
  }
  if (L.confrontOf(S.world) && npc.id === 'linzhixia') return openConfront();
  open('ov-ask');
}

// ---------------- 指认 ----------------
function openConfront() {
  const claim = L.currentClaim(S.world);
  if (!claim) return toast('没有要对质的话了。');
  const p = me();
  $('#confront-claim').textContent = claim.text;
  $('#confront-result').textContent = '';
  const box = $('#confront-opts');
  box.innerHTML = '';
  Object.keys(p.inv)
    .filter((id) => id !== 'ev_confession')
    .forEach((id) => {
      const b = document.createElement('button');
      b.className = 'confront-item';
      b.textContent = L.EVID[id]?.label || id;
      b.onclick = () => doConfront(id);
      box.appendChild(b);
    });
  open('ov-confront');
}

function doConfront(itemId) {
  const r = L.actConfront(S.world, S.players, me(), itemId);
  if (!r.ok) return toast(r.msg, 'bad');
  $('#confront-result').textContent = r.text;
  if (r.resolved) {
    setTimeout(() => {
      if (L.currentClaim(S.world)) openConfront();
      else close('ov-confront');
    }, 1500);
  }
  commit();
}

function toggleAsk() {
  if ($('#ov-ask').classList.contains('open')) return close('ov-ask');
  const room = L.roomOf(S.world, me());
  const list = room.npcs || [];
  if (!list.length) return toast('这里没有可问的人。');
  const sid = S.askSid && list.some((n) => n.id === S.askSid) ? S.askSid : list[0].id;
  openAsk(sid);
}

// ---------------- 直觉 ----------------
function doIntuition() {
  if (S.busy) return;
  const r = L.actIntuition(S.world, me());
  if (!r.ok) return toast(r.msg, 'bad');
  toast('直觉已标示可操作对象。');
  emit('使用直觉');
  const glow = $('#hint-glow');
  glow.classList.add('on');
  clearTimeout(S.hintTimer);
  S.hintTimer = setTimeout(() => glow.classList.remove('on'), 3200);
  commit();
}

// ---------------- 弹层 ----------------
function open(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (id === 'ov-board') renderBoard();
  if (id === 'ov-ask') renderAsk();
  if (id === 'ov-body') renderExam();
  el.classList.add('open');
}
function close(id) {
  document.getElementById(id)?.classList.remove('open');
}
function closeAll() {
  $$('.overlay.open').forEach((el) => el.classList.remove('open'));
}
function anyOpen() {
  return !!document.querySelector('.overlay.open');
}

// ---------------- 剧情引入 ----------------
const INTRO_KEY = 'echo-intro-v1';
const INTRO_PAGES = [
  {
    kicker: 'CASE FILE 01 / 次日 08:10',
    title: '顶层办公室',
    body: () => `
      <p>保洁推开门的时候，周维已经凉了。</p>
      <p>后脑一处钝器伤，一击。门没有被撬，监控的红灯还亮着。桌角的黄铜镇纸被人挪过位置，留下一圈灰印。</p>
      <p class="quote">楼里昨晚只有公司的人。<span>——现场初勘</span></p>`,
  },
  {
    kicker: 'CASE FILE 02 / 死者',
    title: '周维',
    body: () => `
      <p>回声科技创始人。公司正在被收购，尽调昨天进场；他一直拖着，不签字。</p>
      <p>昨晚 21:12 进楼，之后没有出楼记录。法医初步判断，死亡在深夜。</p>
      <p>三年前，这家公司出过一次事故。卷宗封了，没人再提。</p>
      <p class="quote">现在，它又回来了。<span>——警方内部</span></p>`,
  },
  {
    kicker: 'CASE FILE 03 / 授权',
    title: '两张临时授权',
    body: () => `
      <p>周维死在回声科技顶层办公室。收购在即，尽调方、投资人、物业都盯着这栋楼；市局临时拉了专案组。</p>
      <p>公司不配合。警方能给的只有两张临时授权：一张进监控和档案，一张进尸体和证物。</p>
      <p>你们不是来走流程的。上头要一个能结案的版本，而且要快。</p>
      <p class="quote">天亮之前，把能拿到的都拿到。<span>——专案组</span></p>`,
  },
  {
    kicker: 'CASE FILE 04 / 两双眼睛',
    title: '你们各持一半',
    body: (role) => `
      <p>两张授权，两个人。谁都不能单独结案。</p>
      <div class="intro-role-grid">
        <div class="intro-role${role === 'A' ? ' active' : ''}">
          <div class="who">甲 · 顾问侦探</div>
          <div class="name">福尔摩棍</div>
          <div class="why">市局外聘顾问。周维案影响太大，专案组把他请回来；能调监控、进档案室，也能靠名气压人，但没有执法权。</div>
          <div class="ability"><b>调监控、翻档案、开锁、施压。</b><br>你负责把时间线钉死。</div>
        </div>
        <div class="intro-role${role === 'B' ? ' active' : ''}">
          <div class="who">乙 · 法医</div>
          <div class="name">华授</div>
          <div class="why">市局法医中心主检法医师。尸体还没进解剖室，他被派到现场做初检；能验尸、验痕、进证物间和化验室，但不参与审讯。</div>
          <div class="ability"><b>验尸、验痕、鉴定数据。</b><br>你负责让尸体和物证开口。</div>
        </div>
      </div>
      <p class="quote">证据不共享。只有证据板，能让两半拼在一起。<span>——调查守则</span></p>`,
  },
  {
    kicker: 'CASE FILE 05 / 操作',
    title: '先看装备，再点目标',
    body: () => `
      <p>每人三件角色工具，不是消耗品。工具只对特定目标有效，用错会提示。</p>
      <div class="intro-flow">
        <div><span>01</span><b>点装备</b><small>在右侧装备栏选一件工具</small></div>
        <div><span>02</span><b>点目标</b><small>再点场景里的物件或人</small></div>
        <div><span>03</span><b>卸下</b><small>Esc 放下，换另一件</small></div>
      </div>
      <p><b>证据不用捡进背包。</b>拿到的物证会自动进证据板；按 Tab 查看双方证据，凑齐后提交合议。</p>
      <p class="note">左键：查看 / 取物　　Q：问话　　空格：直觉　　Tab：证据板</p>
      <p class="note">当前目标：把这一章的证据凑齐，在证据板提交合议。</p>`,
  },
  {
    kicker: 'CASE FILE 06 / 规则',
    title: '每一章，一次合议',
    body: () => `
      <p>每一章结束前，两个人各提交一半证据。合议通过，才能进入下一章。</p>
      <p>询问、搜证、验尸都不限次数；但你们只有彼此。</p>
      <p>最后，真相会有不止一个版本。你们还要决定，这份报告交哪一份。</p>
      <p class="note">现在，开始。</p>`,
  },
];
let introRole = null;
let introIndex = 0;
let introMode = 'start'; // start | help

function introSeen() {
  try {
    return localStorage.getItem(INTRO_KEY) === '1';
  } catch {
    return false;
  }
}

function markIntroSeen() {
  try {
    localStorage.setItem(INTRO_KEY, '1');
  } catch {}
}

function showIntro(role = null, page = 0, mode = 'start') {
  introRole = role;
  introMode = mode;
  introIndex = Math.max(0, Math.min(INTRO_PAGES.length - 1, page));
  const skip = $('#intro-skip');
  if (skip) {
    skip.innerHTML =
      mode === 'help' ? '关闭 <kbd>Esc</kbd>' : role ? '跳过 <kbd>Esc</kbd>' : '关闭 <kbd>Esc</kbd>';
  }
  renderIntro();
  open('ov-intro');
}

function renderIntro() {
  const page = INTRO_PAGES[introIndex];
  if (!page) return;
  $('#intro-num').textContent = String(introIndex + 1).padStart(2, '0');
  $('#intro-kicker').textContent = page.kicker;
  $('#intro-title').textContent = page.title;
  $('#intro-body').innerHTML = page.body(introRole);
  $('#intro-foot-note').textContent = `${String(introIndex + 1).padStart(2, '0')} / ${String(INTRO_PAGES.length).padStart(2, '0')}`;
  $('#intro-back').disabled = introIndex === 0;
  const last = introIndex === INTRO_PAGES.length - 1;
  $('#intro-next').textContent = last
    ? introMode === 'help'
      ? '返回现场'
      : introRole
        ? '进入现场'
        : '返回开始'
    : '下一页';
  $('#intro-dots').innerHTML = INTRO_PAGES.map(
    (_, i) => `<button class="intro-dot${i === introIndex ? ' on' : ''}" data-i="${i}" aria-label="第 ${i + 1} 页"></button>`
  ).join('');
  $$('#intro-dots .intro-dot').forEach((d) => {
    d.onclick = () => {
      introIndex = Number(d.dataset.i);
      renderIntro();
    };
  });
  const copy = $('#intro-copy');
  copy.style.animation = 'none';
  void copy.offsetWidth;
  copy.style.animation = '';
}

function finishIntro() {
  const role = introRole;
  const mode = introMode;
  introRole = null;
  introMode = 'start';
  close('ov-intro');
  if (mode === 'help') return;
  markIntroSeen();
  if (role) enter(role);
}

function skipIntro() {
  finishIntro();
}

// 选择角色：没看过剧情就先看；看过的存档直接续
function chooseRole(role) {
  Sfx.unlock();
  if (Net.hasSave() && introSeen()) enter(role);
  else showIntro(role);
}

function refreshStart() {
  const has = Net.hasSave();
  const progress = $('#start-progress');
  const newBtn = $('#btn-newgame');
  if (progress) {
    progress.hidden = !has;
    if (has) {
      const ch = L.currentChapter(S.world);
      progress.innerHTML = `上次进度：<b>${ch ? ch.title : '序章'}</b>　选择角色继续，或从序章重开。`;
    }
  }
  if (newBtn) newBtn.hidden = !has;
}

// ---------------- 终章 ----------------
function openFinale() {
  if (S.finaleShown) return;
  const f = L.finaleOptions(S.me);
  if (!f) return;
  S.finaleShown = true;
  $('#final-q').textContent = f.question;
  const box = $('#final-opts');
  box.innerHTML = '';
  f.options.forEach((o) => {
    const b = document.createElement('button');
    b.className = 'judge-opt';
    b.innerHTML = `<b>${o.label}</b><span>${o.text}</span>`;
    b.onclick = () => doFinale(o.id);
    box.appendChild(b);
  });
  $('#final-wait').textContent = '';
  open('ov-final');
}

function doFinale(id) {
  const r = L.actFinale(S.world, S.players, S.me, id);
  if (!r.ok) return toast(r.msg, 'bad');
  $$('#final-opts .judge-opt').forEach((b) => (b.disabled = true));
  if (r.done) {
    commit();
    showEnding();
  } else {
    $('#final-wait').textContent = '已选。等对方。';
    commit();
  }
}

function showEnding() {
  if (S.endShown) return;
  S.endShown = true;
  clearInterval(S.submitTimer);
  Sfx.stopAmbient();
  Sfx.success();
  closeAll();
  const e = L.endingOf(S.world.ending);
  $('#end-kicker').textContent = '结账';
  $('#end-title').textContent = e ? e.title : '结账';
  $('#end-solution').textContent = e
    ? e.text + '\n\n公司叫回声。他们以为人死了，声音还能留下。'
    : '';
  $('#btn-restart').textContent = '重开一局';
  $('#btn-restart').onclick = () => hardReset(true);
  open('ov-end');
}

// ---------------- 章节结束 ----------------
function showChapterEnd() {
  if (S.endShown) return;
  S.endShown = true;
  clearInterval(S.submitTimer);
  Sfx.success();
  closeAll();
  $('#end-kicker').textContent = '本章结束';
  $('#end-title').textContent = L.currentChapter(S.world).title;
  const concl = L.currentChapter(S.world).conclusion;
  const last = S.world.chapter === 'ch5';
  $('#end-solution').textContent = (concl ? concl + '\n\n' : '') + (last ? '——去结账。' : '——下一章继续。');
  $('#btn-restart').textContent = last ? '去结账' : '继续';
  $('#btn-restart').onclick = advance;
  open('ov-end');
}

function advance() {
  const n = L.nextChapter(S.world);
  if (!n) {
    close('ov-end');
    toast('下一章制作中。');
    return;
  }
  S.endShown = false;
  S.players.A.submitAt = 0;
  S.players.B.submitAt = 0;
  // 新章节：两个人都回到章节起始房间
  S.players.A.room = null;
  S.players.B.room = null;
  S.players.A.pos = null;
  S.players.B.pos = null;
  close('ov-end');
  S.roomKey = '';
  commit();
}

// ---------------- 键盘 ----------------
function bindKeys() {
  window.addEventListener('keydown', (e) => {
    const introOpen = document.getElementById('ov-intro').classList.contains('open');
    if (introOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        skipIntro();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        if (introIndex >= INTRO_PAGES.length - 1) finishIntro();
        else {
          introIndex++;
          renderIntro();
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (introIndex > 0) {
          introIndex--;
          renderIntro();
        }
      }
      return;
    }
    const startOpen = document.getElementById('ov-start').classList.contains('open');
    if (startOpen) return;
    if (e.key === 'Tab') {
      e.preventDefault();
      if (document.getElementById('ov-board').classList.contains('open')) close('ov-board');
      else { closeAll(); open('ov-board'); }
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (!anyOpen()) doIntuition();
      return;
    }
    if (e.key === 'q' || e.key === 'Q') {
      e.preventDefault();
      toggleAsk();
      return;
    }
    if (e.key === 'Escape') {
      const wasOpen = anyOpen();
      closeAll();
      if (!wasOpen && S.equipped) { S.equipped = null; renderHotbar(); }
    }
  });
  $$('[data-close]').forEach((b) => (b.onclick = () => close(b.dataset.close)));
}

// ---------------- 启动 ----------------
function boot() {
  const saved = Net.load();
  S.world = saved?.world || L.newWorld();
  S.players.A = saved?.players?.A || L.newPlayer('A');
  S.players.B = saved?.players?.B || L.newPlayer('B');

  // 调试：?dev=<房间id> 直接进那间房看美术；可选 ?role=B 以法医身份进入
  const devParams = new URLSearchParams(location.search);
  const dev = devParams.get('dev');
  if (dev && L.ROOMS[dev]) {
    S.world.room = dev;
    S.players.A.room = dev;
    S.players.B.room = dev;
    S.devRoom = dev;
    S.devRole = devParams.get('role') === 'B' ? 'B' : 'A';
  }

  Net.onMessage((msg) => {
    if (!msg || !msg.type) return;
    S.lastPeerAt = Date.now();
    if (msg.type === 'snapshot') {
      if (msg.role === S.me) return;
      adopt(msg);
    } else if (msg.type === 'event') {
      if (msg.role && msg.role !== S.me && msg.text) {
        log(`<b>${L.ROLE_INFO[msg.role]?.name || '对方'}</b> ${msg.text}`, 'peer');
      }
    } else if (msg.type === 'state' && msg.payload) {
      // 联机：进房间时服务器补发的最后状态
      if (msg.payload.role === S.me) return;
      adopt(msg.payload);
    } else if (msg.type === 'roles') {
      S.roles = msg.roles || {};
    } else if (msg.type === 'anim') {
      // 对方的动作：不只挪位置，而是按同样的动作播一遍
      if (msg.role === S.me) return;
      const peerRole = msg.role === 'A' ? 'A' : 'B';
      const peer = S.players[peerRole];
      if (!peer) return;
      peer.room = msg.room;
      const el = document.getElementById('actor-' + peerRole);
      if (msg.room !== myRoomId()) {
        if (el) el.style.display = 'none';
        return;
      }
      if (el) el.style.display = '';
      const ms = Math.max(0, Number(msg.ms) || 0);
      S.peerAnimUntil = Date.now() + ms + 180;
      if (msg.kind === 'walk') {
        if (msg.from) An.place(peerRole, msg.from);
        peer.pos = { x: msg.x, y: msg.y };
        An.goTo(peerRole, msg.x, msg.y).catch(() => {});
      } else if (msg.kind === 'place') {
        peer.pos = { x: msg.x, y: msg.y };
        An.place(peerRole, peer.pos);
      } else if (msg.kind === 'bend') {
        An.bend(peerRole, ms || 500, msg.deg || 16).catch(() => {});
      } else if (msg.kind === 'gesture') {
        An.gesture(peerRole, msg.name || 'talk', ms || 500).catch(() => {});
      }
    } else if (msg.type === 'pos') {
      // 对方的实时位置
      if (msg.role === S.me) return;
      const peerRole = msg.role === 'A' ? 'A' : 'B';
      const peer = S.players[peerRole];
      if (!peer) return;
      peer.room = msg.room;
      peer.pos = { x: msg.x, y: msg.y };
      if (msg.room !== myRoomId()) {
        const el = document.getElementById('actor-' + peerRole);
        if (el) el.style.display = 'none';
        return;
      }
      // 动作播放期间不要用位置包打断
      if (Date.now() < S.peerAnimUntil) return;
      const el = document.getElementById('actor-' + peerRole);
      if (el) el.style.display = '';
      An.place(peerRole, peer.pos);
    } else if (msg.type === 'hb') {
      // 心跳，只用来判断对方在线
    } else if (msg.type === 'probe') {
      if (S.me) Net.send({ type: 'probe-reply', role: S.me });
    } else if (msg.type === 'reset') {
      hardReset(false);
      toast('对方已重开本局。', 'peer');
    }
  });

  bindKeys();
  Room.mountRoom();
  An.mountAll();
  $('#scene').classList.add('actors-hidden');

  $$('#ov-body [data-view]').forEach((b) => {
    b.onclick = () => {
      const v = Number(b.dataset.view);
      $('#exam-body').style.setProperty('--tilt', v * 18 + 'deg');
      $$('#ov-body [data-view]').forEach((x) => x.classList.toggle('on', x === b));
    };
  });

  $$('.role-card').forEach((c) => (c.onclick = () => chooseRole(c.dataset.role)));
  $('#btn-intro').onclick = () => showIntro(null);
  $('#btn-help').onclick = () => showIntro(null, 4, 'help');
  const fsBtn = $('#btn-fullscreen');
  if (fsBtn) {
    const paintFS = () => {
      fsBtn.textContent = document.fullscreenElement ? '退出全屏' : '全屏';
    };
    fsBtn.onclick = async () => {
      try {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
        else await document.exitFullscreen();
      } catch {
        toast('浏览器不允许全屏。', 'bad');
      }
      paintFS();
    };
    document.addEventListener('fullscreenchange', paintFS);
    paintFS();
  }
  $('#btn-newgame').onclick = () => {
    if (!confirm('清空当前进度，从序章重新开始？')) return;
    hardReset(true);
  };
  $('#intro-next').onclick = () => {
    if (introIndex >= INTRO_PAGES.length - 1) return finishIntro();
    introIndex++;
    renderIntro();
  };
  $('#intro-back').onclick = () => {
    if (introIndex <= 0) return;
    introIndex--;
    renderIntro();
  };
  $('#intro-skip').onclick = skipIntro;
  refreshStart();

  // 联机大厅
  if (Net.online) {
    $('#lobby-offline').hidden = true;
    $('#lobby-online').hidden = false;
    $('#room-code').textContent = Net.roomCode;
    $('#btn-copy').onclick = () => {
      const link = location.origin + '/?room=' + Net.roomCode;
      navigator.clipboard?.writeText(link).then(
        () => toast('链接已复制。', 'peer'),
        () => toast(link, 'peer', 8000)
      );
    };
  } else {
    $('#btn-create').onclick = async () => {
      try {
        const code = await Net.createRoom();
        location.href = '/?room=' + code;
      } catch {
        toast('连不上服务器。联机需要先运行 server.mjs。', 'bad', 6000);
      }
    };
    $('#btn-join').onclick = () => {
      const code = ($('#join-code').value || '').trim().toUpperCase();
      if (code.length < 4) return toast('房间码不对。', 'bad');
      location.href = '/?room=' + encodeURIComponent(code);
    };
  }
  $('#btn-intuition').onclick = doIntuition;
  $('#btn-ask').onclick = toggleAsk;
  $('#btn-board').onclick = () => open('ov-board');
  const soundBtn = $('#btn-sound');
  if (soundBtn) {
    const paintSound = () => {
      soundBtn.textContent = Sfx.isEnabled() ? '音效' : '静音';
      soundBtn.classList.toggle('off', !Sfx.isEnabled());
    };
    paintSound();
    soundBtn.onclick = () => {
      Sfx.toggle();
      paintSound();
    };
  }
  ['S', 'N1', 'N2', 'N3', 'N4'].forEach((slot) => {
    document.getElementById('actor-' + slot)?.addEventListener('click', (e) => {
      const id = e.currentTarget.dataset.suspect;
      if (id) openAsk(id);
    });
  });

  // 点自己的搭档：给个回应，别像死物
  ['A', 'B'].forEach((r) => {
    document.getElementById('actor-' + r)?.addEventListener('click', () => {
      if (!S.me || r === S.me) return;
      const info = L.ROLE_INFO[r];
      toast(`${info.name}（${info.title}）——你俩不在同一条线上。`, '', 2600);
    });
  });
  $('#btn-reset').onclick = () => {
    if (!confirm('重开本局？两个窗口都将清空。')) return;
    hardReset(true);
  };

  setInterval(() => {
    if (!S.me) return;
    const on = Date.now() - S.lastPeerAt < 4000;
    $('#peer-status').textContent = on ? `${L.ROLE_INFO[other()].name} 已接入` : '等待对方接入';
    $('#peer-status').className = 'peer' + (on ? ' online' : '');
  }, 1500);

  // 每 20 秒补发一次完整状态：服务器重启、掉线重连后能自动对齐，
  // 顺便让免费实例保持清醒
  setInterval(() => {
    if (S.me) Net.send(snapshot());
  }, 20000);

  // 心跳：让对方一直看得到"在线"
  setInterval(() => {
    if (S.me) Net.send({ type: 'hb', role: S.me });
  }, 2000);

  // 实时位置：走动时每 250 毫秒发一次
  let lastPos = null;
  setInterval(() => {
    if (!S.me) return;
    const pos = An.posOf(S.me);
    if (!pos) return;
    if (lastPos && Math.abs(pos.x - lastPos.x) < 0.2 && Math.abs(pos.y - lastPos.y) < 0.2) return;
    lastPos = pos;
    Net.send({ type: 'pos', role: S.me, room: myRoomId(), x: pos.x, y: pos.y });
  }, 250);

  Net.connect()
    .then(() => {
      if (S.me) Net.send(snapshot());
      else Net.send({ type: 'probe' });
    })
    .catch(() => {});

  // 免费实例会休眠：唤醒期间给个提示，别让人以为坏了
  if (Net.online) wakeServer();

  document.body.dataset.booted = '1';
}

// 等服务器醒过来（免费实例冷启动）
async function wakeServer() {
  const el = $('#wake-status');
  const timer = setTimeout(() => {
    if (el) el.hidden = false;
  }, 1500);
  for (let i = 0; i < 25; i++) {
    try {
      const r = await fetch('/api/room?code=' + encodeURIComponent(Net.roomCode), { cache: 'no-store' });
      if (r.ok || r.status === 404) break;
    } catch {
      /* 还在醒 */
    }
    await new Promise((res) => setTimeout(res, 3000));
  }
  clearTimeout(timer);
  if (el) el.hidden = true;
}

async function enter(role) {
  Sfx.unlock();
  Sfx.startAmbient();
  if (Net.online) {
    const r = await Net.claimRole(role);
    if (!r.ok) {
      toast(r.error || '这个角色已经有人了。', 'bad');
      return;
    }
  }
  S.me = role;
  sessionStorage.setItem('study.role', role);
  close('ov-start');
  $('#scene').classList.remove('actors-hidden');
  S.roomKey = '';
  commit();
  log(`<b>${L.ROLE_INFO[role].name} · ${L.ROLE_INFO[role].title}</b>　${L.ROLE_INFO[role].desc}`, 'mine');
  const ch = L.currentChapter(S.world);
  const resumed = ch && ch.id !== 'prologue';
  if (resumed) toast(`已接上上次的进度：${ch.title}`, '', 5000);
  else toast('现场检查开始。各自取证，证据板内同时提交合议。', '', 6000);
  playRoomIntro();
}

function hardReset(broadcast) {
  Net.clear();
  try {
    localStorage.removeItem(INTRO_KEY);
  } catch {}
  S.world = L.newWorld();
  S.players.A = L.newPlayer('A');
  S.players.B = L.newPlayer('B');
  S.equipped = null;
  S.endShown = false;
  S.finaleShown = false;
  S.roomKey = '';
  clearInterval(S.submitTimer);
  closeAll();
  $('#log-list').innerHTML = '';
  $('#answer-box').hidden = true;

  if (broadcast) {
    Net.send({ type: 'reset' });
    sessionStorage.removeItem('study.role');
    S.me = null;
    $('#role-badge').textContent = '—';
    $('#scene').classList.add('actors-hidden');
    open('ov-start');
  } else if (S.me) {
    render();
  }
  refreshStart();
}

boot();

/* 调试：带 ?dev=<房间> 时自动进入角色，默认甲；?role=B 进乙 */
if (S.devRoom && !S.me) setTimeout(() => enter(S.devRole || 'A'), 400);

/* 调试读数：?debug=1 时在左上角显示舞台与场景的实际尺寸 */
if (new URLSearchParams(location.search).get('debug')) {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:8px;top:56px;z-index:99999;background:#000;color:#0f0;font:13px monospace;padding:8px 10px;white-space:pre;line-height:1.5';
  el.textContent = 'measuring...';
  document.body.appendChild(el);
  setInterval(() => {
    const s = document.querySelector('#scene').getBoundingClientRect();
    const st = document.querySelector('#stage').getBoundingClientRect();
    el.textContent =
      'win ' + innerWidth + 'x' + innerHeight + '\n' +
      'stage ' + Math.round(st.left) + ',' + Math.round(st.top) + ' ' + Math.round(st.width) + 'x' + Math.round(st.height) + '\n' +
      'scene ' + Math.round(s.left) + ',' + Math.round(s.top) + ' ' + Math.round(s.width) + 'x' + Math.round(s.height);
  }, 400);
}

/* 调试读数 2：桌面容器与桌面片的高度 */
if (new URLSearchParams(location.search).get('debug')) {
  const d2 = document.createElement('div');
  d2.style.cssText = 'position:fixed;left:8px;top:150px;z-index:99999;background:#000;color:#6cf;font:13px monospace;padding:8px 10px;white-space:pre;line-height:1.5';
  d2.textContent = 'measuring desk...';
  document.body.appendChild(d2);
  setInterval(() => {
    const a = document.querySelector('.c-desk');
    const b = document.querySelector('.cd-top');
    if (!a || !b) { d2.textContent = 'no desk'; return; }
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    d2.textContent = 'desk ' + Math.round(ra.width) + 'x' + Math.round(ra.height) + '\ntop ' + Math.round(rb.width) + 'x' + Math.round(rb.height);
  }, 400);
}
