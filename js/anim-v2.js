// ============================================================
//  动作层：走位、步态、手势、物件特写
//  走路是逐帧驱动的（跟距离绑定），不是 CSS 过渡，所以不会瞬移。
//  两个窗口跑同一份脚本，双方看到同一个人在同一个位置做同一件事。
// ============================================================
import { characterMarkup, refsFor, geometry, CHARS } from './characters-v2.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

// 场景坐标（百分比；y 从场景顶部算，锚点 = 脚底中心）
export const SPOTS = {
  A: { x: 43, y: 91 },
  B: { x: 55, y: 92 },
  S: { x: 89, y: 91 },
  desk: { x: 58, y: 89 },
  cabinet: { x: 27, y: 89 },
  push: { x: 28.5, y: 88 },
  sill: { x: 79, y: 81 },
  painting: { x: 42, y: 89 },
  servant: { x: 86, y: 90 },
};

const actors = {}; // role -> { el, refs, geom, pos }

const actorEl = (role) => document.getElementById('actor-' + role);

function sceneBox() {
  const el = document.getElementById('scene');
  return {
    w: el?.clientWidth || 1000,
    h: el?.clientHeight || 600,
    el,
  };
}

// ---------------- 装配 ----------------
const ACTOR_SLOTS = ['A', 'B', 'S', 'N1', 'N2', 'N3', 'N4'];

export function mountAll() {
  for (const role of ACTOR_SLOTS) {
    const el = document.getElementById('actor-' + role);
    if (!el) continue;
    el.innerHTML = characterMarkup(role);
    actors[role] = {
      el,
      refs: refsFor(role),
      geom: geometry(role),
      pos: { x: 50, y: 90 },
    };
    if (role[0] === 'N') el.style.display = 'none';
  }
  resetAll();
}

function setPos(role, x, y) {
  const a = actors[role];
  if (!a) return;
  a.pos = { x, y };
  a.el.style.left = x + '%';
  a.el.style.top = y + '%';
  // 近大远小：站得越靠下（离镜头越近）越大
  const s = 1 + (y - 60) * 0.01;
  a.el.style.height = (30 * s * (CHARS[role].height || 1)).toFixed(2) + '%';
  a.el.style.zIndex = String(10 + Math.round(y));
  a.el.style.transform = 'translate(-50%, -100%)';
}

export function place(role, spot) {
  const a = actors[role];
  if (!a) return;
  setPos(role, spot.x, spot.y);
  restPose(role);
  a.el.classList.remove('walking', 'push', 'bend', 'crouch', 'talk', 'lookaround', 'nod');
}

export function resetAll() {
  place('A', SPOTS.A);
  place('B', SPOTS.B);
  place('S', SPOTS.S);
}

export function isNear(role, spot, eps = 6) {
  const p = actors[role]?.pos;
  return !!p && Math.hypot(p.x - spot.x, p.y - spot.y) <= eps;
}

export function posOf(role) {
  const p = actors[role]?.pos;
  return p ? { x: p.x, y: p.y } : null;
}

// 走这段路要多久；0 表示距离太近，直接落位
export function walkMs(role, spot) {
  const a = actors[role];
  if (!a) return 0;
  const { w, h } = sceneBox();
  const dx = spot.x - a.pos.x;
  const dy = spot.y - a.pos.y;
  const distPx = Math.hypot((dx / 100) * w, (dy / 100) * h);
  if (distPx < 12) return 0;
  return Math.max(430, Math.min(2600, (distPx / 165) * 1000));
}

function showActor(role) {
  const el = actorEl(role);
  if (el) el.style.display = '';
}

function hideActor(role) {
  const el = actorEl(role);
  if (el) el.style.display = 'none';
}

// 切房间时把人物摆到新位置
// opts: { me: 'A'|'B', peerHere: bool, peerPos: {x,y}|null }
export function useRoom(spots = {}, npcs = [], opts = {}) {
  const me = opts.me === 'B' ? 'B' : 'A';
  const peer = me === 'A' ? 'B' : 'A';

  showActor(me);
  if (spots[me]) place(me, spots[me]);

  // 对方只在同一个房间时出现
  if (opts.peerHere && opts.peerPos) {
    showActor(peer);
    place(peer, opts.peerPos);
  } else {
    hideActor(peer);
  }

  for (const slot of ['S', 'N1', 'N2', 'N3', 'N4']) {
    const el = actorEl(slot);
    if (!el) continue;
    const n = npcs.find((x) => x.slot === slot);
    if (!n) {
      el.style.display = 'none';
      delete el.dataset.suspect;
      continue;
    }
    el.style.display = '';
    el.classList.add('talkable');
    el.dataset.suspect = n.id;
    const nameEl = el.querySelector('.actor-name');
    if (nameEl) {
      nameEl.textContent = n.name || '';
      nameEl.hidden = !n.name;
    }
    place(slot, n.spot);
  }
}

