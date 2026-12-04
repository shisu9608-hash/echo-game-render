// ============================================================
//  主控：场景、证据板、询问、章节、同步
// ============================================================
import * as L from './logic-v2.js';
import * as Net from './net-v2.js';
import * as An from './anim-v2.js';
import * as Room from './room.js';
import * as Sfx from './audio.js';
import { bodyLayer, bodyExamLayer, BODY_REGIONS, BODY_VIEW_REGIONS } from './body-v2.js';
import { portraitMarkup } from './characters-v2.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

const S = {
  me: null,
  world: null,
  players: { A: null, B: null },
  equipped: null,
  busy: false,
  roomReady: false,
  roomInfo: null,
  roomVerifyPromise: null,
  lastPeerAt: 0,
  submitTimer: 0,
  takeTimer: 0,
  roomKey: '',
  askSid: null,
  boardTab: 'evidence',
  timelinePick: null,
  pendingDifficulty: null,
  outgoingTake: null,
  incomingTake: null,
  peerAnimUntil: 0,
  serverHasState: false,
  advancing: false,
  endShown: false,
  finaleShown: false,
  finalDraft: {},
  localRoleTimer: 0,
  bodyView: 'body',
  elevatorFloor: '1F',
  elevatorRoom: null,
};

const other = () => (S.me === 'A' ? 'B' : 'A');
const me = () => (S.me ? S.players[S.me] : null);

window.addEventListener('pagehide', () => {
  if (Net.online && S.me) Net.releaseRole(S.me);
});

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
function mergePlayer(a, b, preserveLocal = false) {
  if (!a) return b;
  if (!b) return a;
  return {
    role: a.role,
    inv: { ...a.inv, ...b.inv },
    secrets: { ...(a.secrets || {}), ...(b.secrets || {}) },
    asked: { ...a.asked, ...b.asked },
    judged: { ...(a.judged || {}), ...(b.judged || {}) },
    confront: { ...(a.confront || {}), ...(b.confront || {}) },
    finale: a.finale || b.finale || null,
    finalReport: a.finalReport || b.finalReport || null,
    finalSignedAt: Math.max(a.finalSignedAt || 0, b.finalSignedAt || 0),
    // 自己的房间和位置只由自己写。否则对方发来一份旧快照，
    // 就会把正在走动的玩家硬拽回上一个房间。
    room: preserveLocal ? a.room : b.room !== undefined ? b.room : a.room,
    pos: preserveLocal ? a.pos : b.pos || a.pos,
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
    difficulty: newer.difficulty || a.difficulty || b.difficulty || 'normal',
    ended: newer.ended !== undefined ? newer.ended : a.ended || b.ended || null,
    ending: newer.ending || a.ending || b.ending || null,
    claim: Math.max(a.claim || 0, b.claim || 0),
    stats: {
      locks: Math.max(a.stats?.locks || 0, b.stats?.locks || 0),
      threats: Math.max(a.stats?.threats || 0, b.stats?.threats || 0),
      hidden: Math.max(a.stats?.hidden || 0, b.stats?.hidden || 0),
      visited: Math.max(a.stats?.visited || 0, b.stats?.visited || 0),
      puzzles: Math.max(a.stats?.puzzles || 0, b.stats?.puzzles || 0),
    },
    visited: { ...(a.visited || {}), ...(b.visited || {}) },
    unlockedRooms: { ...(a.unlockedRooms || {}), ...(b.unlockedRooms || {}) },
    hiddenVisited: { ...(a.hiddenVisited || {}), ...(b.hiddenVisited || {}) },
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
  const beforeChapter = S.world?.chapter;
  S.world = mergeWorld(S.world, msg.world);
  S.players.A = mergePlayer(S.players.A, msg.players?.A, S.me === 'A');
  S.players.B = mergePlayer(S.players.B, msg.players?.B, S.me === 'B');
  if (beforeChapter && S.world.chapter !== beforeChapter) {
    S.endShown = false;
    S.finaleShown = false;
    S.finalDraft = {};
    S.advancing = false;
    S.roomKey = '';
    close('ov-end');
    close('ov-final');
  }
  normalizeRooms();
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
  const room = (p && p.room) || S.world.room;
  const accessible = new Set(L.accessibleRooms(S.world));
  if (!accessible.has(room)) return S.world.room || L.currentChapter(S.world).start;
  return room;
}

function peerRoomId() {
  const o = S.players[other()];
  return o ? o.room || S.world.room : null;
}

function difficulty() {
  return S.pendingDifficulty || S.world?.difficulty || 'normal';
}

function applyDifficultyUI() {
  const diff = difficulty();
  document.body.dataset.difficulty = diff;
  const hard = diff === 'hard' || diff === 'hell';
  const hell = diff === 'hell';
  if ($('#btn-intuition')) $('#btn-intuition').hidden = hard;
  if ($('#btn-asklog')) $('#btn-asklog').hidden = hell;
  const dialogueTab = $('#board-tabs [data-board-tab="dialogue"]');
  const timelineTab = $('#board-tabs [data-board-tab="timeline"]');
  if (dialogueTab) dialogueTab.hidden = hell;
  if (timelineTab) timelineTab.hidden = hell;
  if (hell && (S.boardTab === 'dialogue' || S.boardTab === 'timeline')) S.boardTab = 'evidence';
  $$('#difficulty-row .diff-btn').forEach((b) => b.classList.toggle('on', b.dataset.diff === diff));
}

// 换章后，把上一章残留的房间坐标拉回本章起点；同章分头调查不动
function normalizeRooms() {
  const accessible = new Set(L.accessibleRooms(S.world));
  const start = L.currentChapter(S.world).start || S.world.room || accessible.values().next().value;
  if (!accessible.has(S.world.room)) S.world.room = start;
  for (const role of ['A', 'B']) {
    const p = S.players[role];
    if (!p) continue;
    if (!accessible.has(p.room)) {
      p.room = start;
      p.pos = null;
    }
  }
}

function maybeResolveFinalReport() {
  if (!S.world || !L.isFinale(S.world) || S.world.ended) return false;
  if (!S.players.A?.finalReport || !S.players.B?.finalReport) return false;
  const r = L.resolveFinalReport(S.world, S.players);
  if (!r.ok || !r.done) return false;
  commit();
  return true;
}

function render() {
  const p = me();
  if (!p || !S.world) return;
  if (maybeResolveFinalReport()) return;
  const nameA = document.querySelector('#actor-A .actor-name');
  const nameB = document.querySelector('#actor-B .actor-name');
  if (nameA) nameA.textContent = L.ROLE_INFO.A.name;
  if (nameB) nameB.textContent = L.ROLE_INFO.B.name;
  normalizeRooms();
  applyDifficultyUI();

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
  // 不再提示哪些东西能点：移除物件名标签和呼吸框类
  $$('#props .tag').forEach((el) => el.remove());
  $$('#props .hot').forEach((el) => el.classList.remove('is-live'));
  markTakenProps();
  $$('.hot').forEach((el) => el.classList.toggle('is-live', isLive(el.dataset.h)));
  renderHotbar();
  $('#chapter-label').textContent = L.currentChapter(S.world).title;

  if (document.getElementById('ov-board').classList.contains('open')) renderBoard();
  if (document.getElementById('ov-final').classList.contains('open')) renderFinale();
  if (elevatorOpen()) renderElevator();
  if (mapOpen()) renderMap();
  if (S.world.chapter === 'ch5' && !S.world.ended && !S.finaleShown) openFinale();
  if (S.world.chapter === 'ch5' && S.world.ended === 'chapter') {
    if (!S.finaleShown || !document.getElementById('ov-final').classList.contains('open')) {
      S.finaleShown = false;
      S.endShown = true;
      openFinaleDirect();
    }
    return;
  }
  if (S.world.ended === 'bad' && !S.endShown) showEnding();
  else if (S.world.ended === 'chapter' && !S.endShown) showChapterEnd();
  else if (S.world.ended === 'finale' && !S.endShown) showEnding();
  else if (L.isFinale(S.world) && !S.endShown) openFinale();
}

function isLive(id) {
  return L.liveHotspots(S.world, me()).includes(id);
}

// 把原来纯 CSS 画的家具替换成 Blender 生成的低多边形资产。
// 只替换“看得见的物件”，热点、角色、标签和交互都不变。
const PROP_ASSET_MAP = {
  'o-door': 'door', 'lb-door1': 'door', 'lb-door2': 'door', 'rd-door': 'door',
  'cl-door1': 'door', 'cl-door2': 'door', 'cd-door': 'door', 'lb2-door': 'door',
  'ms-door': 'door', 'o2-door1': 'door', 'o2-door2': 'door', 'an-door': 'door',
  'gn-door': 'door', 'ar-door1': 'door', 'ar-door2': 'door', 'vt-door': 'door', 'dm-door': 'door',
  'o-desk': 'desk', 'rd-desk': 'desk', 'cl-desk': 'desk', 'o2-desk': 'desk', 'ar-desk': 'desk',
  'o-chair': 'chair', 'rd-chair': 'chair',
  'o-monitor': 'monitor',
  'o-bin': 'heater',
  'o-paper': 'wrench', 'o2-level': 'toolbox',
  'rd-log': 'log',
  'lb2-micro': 'micro', 'lb2-tubes': 'tubes',
  'gn-breaker': 'breaker',
  'vt-tapes': 'tapes',
  'dm-hook': 'hook',
  'o2-drawer': 'drawer',
  'lb-board': 'board',
  'lb-stove': 'stove', 'ms-stove': 'stove',
  'lb-table': 'table', 'ms-table': 'table',
  'lb-clock': 'clock',
  'lb-speaker': 'speaker', 'o-cam': 'speaker',
  'rd-rack': 'rack', 'vt-racks': 'rack',
  'rd-console': 'console',
  'cl-cab': 'cabinet',
  'cl-bed': 'bed', 'dm-bed': 'bed', 'cd-gurney': 'bed',
  'cd-drawers': 'drawers',
  'lb2-bench': 'bench',
  'lb2-fume': 'fume',
  'ar-shelf': 'shelf', 'ms-shelf': 'shelf',
  'o2-safe': 'safe', 'vt-safe': 'safe',
  'gn-engine': 'engine',
  'gn-cans': 'cans',
  'dm-locker': 'locker',
  'an-intake': 'intake',
  'an-mast': 'mast',
  'cd-gauge': 'gauge',
  'ar-box': 'box',
  'ms-kettle': 'kettle',
};

function applyPropAssets() {
  $$('#props .obj').forEach((el) => {
    const asset = [...el.classList].map((c) => PROP_ASSET_MAP[c]).find(Boolean);
    if (!asset) return;
    el.classList.add('has-asset');
    el.dataset.asset = asset;
    el.style.setProperty('--prop-asset', `url("/assets/props/${asset}.png")`);
  });
}

function enterSecretRoom(roomId) {
  S.players[S.me].room = roomId;
  S.players[S.me].pos = null;
  S.world.rev++;
  S.roomKey = '';
  S.busy = false;
  L.markHidden(S.world, roomId);
  closeAll();
  commit();
  log(roomId === 'hidden2' ? '衣柜后是一间废弃的旧管井。' : '暗门后面是一间没有上图纸的夹层。', 'mine');
}

function placeElevatorDoor(el) {
  if (!el) return;
  const candidates = [72, 84, 60, 40, 28, 18, 92, 52];
  const overlapArea = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  let best = null;
  for (const pct of candidates) {
    el.style.left = pct + '%';
    const a = el.getBoundingClientRect();
    let area = 0;
    for (const other of document.querySelectorAll('#props .obj, #props .elevator-door')) {
      if (other === el) continue;
      const r = other.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      area += overlapArea(a, r);
    }
    if (!best || area < best.area) best = { pct, area };
    if (area < 120) break;
  }
  if (!best) return;
  el.style.left = best.pct + '%';
  if (best.area > 5000) el.style.display = 'none';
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
  applyPropAssets();
  ensureTags();
  bindHotspots();
  markTakenProps();
  L.markVisited(S.world, myRoomId());
  // 每个房间都有一块贴墙的电梯呼叫面板；点它打开轿厢按钮特写
  // 墙上的完整电梯门（双扇金属门），点门或旁边呼叫面板都能进轿厢
  if (!['platform', 'carriage', 'pump', 'reservoir'].includes(myRoomId())) {
  const floor = ROOM_FLOOR[myRoomId()] || '1F';
  const elevatorDoor = document.createElement('button');
  elevatorDoor.type = 'button';
  elevatorDoor.className = 'elevator-door';
  elevatorDoor.title = '站内电梯';
  elevatorDoor.setAttribute('aria-label', '站内电梯');
  elevatorDoor.innerHTML = `<span class="ed-sign">ELEV</span><span class="ed-floor">${floor}</span><span class="ed-seam"></span><span class="ed-handle"></span>`;
  elevatorDoor.onclick = (e) => { e.stopPropagation(); openElevator(); };
  $('#props').appendChild(elevatorDoor);

  const elevatorCall = document.createElement('button');
  elevatorCall.type = 'button';
  elevatorCall.className = 'elevator-call';
  elevatorCall.title = '站内电梯';
  elevatorCall.setAttribute('aria-label', '站内电梯');
  elevatorCall.onclick = (e) => { e.stopPropagation(); openElevator(); };
  $('#props').appendChild(elevatorCall);
  const secretDoors = [
    { sel: '.ar-secret', room: 'hidden', flag: 'hidden_open', code: '0314', door: '.ar-secret' },
    { sel: '.dm-secret', room: 'hidden2', flag: 'hidden2_open', code: '1987', door: '.dm-secret' },
    { sel: '.up-hatch', room: 'pump', flag: 'pump_open', code: '4702', door: '.up-hatch' },
    { sel: '.pump-wheel', room: 'reservoir', flag: 'reservoir_open', code: '1740', door: '.pump-wheel' },
  ];
  for (const sd of secretDoors) {
    const el = $('#props ' + sd.sel);
    if (!el) continue;
    if (S.world.flags?.[sd.flag]) el.classList.add('open');
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (S.world.flags?.[sd.flag]) {
        enterSecretRoom(sd.room);
      } else {
        openPuzzle({ code: sd.code, flag: sd.flag, door: sd.door });
      }
    });
  }
  placeElevatorDoor(elevatorDoor);
  }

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
    if (!ids.length) return;
    if (h.vanish && ids.some((id) => held.has(id))) {
      el.classList.add('gone');
      return;
    }
    if (!ids.every((id) => held.has(id))) return;
    el.classList.add('taken');
  });
}