export async function goTo(role, x, y) {
  await walkTo(role, { x, y });
}

function face(role, dir) {
  const a = actors[role];
  if (!a) return;
  a.el.classList.toggle('face-left', dir < 0);
  a.el.classList.toggle('face-right', dir > 0);
}

export function faceTo(role, x) {
  const a = actors[role];
  if (!a || !a.pos) return;
  const dx = x - a.pos.x;
  if (Math.abs(dx) < 0.3) return;
  face(role, dx < 0 ? -1 : 1);
}

// ---------------- 姿态 ----------------
function pose(a, p = {}) {
  if (!a || !a.refs) return;
  a.lastPose = p;
  const g = a.geom;
  const lean = p.lean || 0;
  const legL = (p.legL || 0) - lean * 0.82;
  const legR = (p.legR || 0) - lean * 0.82;
  const bob = p.bob || 0;
  const sink = p.sink || 0;

  a.refs.fig.setAttribute(
    'transform',
    `translate(0 ${(bob + sink).toFixed(2)}) rotate(${lean.toFixed(2)} ${g.hip.x} ${g.hip.y})`
  );
  a.refs.legL.setAttribute('transform', `rotate(${legL.toFixed(2)} ${g.legL.x} ${g.legL.y})`);
  a.refs.legR.setAttribute('transform', `rotate(${legR.toFixed(2)} ${g.legR.x} ${g.legR.y})`);
  a.refs.armL.setAttribute('transform', `rotate(${(p.armL || 0).toFixed(2)} ${g.armL.x} ${g.armL.y})`);
  a.refs.armR.setAttribute('transform', `rotate(${(p.armR || 0).toFixed(2)} ${g.armR.x} ${g.armR.y})`);
  a.refs.head.setAttribute('transform', `rotate(${(p.head || 0).toFixed(2)} 50 40)`);
}

export function currentPose(role) {
  return actors[role]?.lastPose || null;
}

export function restPose(role) {
  pose(actors[role], {});
}