// ---------------- 场景交互 ----------------
function bindHotspots() {
  bindInspectFallback();
  $$('.hot').forEach((el) => {
    const id = el.dataset.h;
    let downX = 0, downY = 0, active = false, pressTimer = 0, longFired = false;
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || S.busy) return;
      active = true;
      longFired = false;
      downX = e.clientX;
      downY = e.clientY;
      const h = L.hotspotOf(S.world, me(), id);
      if (h?.take && h.vanish && !S.equipped) {
        pressTimer = setTimeout(() => {
          pressTimer = 0;
          if (!active) return;
          longFired = true;
          requestTake(id, h);
        }, 650);
      }
    });
    el.addEventListener('pointermove', (e) => {
      if (!active) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 10 && pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = 0;
      }
    });
    el.addEventListener('pointerup', (e) => {
      if (!active) return;
      active = false;
      if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = 0;
      }
      if (longFired) {
        longFired = false;
        return;
      }
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      const h = L.hotspotOf(S.world, me(), id);
      if (dist > 18 && h?.take) {
        if (h.vanish) return;
        return S.equipped ? useEquipped(id) : takeAt(id, h);
      }
      if (dist > 12) return;
      onClick(id);
    });
    el.addEventListener('pointercancel', () => {
      active = false;
      longFired = false;
      if (pressTimer) clearTimeout(pressTimer);
      pressTimer = 0;
    });
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const r = L.actLook(S.world, me(), id);
      toast(r.title ? `${r.title}：${r.text}` : '……', 'look', 4200);
    });
  });
}

// 非关键的陈设也可以点，给一句现场描述，不留死角
function bindInspectFallback() {
  const props = $('#props');
  if (!props || props.dataset.inspectBound) return;
  props.dataset.inspectBound = '1';
  props.addEventListener('pointerup', (e) => {
    if (S.busy) return;
    const el = e.target.closest('.obj:not(.hot)');
    if (!el) return;
    Sfx.tap();
    const label = el.querySelector('.tag')?.textContent?.trim() || '这件东西';
    toast(`${label}｜现在看不出更多。`, 'look', 3000);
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
  const alreadyOpen = h.goto === 'platform' && !!S.world.flags?.platform_open;
  if (h.unlockWith && !L.has(p, h.unlockWith) && !alreadyOpen) {
    toast(h.unlockHint || '还缺一样能打开它的东西。', 'look', 4200);
    return lookAt(id, h);
  }
  if (h.puzzle) {
    if (h.flag && S.world.flags?.[h.flag]) return goRoom(id, h);
    const missing = (h.requires || []).filter((eid) => !L.has(p, eid));
    if (missing.length) {
      toast('还缺：' + missing.map((eid) => L.EVID[eid]?.label || eid).join('、'), 'look', 4600);
      return lookAt(id, h);
    }
    return openPuzzle(h);
  }
  if (h.goto) return goRoom(id, h);
  if (h.judge) {
    if (p.role !== 'B') return lookAt(id, h);
    return openJudge(h.judge);
  }
  if (h.exam) {
    if (p.role !== 'B') return lookAt(id, h);
    return openExam();
  }

  // 直接点只“看”；横向/纵向拖动才是翻找，证物不会一点就送
  return lookAt(id, h);
}

async function goRoom(id, h) {
  if (S.busy) return;
  const rawTarget = typeof h.goto === 'function' ? h.goto(S.world, S.players[S.me]) : h.goto;
  const accessible = new Set(L.accessibleRooms(S.world));
  const pryDoor = rawTarget === 'platform' && (L.has(S.players[S.me], 'ev_level') || !!S.world.flags?.platform_open);
  const permitted = accessible.has(rawTarget) || pryDoor;
  const target = permitted ? rawTarget : L.currentChapter(S.world).start;
  if (!target || !L.ROOMS[target]) return;
  S.busy = true;
  try {
    if (h.spot) await Promise.race([walkMeTo(h.spot.x, h.spot.y), new Promise((res) => setTimeout(res, 1200))]);
    closeAll();
    await coverRoomChange(() => {
      // 只改自己的房间，对方不受影响
      S.players[S.me].room = target;
      S.players[S.me].pos = null;
      S.world.rev++;
      S.roomKey = '';
      L.markHidden(S.world, target);
      if (target === 'platform') {
        S.world.flags.platform_open = true;
        S.world.unlockedRooms = S.world.unlockedRooms || {};
        S.world.unlockedRooms.carriage = true;
        S.world.unlockedRooms.underpass = true;
      }
      L.markVisited(S.world, target);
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

function requestTake(id, h) {
  if (S.outgoingTake) {
    toast('已经有一个取证请求在等对方。', 'bad');
    return;
  }
  const rid = `${Net.pid}-${Date.now()}`;
  const label = h.label || L.EVID[L.takeIds(h)[0]]?.label || '这件东西';
  S.outgoingTake = { rid, id, room: myRoomId(), label };
  Net.send({ type: 'take-request', rid, hot: id, room: myRoomId(), label, role: S.me });
  toast(`已请求对方同意取走「${label}」。`, '', 4200);
  clearTimeout(S.takeTimer);
  S.takeTimer = setTimeout(() => {
    if (!S.outgoingTake || S.outgoingTake.rid !== rid) return;
    S.outgoingTake = null;
    toast('对方没有回应，取证请求取消了。', 'bad');
  }, 20000);
}

function showTakeRequest(msg) {
  if (!msg || msg.role === S.me) return;
  S.incomingTake = msg;
  $('#consent-title').textContent = `取走「${msg.label || '这件东西'}」？`;
  $('#consent-text').textContent = `${L.ROLE_INFO[msg.role]?.name || '对方'}请求从现场取走这件东西。同意后它会消失。`;
  open('ov-consent');
}

function answerTake(allow) {
  const msg = S.incomingTake;
  if (!msg) return;
  S.incomingTake = null;
  close('ov-consent');
  Net.send({ type: 'take-answer', rid: msg.rid, allow, role: S.me });
  toast(allow ? '已同意对方取走。' : '已拒绝这次取证。', allow ? '' : 'bad');
}

async function lookAt(id, h) {
  S.busy = true;
  try {
    await walkTo(h);
    const r = L.actLook(S.world, me(), id);
    toast((r.title ? r.title + '｜' : '') + r.text, 'look', 5600);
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

function evCard(e, owners) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card k-' + e.kind;
  card.dataset.ev = e.id;
  card.innerHTML = `<span class="card-icon k-${e.kind}">${evIcon(e.kind, 22)}</span>
    <span class="card-body"><span class="card-name">${e.label}</span>
    <span class="ev-tags"><i class="kind-tag">${KIND_LABEL[e.kind] || '证据'}</i>${owners
      .map((r) => `<i class="owner-tag">${r === S.me ? '我' : '对方'}</i>`)
      .join('')}</span></span>`;
  card.onclick = () => openEvidence(e.id);
  return card;
}

const KIND_LABEL = Object.fromEntries(KIND_ORDER);

function allEvidence() {
  const map = new Map();
  for (const role of ['A', 'B']) {
    for (const e of L.invList(S.players[role])) {
      if (!map.has(e.id)) map.set(e.id, { ...e, owners: [] });
      map.get(e.id).owners.push(role);
    }
  }
  return [...map.values()];
}

function renderEvidenceView() {
  const cols = $('#board-cols');
  cols.className = 'board-cols evidence-library';
  const list = allEvidence();
  if (!list.length) {
    cols.innerHTML = '<div class="board-empty">还没有证物。现场翻找、验尸、问话，都会往这里添东西。</div>';
    return;
  }
  const head = document.createElement('div');
  head.className = 'library-head';
  head.innerHTML = `<span>全部证物</span><span class="pane-count">${list.length}</span>`;
  cols.appendChild(head);
  KIND_ORDER.forEach(([kind, label]) => {
    const items = list.filter((e) => e.kind === kind);
    if (!items.length) return;
    const sec = document.createElement('section');
    sec.className = 'ev-section';
    sec.innerHTML = `<div class="col-head">${label}<span>${items.length}</span></div>`;
    items.forEach((e) => sec.appendChild(evCard(e, e.owners)));
    cols.appendChild(sec);
  });
}

function renderDialogueView() {
  const cols = $('#board-cols');
  cols.className = 'board-cols board-single';
  const groups = [];
  for (const [sid, s] of Object.entries(L.SUSPECTS)) {
    const items = [];
    const seen = new Set();
    for (const role of ['A', 'B']) {
      for (const q of s.topics || []) {
        const key = sid + ':' + q.id;
        if (!S.players[role]?.asked[key] || seen.has(key)) continue;
        seen.add(key);
        items.push(`<div class="talk-item">
          <div class="talk-q">${q.text}<span class="owner-tag">${role === S.me ? '我' : '对方'}</span></div>
          <div class="talk-a">「${q.answer}」</div>
        </div>`);
      }
    }
    if (items.length) {
      groups.push(`<section class="talk-group"><h3>${s.name}<span>${s.title}</span></h3>${items.join('')}</section>`);
    }
  }
  cols.innerHTML = groups.length
    ? `<div class="library-head"><span>人物对话</span><span class="pane-count">${groups.length}</span></div>${groups.join('')}`
    : '<div class="board-empty">还没有问过话。人物对话会单独收在这里，不混进证物。</div>';
}

function timelineEvents(point, known, asked) {
  return point.events.filter(
    (e) => e.always || (e.ev && known.has(e.ev)) || (e.topic && asked.has(e.topic))
  );
}

function renderTimelineView() {
  const cols = $('#board-cols');
  cols.className = 'board-cols board-single';
  const known = new Set(allEvidence().map((e) => e.id));
  const asked = new Set();
  for (const role of ['A', 'B']) {
    Object.keys(S.players[role]?.asked || {}).forEach((k) => asked.add(k));
  }
  const points = L.TIMELINE.map((p) => ({ ...p, visible: timelineEvents(p, known, asked) })).filter(
    (p) => p.visible.length
  );
  if (!points.length) {
    cols.innerHTML = '<div class="board-empty">时间线还是空的。证物和对话里出现时间，这里才会长出来。</div>';
    return;
  }
  const selected = points.find((p) => p.id === S.timelinePick) || points[0];
  const sourceLabel = (e) => {
    if (e.ev) return `证物 · ${L.EVID[e.ev]?.label || e.ev}`;
    if (e.topic) {
      const [sid] = e.topic.split(':');
      return `对话 · ${L.SUSPECTS[sid]?.name || '某人'}`;
    }
    return '现场';
  };
  cols.innerHTML = `<div class="timeline-wrap">
    <div class="timeline-track">
      ${points
        .map(
          (p) =>
            `<button class="time-point${p.id === selected.id ? ' on' : ''}" data-time="${p.id}">
              <b>${p.time}</b><span>${p.title}</span>
            </button>`
        )
        .join('')}
    </div>
    <div class="timeline-detail">
      <div class="timeline-detail-head"><b>${selected.time}</b>${selected.title}</div>
      ${selected.visible
        .map(
          (e) =>
            `<div class="timeline-event"><span class="timeline-source">${sourceLabel(e)}</span><p>${e.text}</p></div>`
        )
        .join('')}
    </div>
  </div>`;
  $$('#board-cols .time-point').forEach((b) => {
    b.onclick = () => {
      S.timelinePick = b.dataset.time;
      renderBoard();
    };
  });
}

function openEvidence(id) {
  const e = L.EVID[id];
  if (!e) return;
  const owners = ['A', 'B'].filter((r) => L.has(S.players[r], id));
  $('#evd-title').textContent = e.label;
  $('#evd-meta').innerHTML = `<span class="kind-tag">${KIND_LABEL[e.kind] || '证据'}</span>${owners
    .map((r) => `<span class="owner-tag">${r === S.me ? '我' : '对方'}</span>`)
    .join('')}`;
  $('#evd-desc').textContent = e.desc || '没有更多说明。';
  open('ov-evd');
}

function renderBoard() {
  $$('#board-tabs [data-board-tab]').forEach((b) =>
    b.classList.toggle('on', b.dataset.boardTab === S.boardTab)
  );
  const body = $('.board-body');
  body?.classList.toggle('wide', S.boardTab !== 'evidence');
  const cols = $('#board-cols');
  const concl = $('#conclude');
  if (S.boardTab === 'dialogue') {
    concl.innerHTML = '';
    renderDialogueView();
    return;
  }
  if (S.boardTab === 'timeline') {
    concl.innerHTML = '';
    renderTimelineView();
    return;
  }
  if (S.boardTab === 'secrets') {
    concl.innerHTML = '';
    renderSecretsView();
    return;
  }
  if (S.boardTab === 'achievements') {
    concl.innerHTML = '';
    renderAchievementsView();
    return;
  }
  renderEvidenceView();
  renderConclude();
}

const FLOORS = [
  { id: 'B1', label: 'B1 动力层', rooms: ['generator', 'cold', 'underpass'] },
  { id: '1F', label: '1F 站务层', rooms: ['lobby', 'radio', 'mess', 'clinic', 'lab', 'office', 'relay'] },
  { id: '2F', label: '2F 行政层', rooms: ['office2', 'archive', 'vault', 'dorm', 'stairwell'] },
  { id: 'RF', label: 'RF 屋顶', rooms: ['antenna'] },
];
const ROOM_FLOOR = {};
for (const f of FLOORS) for (const r of f.rooms) ROOM_FLOOR[r] = f.id;
const floorDef = (id) => FLOORS.find((f) => f.id === id) || FLOORS[1];
const roomName = (id) => L.ROOMS[id]?.name || id;

function nextChapterDef() {
  const i = L.CHAPTERS.findIndex((c) => c.id === S.world.chapter);
  return i >= 0 ? L.CHAPTERS[i + 1] || null : null;
}

let puzzleCode = '';
let puzzleHot = null;

function renderPuzzle() {
  const p = me();
  const h = puzzleHot || {};
  const hasAll = (ids) => ids.every((id) => L.has(p, id));
  const hints = {
    '0314': ['前台旧锁：纸条 03 + 站区图 14', '锁孔旁刻着四个数字位。纸条和旧站区图各留了一半。'],
    '1987': ['宿舍旧锁：床位卡 19 + 车票 87', '锁孔旁刻着四位数字。旧床位卡和车票背面各留了一半。'],
    '4702': ['泵房检修门：柴油单 47 + 接线图 02', '检修门上是四位旧锁。柴油领用单和接线图各留了两个数字。'],
    '1740': ['阀门锁盘：泵房记录 17 + 校准记录 40', '阀门锁盘有一圈数字孔。泵房记录和频率校准记录各留了一半。'],
  };
  const pair = hints[h.code] || ['旧锁']; 
  $('#puzzle-hint').textContent = pair[0];
  if (!hasAll(h.requires || [])) {
    $('#puzzle-hint').textContent = pair[1];
  }
  $('#puzzle-display').textContent = (puzzleCode + '····').slice(0, 4);
}

function openPuzzle(h) {
  puzzleHot = h || null;
  puzzleCode = '';
  closeAll();
  open('ov-puzzle');
  $('#puzzle-result').textContent = '';
  renderPuzzle();
}

function submitPuzzle() {
  const h = puzzleHot || {};
  const code = h.code || '0314';
  if (puzzleCode === code) {
    S.world.flags = S.world.flags || {};
    S.world.flags[h.flag || 'hidden_open'] = true;
    S.world.rev++;
    const door = h.door ? document.querySelector(h.door) : null;
    close('ov-puzzle');
    if (door) {
      door.classList.add('opening');
      setTimeout(() => door.classList.add('open'), 900);
    }
    commit();
    Sfx.success();
    toast('旧锁弹开了。墙后露出一道缝。');
    return;
  }
  $('#puzzle-result').textContent = puzzleCode.length < 4 ? '四位数字还没填完。' : '锁没有动。数字不对。';
  puzzleCode = '';
  renderPuzzle();
}

const MAP_LINKS = [
  ['office', 'lobby'], ['lobby', 'radio'], ['lobby', 'mess'], ['radio', 'mess'],
  ['clinic', 'cold'], ['clinic', 'lab'], ['lab', 'generator'],
  ['office2', 'antenna'], ['office2', 'generator'], ['archive', 'vault'], ['archive', 'dorm'],
  ['vault', 'dorm'], ['archive', 'office2'], ['relay', 'radio'], ['underpass', 'generator'],
  ['stairwell', 'archive'], ['archive', 'hidden'], ['dorm', 'hidden2'], ['office', 'platform'],
  ['platform', 'carriage'], ['platform', 'underpass'], ['underpass', 'pump'], ['pump', 'reservoir'],
];

function mapOpen() {
  return document.getElementById('ov-map')?.classList.contains('open');
}

function openMap() {
  if (!S.me || !S.world) return;
  closeAll();
  open('ov-map');
  renderMap();
}

function mapTravel(roomId) {
  const accessible = new Set(L.accessibleRooms(S.world));
  if (!accessible.has(roomId)) return toast('这个地点还没有解锁。', 'bad');
  const p = me();
  if (!p || p.room === roomId) return;
  p.room = roomId;
  p.pos = null;
  S.world.rev++;
  S.roomKey = '';
  L.markVisited(S.world, roomId);
  close('ov-map');
  commit();
  log('地图移动：' + roomName(roomId), 'mine');
}

function drawMapLinks() {
  const svg = $('#map-links');
  const canvas = $('#map-canvas');
  if (!svg || !canvas) return;
  const base = canvas.getBoundingClientRect();
  svg.setAttribute('viewBox', `0 0 ${base.width} ${base.height}`);
  svg.style.width = base.width + 'px';
  svg.style.height = base.height + 'px';
  const nodes = {};
  $$('#map-canvas .map-node').forEach((el) => {
    const r = el.getBoundingClientRect();
    nodes[el.dataset.room] = { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2 };
  });
  const lines = [];
  for (const [a, b] of MAP_LINKS) {
    if (!nodes[a] || !nodes[b]) continue;
    const special = a === 'hidden' || b === 'hidden' || a === 'hidden2' || b === 'hidden2';
    lines.push(`<line x1="${nodes[a].x}" y1="${nodes[a].y}" x2="${nodes[b].x}" y2="${nodes[b].y}" class="${special ? 'secret' : 'normal'}"/>`);
  }
  svg.innerHTML = lines.join('');
}

function renderMap() {
  if (!mapOpen()) return;
  const p = me();
  const partner = S.players[other()];
  const accessible = new Set(L.accessibleRooms(S.world));
  const w = S.world;
  const nodes = (rooms) => rooms.filter((r) => accessible.has(r)).map((r) => {
    const isMe = p?.room === r;
    const isPeer = partner?.room === r && partner.role !== p?.role;
    const secret = r === 'hidden' || r === 'hidden2';
    return `<button class="map-node${isMe ? ' you' : ''}${isPeer ? ' peer' : ''}${secret ? ' secret' : ''}" data-room="${r}"><b>${roomName(r).replace('北岭站 · ', '')}</b>${isMe ? '<em>你</em>' : isPeer ? '<em>对方</em>' : ''}</button>`;
  }).join('');
  const floorRows = FLOORS.map((f) => {
    const html = nodes(f.rooms);
    if (!html) return '';
    return `<div class="map-floor"><div class="map-floor-label"><b>${f.id}</b><span>${f.label.split(' ')[1] || ''}</span></div><div class="map-floor-nodes">${html}</div></div>`;
  }).join('');
  const secretRow = nodes(['hidden', 'hidden2', 'platform', 'carriage', 'pump', 'reservoir']);
  const secretHtml = secretRow ? `<div class="map-floor map-secret-floor"><div class="map-floor-label"><b>??</b><span>未标注</span></div><div class="map-floor-nodes">${secretRow}</div></div>` : '';
  $('#map-canvas').innerHTML = `<svg class="map-links" id="map-links"></svg>${floorRows}${secretHtml}`;
  $$('#map-canvas .map-node').forEach((b) => { b.onclick = () => mapTravel(b.dataset.room); });
  const hiddenCount = ['hidden', 'hidden2'].filter((r) => accessible.has(r)).length;
  $('#map-info').innerHTML = `<div class="map-info-title">当前位置</div><p>${roomName(p?.room || w.room)}</p><div class="map-info-title">已发现</div><p>${accessible.size} 个地点${hiddenCount ? ` · ${hiddenCount} 个未标注` : ''}</p><div class="map-legend"><i></i>普通通道 <i class="secret"></i>暗门/支线</div><p class="map-note">暗门里的地点不会在剧情解锁前出现。地图上的线是通道关系，不一定按楼层走。</p>`;
  requestAnimationFrame(drawMapLinks);
}

function elevatorOpen() {
  return document.getElementById('ov-elevator')?.classList.contains('open');
}

function openElevator() {
  if (!S.me || !S.world) return;
  const here = me()?.room || S.world.room;
  S.elevatorFloor = ROOM_FLOOR[here] || '1F';
  S.elevatorRoom = here;
  closeAll();
  open('ov-elevator');
  renderElevator();
}

function renderElevator() {
  if (!elevatorOpen()) return;
  const p = me();
  if (!p) return;
  const ch = L.currentChapter(S.world);
  const rooms = L.accessibleRooms(S.world);
  const bothReady = !!(ch.core && L.coreReady(S.world, S.players.A) && L.coreReady(S.world, S.players.B));
  const nextCh = nextChapterDef();
  const partner = S.players[other()];

  const floorButtons = FLOORS.map((f) => {
    const active = f.id === S.elevatorFloor;
    const openRooms = f.rooms.filter((r) => rooms.includes(r));
    const locked = openRooms.length === 0;
    return `<button class="elevator-floor${active ? ' on' : ''}${locked ? ' locked' : ''}" data-floor="${f.id}" ${locked ? 'disabled' : ''}>
      <b>${f.id}</b><span>${locked ? '未解锁' : (f.label.split(' ')[1] || '')}</span>
      <i class="${locked ? 'dead' : 'live'}"></i>
    </button>`;
  }).join('');
  $('#elevator-floors').innerHTML = floorButtons;

  const f = floorDef(S.elevatorFloor);
  const roomChips = f.rooms.map((r) => {
    const available = rooms.includes(r);
    const mine = p.room === r;
    const theirs = partner?.room === r && partner?.role !== p.role;
    return `<button class="elevator-room${mine ? ' you' : ''}${theirs ? ' peer' : ''}${available ? ' open' : ' locked'}${S.elevatorRoom === r ? ' selected' : ''}" data-room="${r}" ${available ? '' : 'disabled'}>
      <span>${roomName(r)}</span>${mine ? '<em>你</em>' : theirs ? '<em>对方</em>' : available ? '<em>可去</em>' : '<em>锁</em>'}
    </button>`;
  }).join('');
  $('#elevator-map').innerHTML = `
    <div class="elevator-map-floor">
      <div class="emf-label">${f.id}<small>${f.label.split(' ')[1] || ''}</small></div>
      <div class="emf-rooms">${roomChips}</div>
    </div>
    <div class="elevator-shaft"><span>EL</span></div>
  `;
  $$('#elevator-floors .elevator-floor').forEach((b) => {
    b.onclick = () => {
      S.elevatorFloor = b.dataset.floor;
      const list = floorDef(S.elevatorFloor).rooms.filter((r) => rooms.includes(r));
      S.elevatorRoom = list[0] || null;
      renderElevator();
    };
  });
  $$('#elevator-map .elevator-room').forEach((b) => {
    if (b.disabled) return;
    b.onclick = () => { S.elevatorRoom = b.dataset.room; renderElevator(); };
  });

  const room = S.elevatorRoom;
  const canGo = !!(room && rooms.includes(room) && p.room !== room);
  const go = $('#btn-elevator-go');
  if (go) {
    go.disabled = !canGo;
    go.textContent = room && p.room === room ? '已在本层' : canGo ? '乘梯前往' : '选择房间';
    go.onclick = () => {
      if (!canGo) return;
      p.room = room;
      p.pos = null;
      S.roomKey = '';
      close('ov-elevator');
      commit();
      toast(`电梯停靠：${roomName(room)}`);
    };
  }
  const note = $('#elevator-note');
  if (note) note.textContent = `${f.label} · ${rooms.includes(room) ? roomName(room) : '未开放区域'}`;

  const next = $('#btn-elevator-next');
  if (next) {
    const floor = nextCh ? ROOM_FLOOR[nextCh.start] : null;
    const show = !!(bothReady && nextCh && floor);
    next.hidden = !show;
    if (show) {
      next.textContent = `下一站 · ${floorDef(floor).label}`;
      next.onclick = async () => {
        if (S.busy) return;
        close('ov-elevator');
        await doClose();
      };
    }
  }
}

function closeElevator() {
  close('ov-elevator');
}

function renderSecretsView() {
  const p = me();
  const cols = $('#board-cols');
  cols.className = 'board-cols board-single';
  const ownedIds = L.secretIds(S.players);
  const owned = Object.fromEntries(ownedIds.map((id) => [id, true]));
  const count = ownedIds.length;
  const side = L.sideEndingFor(S.players);
  cols.innerHTML = `<section class="secret-panel">
    <div class="secret-head"><div><div class="board-sec-title">秘密档案</div><p class="muted">用暗门里的东西逼人开口。秘密会留在这一局里，也会改变最后的支线。</p></div><div class="secret-count">${count} / ${Object.keys(L.SECRETS).length}</div></div>
    <div class="secret-grid">
      ${Object.entries(L.SECRETS).map(([id, sec]) => {
        const got = !!owned[id];
        return `<article class="secret-card${got ? ' got' : ''}">
          <div class="secret-owner">${got ? sec.owner : '未收录'}</div>
          <h3>${got ? sec.label : '？？？'}</h3>
          <p>${got ? sec.text : '找到暗门里的东西，再去找对应的人。'}</p>
        </article>`;
      }).join('')}
    </div>
    ${side ? `<div class="side-ending-preview"><span>支线走向</span><b>${side.title}</b><p>${side.text}</p></div>` : '<p class="secret-empty">还没有收集到秘密。档案室和宿舍的墙后各有一道暗门。</p>'}
  </section>`;
}

function renderAchievementsView() {
  const cols = $('#board-cols');
  cols.className = 'board-cols board-single';
  const list = L.achievementsFor(S.world, S.players);
  const tierName = ['未解锁', '铜', '银', '金'];
  cols.innerHTML = `<section class="achievement-panel">
    <div class="board-sec-title">本局成就</div>
    <p class="muted">同一局内的收集、撬锁、威胁和暗门探索会累积层级。</p>
    <div class="achievement-grid">
      ${list.map((a) => `<article class="achievement-card tier-${a.tier}">
        <div class="ach-top"><span>${a.group}</span><b>${tierName[a.tier] || '未解锁'}</b></div>
        <h3>${a.name}</h3>
        <p>${a.desc}</p>
        <div class="ach-progress"><i style="width:${Math.min(100, (a.value / (a.tiers[a.tiers.length - 1] || 1)) * 100)}%"></i></div>
        <div class="ach-foot"><span>${a.value} ${a.next ? ` / 下一级 ${a.next}` : ' / 已满级'}</span><span>${a.tiers.join(' · ')}</span></div>
      </article>`).join('')}
    </div>
  </section>`;
}

function renderConclude() {
  const p = me();
  const w = S.world;
  const ch = L.currentChapter(w);
  if (ch.core) {
    // 不给目标/核心进度提示：推进只通过站内电梯，证据本身留在证据板。
    $('#conclude').innerHTML = '';
    return;
  }
  if (!ch.verdict) {
    $('#conclude').innerHTML = '<h3>本章</h3><p class="sub">这一章不需要结案。</p>';
    return;
  }
  const options = ch.verdict.options || [];
  const picked = p.verdictChoice || '';
  const locked = !!p.submitAt;

  const optionHtml = options.length
    ? `<div class="verdict-opts">
         ${options
           .map(
             (o) =>
               `<button class="verdict-opt${picked === o.id ? ' on' : ''}" data-choice="${o.id}" ${locked ? 'disabled' : ''}>
                  <b>${o.label}</b>
                </button>`
           )
           .join('')}
       </div>`
    : '';

  $('#conclude').innerHTML = `
    <h3>${ch.verdict.question}</h3>
    ${optionHtml}
    ${
      options.length
        ? `<div class="submit-note" id="submit-note">${locked ? '已选择，等待对方。' : ''}</div>`
        : `<button class="btn btn-primary" id="btn-submit">提交合议</button>
           <div class="submit-note" id="submit-note"></div>`
    }
  `;
  $$('#conclude .verdict-opt').forEach((b) => {
    b.onclick = () => {
      if (locked || S.busy) return;
      p.verdictChoice = b.dataset.choice;
      doSubmit();
    };
  });
  const btn = $('#btn-submit');
  if (btn) btn.onclick = doSubmit;
}

async function doClose() {
  if (S.busy) return;
  S.busy = true;
  try {
    const r = L.actClose(S.world, S.players, S.me);
    if (!r.ok) return toast(r.msg, 'bad');
    commit();
    if (r.ended) return showChapterEnd();
    Sfx.confirm();
    toast(r.msg || '本章已收束，等对方。');
    renderBoard();
  } finally {
    S.busy = false;
  }
}

async function doSubmit() {
  if (S.busy) return;
  S.busy = true;
  try {
    const ch = L.currentChapter(S.world);
    const options = ch.verdict?.options || [];
    const choice = options.length ? me().verdictChoice : null;
    if (options.length && !choice) return toast('先选一个结论。', 'bad');
    const r = L.actSubmit(S.world, S.players, S.me, choice);
    if (!r.ok) return toast(r.msg, 'bad');
    emit('提交合议');
    commit();
    if (r.bad) return showEnding();
    if (r.ended) {
      if (S.world.chapter === 'ch5') {
        S.endShown = true;
        S.finaleShown = false;
        openFinale();
        return;
      }
      return showChapterEnd();
    }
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
        p.verdictChoice = null;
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
  const view = S.bodyView || 'body';
  wrap.innerHTML = `<div class="exam-tilt">${bodyExamLayer(view)}</div><div class="exam-parts"></div>`;
  const tilt = wrap.querySelector('.exam-tilt');
  const parts = wrap.querySelector('.exam-parts');
  const regions = BODY_VIEW_REGIONS[view] || BODY_REGIONS;
  regions.forEach((r) => {
    const done = L.examDone(p, r.id);
    const b = document.createElement('button');
    b.className = 'exam-part' + (done ? ' done' : '');
    b.innerHTML = `<span>${r.label}</span><em>${done ? '已检验' : '待检验'}</em>`;
    b.onclick = () => doExam(r);
    parts.appendChild(b);
  });
  const last = $('#exam-text');
  if (!last.textContent) last.textContent = '遗体保持发现时的位置；切换角度，看到的部位和结论会不同。';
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
const PORTRAITS = { laozhao: 'S', xutang: 'N2', bailu: 'N4', cheng: 'N1', chenmo: 'N3' };

function renderAsk() {
  const p = me();
  const s = L.SUSPECTS[S.askSid];
  if (!s) return;
  $('#ask-name').textContent = s.name;
  $('#ask-title').textContent = s.title + ' · ' + s.intro;
  const portraitSlot = PORTRAITS[S.askSid] || 'S';
  $('#ask-portrait').innerHTML = portraitMarkup(portraitSlot);
  const lastAsked = (s.topics || []).filter((q) => p.asked[S.askSid + ':' + q.id]).slice(-1)[0];
  $('#answer-quote').textContent = '「' + (lastAsked?.answer || s.intro) + '」';
  const box = $('#qlist');
  box.innerHTML = '';
  s.topics
    .filter((t) => !t.ch || t.ch === S.world.chapter)
    .filter((t) => !t.requires || t.requires(S.world, p))
    .forEach((q) => {
      const asked = !!p.asked[S.askSid + ':' + q.id];
      const b = document.createElement('button');
      b.className = 'qcard' + (asked ? ' asked' : '');
      b.innerHTML = `<span class="q-topic">${q.text}</span>`;
      b.onclick = () => {
        if (asked) {
          $('#answer-quote').textContent = '「' + q.answer + '」';
          return;
        }
        doAsk(S.askSid, q);
      };
      box.appendChild(b);
    });
  const threat = L.threatFor(S.askSid, p);
  if (threat) {
    const b = document.createElement('button');
    b.className = 'qcard threat-card';
    b.innerHTML = `<span class="q-topic">威胁：${threat.label}</span><span class="q-warn">用你手里的东西逼他开口</span>`;
    b.onclick = () => doThreat();
    box.appendChild(b);
  }
}

function doThreat() {
  const p = me();
  const r = L.actThreat(S.world, p, S.askSid);
  if (!r.ok) return toast(r.msg, 'bad');
  $('#answer-quote').textContent = '「' + r.text + '」';
  emit(`威胁 ${L.SUSPECTS[S.askSid].name}`);
  toast(`秘密收录：${r.label}`);
  Sfx.confirm();
  renderAsk();
  commit();
}

function renderAskLog() {
  const p = me();
  const box = $('#asklog-body');
  if (!p || !box) return;
  const groups = [];
  for (const [sid, s] of Object.entries(L.SUSPECTS)) {
    const items = (s.topics || [])
      .filter((q) => p.asked[sid + ':' + q.id])
      .map((q) => `<div class="asklog-item">
          <div class="asklog-q">${q.text}</div>
          <div class="asklog-a">「${q.answer}」</div>
        </div>`);
    if (items.length) {
      groups.push(`<section class="asklog-group">
        <h3>${s.name}<span>${s.title}</span></h3>
        ${items.join('')}
      </section>`);
    }
  }
  box.innerHTML = groups.length
    ? groups.join('')
    : '<p class="asklog-empty">还没有问过话。去现场找人聊聊，每一句回答都会留在这里。</p>';
}

function doAsk(sid, q) {
  const r = L.actAsk(S.world, me(), sid, q.id);
  if (!r.ok) return toast(r.msg, 'bad');
  $('#answer-quote').textContent = '「' + r.answer + '」';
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
    await Promise.race([approachNpc(npc), new Promise((res) => setTimeout(res, 1200))]);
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
  if (difficulty() !== 'normal') return;
  const r = L.actIntuition(S.world, me());
  if (!r.ok) return toast(r.msg, 'bad');
  toast(r.live?.length ? '直觉：这间屋子里还有没翻到的东西。' : '直觉：这里暂时没有新发现。', 'look', 4200);
  emit('使用直觉');
  commit();
}

// ---------------- 弹层 ----------------
function open(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (id === 'ov-board') renderBoard();
  if (id === 'ov-ask') renderAsk();
  if (id === 'ov-asklog') renderAskLog();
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
const INTRO_KEY = 'echo2-intro-v1';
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
    title: '拖动翻找，工具验痕',
    body: () => `
      <p>直接点只能看。按住物件横向或纵向拖动，才会翻出藏着的东西。</p>
      <div class="intro-flow">
        <div><span>01</span><b>拖动</b><small>按住物件拖一段，翻找细节</small></div>
        <div><span>02</span><b>用工具</b><small>在右侧装备栏选工具，再点目标</small></div>
        <div><span>03</span><b>问话</b><small>拿到东西后，有些话才问得出来</small></div>
      </div>
      <p><b>证据不用捡进背包。</b>拿到的物证会自动进证据板；按 Tab 查看双方证据。</p>
      <p class="note">左键轻点：查看　　按住拖动：翻找　　Q：问话　　空格：直觉　　Tab：证据板</p>
      <p class="note">证据板不会替你列缺什么。什么时候合议，自己判断。</p>`,
  },
  {
    kicker: 'CASE FILE 06 / 规则',
    title: '每一章，一次合议',
    body: () => `
      <p>每一章结束前，两个人都要落手。你们看到的、拿到的，未必一样。</p>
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
async function chooseRole(role) {
  if (Net.online && !S.roomReady) {
    toast('房间还在连接，正在等房间码确认…', 'peer', 2600);
    await verifyOnlineRoom();
    if (!S.roomReady) return;
  }
  Sfx.unlock();
  enter(role);
}

function refreshStart() {
  const has = Net.hasSave() || !!S.serverHasState;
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

function applyRoomState(state) {
  if (!state?.world || !state?.players) return false;
  S.world = state.world;
  S.players.A = state.players.A || L.newPlayer('A');
  S.players.B = state.players.B || L.newPlayer('B');
  S.players.A.role = 'A';
  S.players.B.role = 'B';
  S.roomKey = '';
  S.endShown = false;
  S.finaleShown = false;
  S.serverHasState = true;
  normalizeRooms();
  applyDifficultyUI();
  return true;
}

async function pullRoomState() {
  if (!Net.online) return false;
  try {
    const info = await Net.roomInfo(Net.roomCode);
    return info?.state ? applyRoomState(info.state) : false;
  } catch {
    return false;
  }
}

// 重新接入时，如果服务器快照还没跟上，向对面要一份当前现场的完整快照
async function requestPeerState(role) {
  if (!Net.online) return false;
  try {
    const info = await Net.roomInfo(Net.roomCode);
    const otherRole = role === 'A' ? 'B' : 'A';
    if (!info?.roles?.[otherRole]) return false;
    Net.send({ type: 'state-request', role });
    for (let i = 0; i < 12; i++) {
      await delay(160);
      const fresh = await Net.roomInfo(Net.roomCode);
      if (fresh?.state?.world) return applyRoomState(fresh.state);
    }
  } catch {
    /* 对面不在线就算了 */
  }
  return false;
}

async function reconnectSync() {
  if (!Net.online || !S.me) return;
  S.netDown = false;
  try {
    const info = await Net.roomInfo(Net.roomCode);
    if (info?.state?.world) {
      // 重连时用 merge，不直接覆盖：断线期间本地可能已经多拿了一条证据。
      adopt({ world: info.state.world, players: info.state.players });
    }
    Net.send({ type: 'state-request', role: S.me });
    render();
  } catch {
    S.netDown = true;
    render();
  }
}

async function verifyOnlineRoom() {
  if (S.roomVerifyPromise) return S.roomVerifyPromise;
  S.roomReady = false;
  const warn = $('#start-warn');
  const cards = $$('.role-card');
  cards.forEach((b) => (b.disabled = true));
  if (warn) warn.textContent = '正在检查并载入房间…';
  S.roomVerifyPromise = (async () => {
    try {
      const info = await Net.roomInfo(Net.roomCode);
      if (!info) {
        cards.forEach((b) => (b.disabled = true));
        if (warn) {
          warn.innerHTML =
            '房间不存在或已过期，请让房主重新创建。 <button class="btn-ghost" id="btn-retry-room">重试</button> <button class="btn-ghost" id="btn-back-lobby">返回大厅</button>';
          $('#btn-retry-room').onclick = () => verifyOnlineRoom();
          $('#btn-back-lobby').onclick = () => (location.href = '/');
        }
        return null;
      }
      S.roomInfo = info;
      if (info.state) applyRoomState(info.state);
      S.roomReady = true;
      paintRoomRoles(info.roles);
      if (warn) warn.textContent = '';
      refreshStart();
      watchRoomRoles();
      return info;
    } catch {
      cards.forEach((b) => (b.disabled = true));
      if (warn) warn.textContent = '连不上服务器，请稍后刷新重试。';
      return null;
    } finally {
      S.roomVerifyPromise = null;
    }
  })();
  return S.roomVerifyPromise;
}

function paintRoomRoles(roles) {
  $$('.role-card').forEach((card) => {
    const role = card.dataset.role;
    const holder = roles?.[role];
    const taken = !!holder && holder !== Net.pid;
    card.disabled = taken;
    card.classList.toggle('taken', taken);
    card.title = taken ? '这个角色正被另一端使用，等对方断开后会自动释放。' : '';
  });
}

let roomWatchTimer = 0;
function watchRoomRoles() {
  clearInterval(roomWatchTimer);
  roomWatchTimer = setInterval(async () => {
    if (!Net.online || S.me) {
      clearInterval(roomWatchTimer);
      return;
    }
    try {
      const info = await Net.roomInfo(Net.roomCode);
      if (!info) {
        clearInterval(roomWatchTimer);
        $$('.role-card').forEach((b) => (b.disabled = true));
        const warn = $('#start-warn');
        if (warn) warn.textContent = '房间已过期，请让房主重新创建。';
        return;
      }
      if (info.state) applyRoomState(info.state);
      paintRoomRoles(info.roles);
    } catch {
      /* 网络抖一下，下一轮再试 */
    }
  }, 2000);
}

// ---------------- 终章 ----------------
function openFinale() {
  if (S.finaleShown) return;
  if (!L.isFinale(S.world)) return;
  S.finaleShown = true;
  renderFinale();
  open('ov-final');
}

function finalFieldLabel(key) {
  return {
    culprit: '造成死亡的人',
    method: '死因 / 手法',
    stager: '伪造现场的人',
    time: '死亡时间窗',
    evidenceA: '你的关键证物',
    evidenceB: '你的关键证物',
    data: '信号数据',
  }[key] || key;
}

function finalOptionsFor(key, role) {
  if (key === 'evidenceA' || key === 'evidenceB') {
    return L.invList(S.players[role]).map((e) => ({ id: e.id, label: e.label }));
  }
  return L.FINAL_REPORT[key] || [];
}

function renderFinale() {
  const p = me();
  if (!p || !L.isFinale(S.world)) return;
  const f = L.FINAL_REPORT;
  const draft = S.finalDraft || (S.finalDraft = {});
  const box = $('#final-form');
  if (!box) return;
  const own = f.roles[S.me];
  const signed = !!p.finalReport;
  const partner = other();

  const section = (role) => {
    const person = S.players[role];
    const fields = f.roles[role];
    const already = person.finalReport;
    return `<div class="final-section" data-role="${role}">
      <div class="final-owner">${role === S.me ? '你的字段' : `${L.ROLE_INFO[role].name}的字段`}${already ? ' · 已签字' : ''}</div>
      ${fields
        .map((key) => {
          const opts = finalOptionsFor(key, role);
          const selected = (already && already[key]) || (role === S.me ? draft[key] : '') || '';
          return `<div class="final-field">
            <div class="final-field-label">${finalFieldLabel(key)}</div>
            <div class="final-chips">
              ${opts.length
                ? opts
                    .map(
                      (o) =>
                        `<button class="final-chip${selected === o.id ? ' on' : ''}" data-final-field="${key}" data-final-value="${o.id}" ${
                          role !== S.me || signed ? 'disabled' : ''
                        }>${o.label}</button>`
                    )
                    .join('')
                : '<span class="final-note">这里没有可提交的证物。</span>'}
            </div>
          </div>`;
        })
        .join('')}
    </div>`;
  };

  box.innerHTML = section('A') + section('B');
  $$('#final-form .final-chip').forEach((b) => {
    b.onclick = () => {
      if (signed) return;
      S.finalDraft = S.finalDraft || {};
      S.finalDraft[b.dataset.finalField] = b.dataset.finalValue;
      renderFinale();
    };
  });

  const sign = $('#btn-final-sign');
  if (sign) {
    sign.disabled = signed;
    sign.textContent = signed ? '已签字，等对方' : '签字提交';
    sign.onclick = doFinalReport;
  }
  const wait = $('#final-wait');
  if (wait) {
    wait.textContent = signed && partner.finalReport ? '两个人都签了。报告正在封存。' : signed ? '已签字。等对方签完。' : '';
  }
}

function doFinalReport() {
  const p = me();
  if (!p || p.finalReport) return;
  const draft = S.finalDraft || {};
  const r = L.actFinalReport(S.world, S.players, S.me, draft);
  if (!r.ok) return toast(r.msg, 'bad');
  commit();
  if (r.done) {
    S.endShown = false;
    showEnding();
  } else {
    renderFinale();
  }
}

function showEnding() {
  if (S.endShown) return;
  S.endShown = true;
  clearInterval(S.submitTimer);
  Sfx.stopAmbient();
  const bad = S.world.ended === 'bad';
  const endOverlay = $('#ov-end');
  endOverlay.classList.remove('elevator-end');
  endOverlay.classList.toggle('bad', bad);
  if (bad) Sfx.bad();
  else Sfx.success();
  closeAll();
  $('#toasts').innerHTML = '';
  const e = L.endingOf(S.world.ending);
  $('#end-kicker').textContent = bad ? '调查失败' : '结账';
  $('#end-title').textContent = e ? e.title : '结账';
  const side = bad ? null : L.sideEndingFor(S.players);
  const baseEnd = e
    ? e.text + (bad ? '\n\n——本局结束。' : '\n\n北岭站的雪还在下。')
    : '';
  $('#end-solution').textContent = baseEnd + (side ? `\n\n—— 支线 · ${side.title} ——\n${side.text}` : '');
  $('#btn-restart').textContent = bad ? '从序章重开' : '重开一局';
  $('#btn-restart').onclick = bad ? restartFromFailure : () => hardReset(true);
  open('ov-end');
}

// 失败后直接回到序章现场，不再放剧情引入，也不再回开始页
async function restartFromFailure() {
  const role = S.me;
  close('ov-end');
  hardReset(true);
  if (role) await enter(role, { fresh: true });
}

// ---------------- 章节结束 ----------------
function showChapterEnd() {
  if (S.endShown) return;
  S.endShown = true;
  clearInterval(S.submitTimer);
  Sfx.success();
  closeAll();
  const ch = L.currentChapter(S.world);
  const next = nextChapterDef();
  const floor = next ? ROOM_FLOOR[next.start] : null;
  const last = S.world.chapter === 'ch5';
  $('#ov-end').classList.remove('bad');
  $('#ov-end').classList.add('elevator-end');
  $('#end-kicker').textContent = '站内电梯';
  $('#end-title').textContent = next && floor ? `${floorDef(floor).label} · ${roomName(next.start)}` : '电梯';
  const concl = ch.conclusion;
  $('#end-solution').textContent = (concl ? concl + '\n\n' : '') + (last ? '门开了。' : '电梯门合上，楼层灯灭了。');
  $('#btn-restart').textContent = last ? '去结账' : '开门';
  $('#btn-restart').onclick = last ? openFinaleDirect : advance;
  open('ov-end');
  if (last) openFinaleDirect();
}

function openFinaleDirect() {
  close('ov-end');
  S.endShown = true;
  S.finaleShown = false;
  openFinale();
}

async function advance() {
  if (S.advancing) return;
  if (S.world.ended !== 'chapter') return;
  S.advancing = true;
  try {
    if (Net.online) {
      const allowed = await Net.claimAdvance(S.world.chapter);
      if (allowed === false) {
        toast('对方正在进入下一章，稍等。', 'peer', 3000);
        return;
      }
      if (allowed === null) {
        toast('连不上服务器，稍后再点。', 'bad', 4000);
        return;
      }
      // 等锁的时候，对方可能已经把新章节同步过来了
      if (S.world.ended !== 'chapter') return;
    }
    const fromChapter = S.world.chapter;
    const n = L.nextChapter(S.world);
    if (!n) {
      if (L.isFinale(S.world)) {
        S.world.ended = null;
        S.endShown = false;
        S.finaleShown = false;
        close('ov-end');
        openFinale();
        return;
      }
      close('ov-end');
      toast('下一章制作中。');
      return;
    }
    S.endShown = false;
    S.players.A.submitAt = 0;
    S.players.B.submitAt = 0;
    S.players.A.closeAt = 0;
    S.players.B.closeAt = 0;
    S.finaleShown = false;
    S.finalDraft = {};
    // 新章节：两个人都回到章节起始房间
    const unlocked = (L.CHAPTER_UNLOCKS?.[fromChapter] || []).filter((id) => L.ROOMS[id]);
    S.players.A.room = n.start;
    S.players.B.room = n.start;
    S.players.A.pos = null;
    S.players.B.pos = null;
    close('ov-end');
    S.roomKey = '';
    commit();
    if (unlocked.length) toast('地图上多了一个没有标注的地点。', 'peer', 4200);
  } finally {
    S.advancing = false;
  }
}

// 仅开发 URL 可用的测试钩子：不参与正式玩法
if (new URLSearchParams(location.search).has('dev') || new URLSearchParams(location.search).has('test')) {
  window.__v2 = {
    get state() { return S; },
    grant(role, id) { if (S.players?.[role]) L.grant(S.players[role], id); },
    sync() { commit(); },
    openBody() { return openExam(); },
    ask(id) { return openAsk(id || 'laozhao'); },
    askNow(id) { S.askSid = id || 'laozhao'; open('ov-ask'); },
    take(id) { const r = L.actTake(S.world, me(), id); if (r.ok) commit(); return r; },
    close(role) { if (S.players?.[role]) S.players[role].closeAt = 0; },
    enter(role) { return enter(role); },
    closeChapter() { return doClose(); },
    advance() { return advance(); },
    finalReport() { return doFinalReport(); },
    openFinale() { return openFinale(); },
  };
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
    if (e.key === 'e' || e.key === 'E') {
      e.preventDefault();
      if (elevatorOpen()) closeElevator();
      else if (!anyOpen()) openElevator();
      return;
    }
    if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      if (mapOpen()) close('ov-map');
      else if (!anyOpen()) openMap();
      return;
    }
    if (e.key === 'Escape') {
      if (document.getElementById('ov-final')?.classList.contains('open')) return;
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
    const forcedChapter = devParams.get('chapter');
    const devChapter = forcedChapter && L.CHAPTERS.some((c) => c.id === forcedChapter)
      ? forcedChapter
      : Object.entries(L.CHAPTER_ROOMS).find(([, rooms]) => rooms.includes(dev))?.[0];
    if (devChapter) S.world.chapter = devChapter;
    S.world.room = dev;
    S.players.A.room = dev;
    S.players.B.room = dev;
    S.devRoom = dev;
    S.devRole = devParams.get('role') === 'B' ? 'B' : 'A';
  }
  applyDifficultyUI();

  Net.onMessage((msg) => {
    if (!msg || !msg.type) return;
    S.lastPeerAt = Date.now();
    if (msg.type === 'net-status') {
      if (msg.status === 'disconnected') {
        S.netDown = true;
        render();
      } else if (msg.status === 'reconnected') {
        reconnectSync();
      }
      return;
    }
    if (msg.type === 'take-request') {
      showTakeRequest(msg);
      return;
    }
    if (msg.type === 'take-answer') {
      if (!S.outgoingTake || msg.rid !== S.outgoingTake.rid) return;
      const req = S.outgoingTake;
      S.outgoingTake = null;
      clearTimeout(S.takeTimer);
      if (!msg.allow) {
        toast('对方拒绝了这次取证。', 'bad');
        return;
      }
      const h = L.hotspotOf(S.world, me(), req.id);
      if (!h || req.room !== myRoomId()) {
        toast('取证请求失效了。', 'bad');
        return;
      }
      toast('对方同意了。', '');
      takeAt(req.id, h).catch((err) => toast('取证失败：' + (err?.message || err), 'bad'));
      return;
    }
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
    } else if (msg.type === 'state-request') {
      // 对面重新接入：把当前现场完整发过去
      if (S.me && msg.role && msg.role !== S.me) Net.send(snapshot());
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
      S.bodyView = b.dataset.view || 'body';
      $$('#ov-body [data-view]').forEach((x) => x.classList.toggle('on', x === b));
      renderExam();
    };
  });

  $$('.role-card').forEach((c) => (c.onclick = () => chooseRole(c.dataset.role)));
  $$('#difficulty-row .diff-btn').forEach((b) => {
    b.onclick = () => {
      S.pendingDifficulty = b.dataset.diff;
      applyDifficultyUI();
    };
  });
  $('#consent-allow').onclick = () => answerTake(true);
  $('#consent-deny').onclick = () => answerTake(false);
  if ($('#btn-intro')) $('#btn-intro').onclick = () => showIntro(null);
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
    $$('.role-card').forEach((b) => (b.disabled = true));
    verifyOnlineRoom();
    $('#btn-copy').onclick = () => {
      const link = location.origin + '/echo-v2.html?room=' + Net.roomCode;
      navigator.clipboard?.writeText(link).then(
        () => toast('链接已复制。', 'peer'),
        () => toast(link, 'peer', 8000)
      );
    };
  } else {
    $('#btn-create').onclick = async () => {
      try {
        const code = await Net.createRoom();
        location.href = '/echo-v2.html?room=' + code;
      } catch {
        toast('连不上服务器。联机需要先运行 server.mjs。', 'bad', 6000);
      }
    };
    $('#btn-join').onclick = async () => {
      const code = ($('#join-code').value || '').trim().toUpperCase();
      if (code.length < 4) return toast('房间码不对。', 'bad');
      try {
        const info = await Net.roomInfo(code);
        if (!info) return toast('房间不存在或已过期，请让房主重新创建。', 'bad', 6000);
        location.href = '/echo-v2.html?room=' + encodeURIComponent(code);
      } catch {
        toast('连不上服务器，稍后再试。', 'bad', 5000);
      }
    };
  }
  $('#btn-intuition').onclick = doIntuition;
  $('#btn-ask').onclick = toggleAsk;
  $('#btn-asklog').onclick = () => open('ov-asklog');
  $('#btn-board').onclick = () => open('ov-board');
  const elevBtn = $('#btn-elevator');
  if (elevBtn) elevBtn.onclick = () => (elevatorOpen() ? closeElevator() : openElevator());
  const mapBtn = $('#btn-map');
  if (mapBtn) mapBtn.onclick = () => (mapOpen() ? close('ov-map') : openMap());
  $$('#puzzle-grid [data-num]').forEach((b) => {
    b.onclick = () => {
      const v = b.dataset.num;
      if (v === 'clear') { puzzleCode = ''; $('#puzzle-result').textContent = ''; renderPuzzle(); return; }
      if (v === 'enter') { submitPuzzle(); return; }
      if (puzzleCode.length < 4) puzzleCode += v;
      renderPuzzle();
    };
  });
  $$('#board-tabs [data-board-tab]').forEach((b) => {
    b.onclick = () => {
      S.boardTab = b.dataset.boardTab;
      renderBoard();
    };
  });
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

const LOCAL_ROLE_TTL = 15000;
function localRoleKey(role) {
  return `echo2-local-owner-${role}`;
}

function claimLocalRole(role) {
  if (Net.online) return true;
  const key = localRoleKey(role);
  const now = Date.now();
  try {
    const old = JSON.parse(localStorage.getItem(key) || 'null');
    if (old && old.pid !== Net.pid && now - (old.at || 0) < LOCAL_ROLE_TTL) return false;
    localStorage.setItem(key, JSON.stringify({ pid: Net.pid, at: now }));
    return true;
  } catch {
    return true;
  }
}

function heartbeatLocalRole(role) {
  if (Net.online) return;
  clearInterval(S.localRoleTimer);
  const pump = () => {
    try {
      const old = JSON.parse(localStorage.getItem(localRoleKey(role)) || 'null');
      if (!old || old.pid === Net.pid) {
        localStorage.setItem(localRoleKey(role), JSON.stringify({ pid: Net.pid, at: Date.now() }));
      }
    } catch {}
  };
  pump();
  S.localRoleTimer = setInterval(pump, 3000);
}

function releaseLocalRole(role) {
  if (!role || Net.online) return;
  try {
    const old = JSON.parse(localStorage.getItem(localRoleKey(role)) || 'null');
    if (old && old.pid === Net.pid) localStorage.removeItem(localRoleKey(role));
  } catch {}
}

window.addEventListener('beforeunload', () => releaseLocalRole(S.me));

async function enter(role, opts = {}) {
  Sfx.unlock();
  Sfx.startAmbient();
  if (!Net.online && !claimLocalRole(role)) {
    toast('这个角色已经被另一个窗口占用。', 'bad', 5000);
    return;
  }
  if (Net.online) {
    if (!S.roomReady) {
      await verifyOnlineRoom();
      if (!S.roomReady) return;
    }
    let r = null;
    for (let i = 0; i < 3; i++) {
      r = await Net.claimRole(role);
      if (r.ok) break;
      await new Promise((res) => setTimeout(res, 350));
    }
    if (!r?.ok) {
      toast(r?.error || '这个角色已经有人了。', 'bad');
      return;
    }
    if (!opts.fresh) {
      let got = false;
      if (S.roomInfo?.state) got = applyRoomState(S.roomInfo.state);
      if (!got) got = await pullRoomState();
      if (!got) await requestPeerState(role);
    }
  } else {
    heartbeatLocalRole(role);
  }
  S.world.difficulty = S.pendingDifficulty || S.world.difficulty || 'normal';
  S.pendingDifficulty = null;
  applyDifficultyUI();
  S.me = role;
  clearInterval(roomWatchTimer);
  sessionStorage.setItem('study.role', role);
  close('ov-start');
  $('#scene').classList.remove('actors-hidden');
  S.roomKey = '';
  commit();
  log(`<b>${L.ROLE_INFO[role].name} · ${L.ROLE_INFO[role].title}</b>　${L.ROLE_INFO[role].desc}`, 'mine');
  const ch = L.currentChapter(S.world);
  const resumed = ch && ch.id !== 'prologue';
  if (resumed) toast(`已接上上次的进度：${ch.title}`, '', 5000);
  else toast('现场检查开始。各自取证，找到关键事实后收束本章。', '', 6000);
  if (opts.fresh) {
    const rt = $('#room-transition');
    rt.classList.remove('cover', 'show', 'leaving');
    $('#scene').classList.remove('scene-veiled');
  } else {
    playRoomIntro();
  }
}

function hardReset(broadcast) {
  const prevDiff = S.world?.difficulty || S.pendingDifficulty || 'normal';
  Net.clear();
  try {
    localStorage.removeItem(INTRO_KEY);
  } catch {}
  S.world = L.newWorld();
  S.world.difficulty = prevDiff;
  S.players.A = L.newPlayer('A');
  S.players.B = L.newPlayer('B');
  S.equipped = null;
  S.endShown = false;
  S.finaleShown = false;
  S.serverHasState = false;
  S.roomKey = '';
  S.timelinePick = null;
  S.boardTab = 'evidence';
  S.pendingDifficulty = null;
  clearInterval(S.submitTimer);
  closeAll();
  $('#log-list').innerHTML = '';
  $('#answer-box').hidden = false;
  applyDifficultyUI();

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