// 逐帧补间
function tween(ms, fn) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const step = (now) => {
      const raw = Math.min(1, (now - t0) / ms);
      fn(easeInOut(raw), raw);
      if (raw < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

// ---------------- 走路 ----------------
export async function walkTo(role, spot) {
  const a = actors[role];
  if (!a) return;
  const { w, h } = sceneBox();
  const dx = spot.x - a.pos.x;
  const dy = spot.y - a.pos.y;
  const distPx = Math.hypot((dx / 100) * w, (dy / 100) * h);

  if (distPx < 12) {
    setPos(role, spot.x, spot.y);
    restPose(role);
    return;
  }

  if (Math.abs(dx) > 0.6) face(role, dx < 0 ? -1 : 1);

  const dur = Math.max(430, Math.min(2600, (distPx / 165) * 1000));
  const from = { ...a.pos };
  a.el.classList.add('walking');

  await tween(dur, (e, raw) => {
    setPos(role, from.x + dx * e, from.y + dy * e);
    // 步频跟着时间走，一次半步约 170ms
    const phase = ((raw * dur) / 170) * Math.PI;
    const s = Math.sin(phase);
    pose(a, {
      legL: s * 26,
      legR: -s * 26,
      armL: -s * 16,
      armR: s * 16,
      bob: Math.abs(Math.cos(phase)) * 1.7,
      lean: 2.5,
    });
  });

  a.el.classList.remove('walking');
  restPose(role);
}

// ---------------- 手势 ----------------
export async function bend(role, ms = 500, deg = 16) {
  const a = actors[role];
  if (!a) return;
  a.el.classList.add('away');
  await tween(ms, (e) => {
    pose(a, {
      lean: deg * e,
      armL: 14 * e,
      armR: -10 * e,
      sink: 3 * e,
    });
  });
  a.el.classList.remove('away');
  restPose(role);
}

export async function crouch(role, ms = 700) {
  const a = actors[role];
  if (!a) return;
  a.el.classList.add('away');
  await tween(ms, (e) => {
    pose(a, { lean: 24 * e, sink: 16 * e, armL: 20 * e, armR: -6 * e, legL: 6 * e, legR: -6 * e });
  });
  a.el.classList.remove('away');
}

export async function pushPose(role, on, ms = 380) {
  const a = actors[role];
  if (!a) return;
  await tween(ms, (e) => {
    const k = on ? e : 1 - e;
    pose(a, { lean: 11 * k, sink: 3 * k, armL: 62 * k, armR: 62 * k, legL: -12 * k, legR: 16 * k });
  });
}

// 按名字做一个动作；名字不认识就退化成说话
export async function gesture(role, name, ms = 500) {
  if (name === 'talk') return talk(role, ms);
  if (name === 'nod') return nod(role, ms);
  if (name === 'bend') return bend(role, ms);
  if (name === 'lookaround') return lookAround(role, ms);
  return talk(role, ms);
}

export async function talk(role, ms = 600) {  const a = actors[role];
  if (!a) return;
  const n = Math.max(1, Math.round(ms / 300));
  for (let i = 0; i < n; i++) {
    await tween(150, (e) => {
      const k = Math.sin(e * Math.PI);
      pose(a, { lean: 3 * k, armL: 10 * k, armR: -6 * k, head: 3 * k });
    });
    await tween(150, () => pose(a, {}));
  }
}

export async function nod(role, ms = 600) {
  const a = actors[role];
  if (!a) return;
  const n = Math.max(1, Math.round(ms / 300));
  for (let i = 0; i < n; i++) {
    await tween(150, (e) => pose(a, { lean: 8 * Math.sin(e * Math.PI) }));
    await tween(150, () => pose(a, {}));
  }
}

export async function lookAround(role, ms = 900) {
  const a = actors[role];
  if (!a) return;
  await tween(ms / 2, (e) => pose(a, { head: -16 * Math.sin(e * Math.PI), lean: -2 * e }));
  await tween(ms / 2, (e) => pose(a, { head: 16 * Math.sin(e * Math.PI), lean: 2 * (1 - e) }));
  pose(a, {});
}

// ---------------- 物件 ----------------
export async function effect(sel, cls, ms) {
  const el = document.querySelector(sel);
  if (!el) return;
  el.classList.add(cls);
  await sleep(ms);
  el.classList.remove(cls);
}

async function slideCabinet(ms = 1100) {
  const cab = document.querySelector('.cabinet');
  const { el } = sceneBox();
  if (!cab) return;
  cab.style.transition = `transform ${ms}ms cubic-bezier(.32,.72,.24,1)`;
  cab.style.transform = 'translateX(-57%) rotate(-0.4deg)';
  el?.classList.add('moved');
  await sleep(ms);
}

async function slideActor(role, dxPercent, ms) {
  const a = actors[role];
  if (!a) return;
  const from = { ...a.pos };
  await tween(ms, (e) => setPos(role, from.x + dxPercent * e, from.y));
}

// 做完了往旁边退半步，别把东西挡住
function settle(role, spot, dx) {
  walkTo(role, { x: spot.x + dx, y: spot.y });
}

// ---------------- 脚本 ----------------
export const SCRIPTS = {
  'take-bottle': async (role) => {
    await walkTo(role, SPOTS.desk);
    await bend(role, 420, 15);
    await effect('.bottle', 'held', 640);
    settle(role, SPOTS.desk, 7);
  },
  'inspect-bottle': async (role) => {
    await walkTo(role, SPOTS.desk);
    await bend(role, 380, 14);
    await effect('.bottle', 'held', 950);
    await effect('.bottle', 'glinting', 820);
    settle(role, SPOTS.desk, 7);
  },
  'inspect-sill': async (role) => {
    await walkTo(role, SPOTS.sill);
    await bend(role, 520, 22);
    await effect('.sill', 'glinting', 900);
    settle(role, SPOTS.sill, -7);
  },
  'take-dust': async (role) => {
    await walkTo(role, SPOTS.cabinet);
    await crouch(role, 760);
    settle(role, SPOTS.cabinet, 7);
  },
  ask: async (role) => {
    await walkTo(role, SPOTS.servant);
    face('S', -1);
    await Promise.all([talk(role, 620), nod('S', 620)]);
  },
  submit: async (role) => {
    await walkTo(role, SPOTS.desk);
    await bend(role, 420, 16);
  },
  lookaround: async (role) => {
    await lookAround(role, 900);
  },
  'push-cabinet': async (role) => {
    await walkTo(role, SPOTS.push);
    await pushPose(role, true, 420);
    await Promise.all([slideCabinet(1100), slideActor(role, -12, 1100)]);
    await pushPose(role, false, 380);
  },
};

export async function run(name, role) {
  const fn = SCRIPTS[name];
  if (!fn) return;
  try {
    await fn(role);
  } catch (e) {
    console.warn('[anim]', name, e);
  }
}
