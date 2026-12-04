// ============================================================
//  引擎：不碰 DOM，不碰网络。可以直接用 node 跑测试。
//  内容全部来自 content.js。
// ============================================================
import { EVID, TOOLS, ROOMS, SUSPECTS, CHAPTERS, CHAPTER_ROOMS, TIMELINE, chapterOf, FINALE, ENDINGS, FINAL_REPORT, SECRETS, SIDE_ENDINGS, ACHIEVEMENTS, CHAPTER_UNLOCKS } from './content-v2.js';
import { BODY_REGIONS } from './body-v2.js';

export { EVID, TOOLS, ROOMS, SUSPECTS, CHAPTERS, CHAPTER_ROOMS, TIMELINE, FINALE, ENDINGS, FINAL_REPORT, SECRETS, SIDE_ENDINGS, ACHIEVEMENTS, CHAPTER_UNLOCKS };

export const ROLES = ['A', 'B'];
export const ROLE_INFO = {
  A: { name: '沈默', title: '调查员', desc: '前刑警。能翻现场、调记录、开旧锁。' },
  B: { name: '林雾', title: '法医', desc: '验尸、验痕、鉴定现场数据。' },
};

export const SUBMIT_WINDOW = 8000;

export function newWorld() {
  const first = CHAPTERS[0];
  return {
    rev: 1,
    chapter: first.id,
    room: first.start,
    flags: {},
    difficulty: 'normal',
    ended: null,
    stats: { locks: 0, threats: 0, hidden: 0, visited: 0, puzzles: 0 },
    visited: {},
    unlockedRooms: {},
    hiddenVisited: {},
    since: Date.now(),
  };
}

export function newPlayer(role) {
  return {
    role,
    inv: {},
    secrets: {},
    asked: {},
    judged: {},
    finale: null,
    finalReport: null,
    finalSignedAt: 0,
    room: null,
    pos: null,
    intuition: 3,
    submitAt: 0,
    submitCh: null,
    closeAt: 0,
  };
}

export const has = (p, id) => !!(p && p.inv && p.inv[id]);

export function grant(p, id) {
  if (!p.inv[id]) {
    p.inv[id] = true;
    return true;
  }
  return false;
}

export function invList(p) {
  return Object.keys(p.inv || {}).filter((k) => EVID[k]).map((k) => ({ id: k, ...EVID[k] }));
}

export function labelOf(id) {
  return TOOLS[id]?.label || EVID[id]?.label || id;
}

export const currentChapter = (w) => chapterOf(w.chapter);
export const currentRoom = (w) => ROOMS[w.room] || ROOMS[Object.keys(ROOMS)[0]];
// 每个玩家有自己的房间：p.room 没设时退回章节默认房间
export const roomOf = (w, p) => ROOMS[(p && p.room) || w.room] || currentRoom(w);
export const hotspotOf = (w, p, id) => roomOf(w, p)?.hotspots?.[id] || null;

// 当前这个玩家"有资格动手"的点：能拿、角色对、还没拿
export function takeFor(h, role) {
  const t = h?.take;
  if (!t) return null;
  if (role && t.role && t.role !== role && t.alt) return t.alt;
  return t;
}

export function takeIds(h, role) {
  const t = takeFor(h, role);
  if (!t) return [];
  return Array.isArray(t.id) ? t.id : [t.id];
}

export function canTake(w, p, id) {
  const h = hotspotOf(w, p, id);
  if (!h?.take) return false;
  return !takeIds(h, p.role).every((x) => has(p, x));
}

export function liveHotspots(w, p) {
  const room = roomOf(w, p);
  const out = [];
  for (const id of Object.keys(room?.hotspots || {})) {
    const h = room.hotspots[id];
    if (canTake(w, p, id)) out.push(id);
    else if (h.exam && p.role === 'B' && BODY_REGIONS.some((r) => !p.asked['exam:' + r.id])) out.push(id);
  }
  return out;
}

// 法医分区验尸
export function actExam(w, p, regionId) {
  if (p.role !== 'B') return { ok: false, msg: '需法医操作。' };
  const r = BODY_REGIONS.find((x) => x.id === regionId);
  if (!r) return { ok: false, msg: '?' };
  const key = 'exam:' + regionId;
  if (p.asked[key]) return { ok: false, msg: '已检验。' };
  p.asked[key] = true;
  (r.ev || []).forEach((id) => grant(p, id));
  return { ok: true, text: r.text, grant: r.ev || [], label: r.label };
}

export function examDone(p, regionId) {
  return !!p.asked['exam:' + regionId];
}

// ---------------- 判断 ----------------
// 两个指标打架时，玩家要选信哪个。选错不给证据，但可以重来。
export function judgeOf(w) {
  return currentChapter(w).judge || null;
}

export function actJudge(w, p, choiceId) {
  const j = judgeOf(w);
  if (!j) return { ok: false, msg: '这里没有需要判断的东西。' };
  if (j.role && j.role !== p.role) return { ok: false, msg: '这个判断不属于你。' };
  if (p.judged[j.id]) return { ok: false, msg: '已经下过结论了。' };
  const missing = (j.need || []).filter((id) => !has(p, id));
  if (missing.length) return { ok: false, need: missing, msg: '先把两个数都拿到手。' };

  const opt = j.options.find((o) => o.id === choiceId);
  if (!opt) return { ok: false, msg: '?' };

  if (choiceId !== j.correct) {
    return { ok: true, right: false, text: opt.text };
  }
  p.judged[j.id] = choiceId;
  (opt.grant || []).forEach((id) => grant(p, id));
  return { ok: true, right: true, text: opt.text, grant: opt.grant || [] };
}

export function actLook(w, p, id) {
  const h = hotspotOf(w, p, id);
  if (!h) return { ok: false, msg: '' };
  if (typeof h.look === 'function') {
    const r = h.look(w, p) || {};
    return { ok: true, title: r.title || h.label, text: r.text || '', tip: r.tip || '' };
  }
  return { ok: true, title: h.label, text: h.text || '', tip: h.tip || '' };
}

export function actTake(w, p, id) {
  const h = hotspotOf(w, p, id);
  const t = takeFor(h, p.role);
  if (!h || !t) return { ok: false, msg: '' };
  const ids = Array.isArray(t.id) ? t.id : [t.id];
  if (ids.every((x) => has(p, x))) return { ok: false, msg: '已持有。' };
  ids.forEach((x) => grant(p, x));
  return { ok: true, got: ids[0], ids, msg: t.msg || '' };
}

export const OPTIONAL_EVID = [
  'ev_code_note', 'ev_hidden_letter', 'ev_hidden_ledger', 'ev_hidden_photo',
  'ev_clinic_manifest', 'ev_dorm_note', 'ev_secret_manifest', 'ev_vault_manifest',
  'ev_relay_note', 'ev_underpass_note', 'ev_stairwell_note',
  'ev_office_panel', 'ev_lobby_drawer', 'ev_radio_spares', 'ev_mess_order',
  'ev_clinic_records', 'ev_cold_gauge', 'ev_lab_samples', 'ev_office2_files',
  'ev_antenna_crate', 'ev_generator_fuel', 'ev_archive_map', 'ev_vault_deposit',
  'ev_dorm_drawer', 'ev_relay_calibration', 'ev_underpass_junction', 'ev_safe_ticket',
  'ev_pump_log', 'ev_reservoir_letter',
];

export function markVisited(w, roomId) {
  if (!roomId) return;
  w.visited = w.visited || {};
  w.stats = w.stats || { locks: 0, threats: 0, hidden: 0, visited: 0, puzzles: 0 };
  if (!w.visited[roomId]) {
    w.visited[roomId] = true;
    w.stats.visited = (w.stats.visited || 0) + 1;
  }
}

export function accessibleRooms(w) {
  const ids = new Set(CHAPTER_ROOMS[w.chapter] || []);
  for (const rid of Object.keys(w.visited || {})) ids.add(rid);
  for (const rid of Object.keys(w.unlockedRooms || {})) ids.add(rid);
  if (w.flags?.hidden_open) ids.add('hidden');
  if (w.flags?.hidden2_open) ids.add('hidden2');
  if (w.flags?.platform_open) ids.add('platform');
  if (w.flags?.pump_open) ids.add('pump');
  if (w.flags?.reservoir_open) ids.add('reservoir');
  return [...ids].filter((id) => ROOMS[id]);
}

export function secretIds(players) {
  const ids = new Set();
  for (const role of ROLES) for (const id of Object.keys(players?.[role]?.secrets || {})) ids.add(id);
  return [...ids];
}

export const secretCount = (players) => secretIds(players).length;

export function threatFor(sid, p) {
  const t = SUSPECTS[sid]?.threat;
  if (!t) return null;
  if (!has(p, t.need)) return null;
  if (p.secrets?.[t.secret]) return null;
  return t;
}

export function actThreat(w, p, sid) {
  const s = SUSPECTS[sid];
  const t = s?.threat;
  if (!t) return { ok: false, msg: '这个人没有能被逼问的秘密。' };
  if (!has(p, t.need)) return { ok: false, msg: '你手里还没有能让他改口的东西。' };
  if (p.secrets?.[t.secret]) return { ok: false, msg: '这个秘密已经问出来了。' };
  p.secrets = p.secrets || {};
  p.secrets[t.secret] = { at: Date.now(), sid };
  w.stats = w.stats || { locks: 0, threats: 0, hidden: 0 };
  w.stats.threats = (w.stats.threats || 0) + 1;
  w.rev++;
  return { ok: true, text: t.text, secret: t.secret, label: SECRETS[t.secret]?.label || t.secret };
}

export function markHidden(w, roomId) {
  if (!['hidden', 'hidden2', 'pump', 'reservoir'].includes(roomId)) return;
  w.hiddenVisited = w.hiddenVisited || {};
  w.stats = w.stats || { locks: 0, threats: 0, hidden: 0 };
  if (!w.hiddenVisited[roomId]) {
    w.hiddenVisited[roomId] = true;
    w.stats.hidden = (w.stats.hidden || 0) + 1;
  }
}

export function achievementValues(w, players) {
  return {
    locks: w.stats?.locks || 0,
    threats: w.stats?.threats || 0,
    hidden: w.stats?.hidden || 0,
    visited: w.stats?.visited || 0,
    puzzles: ['hidden_open','hidden2_open','pump_open','reservoir_open'].filter((k) => w.flags?.[k]).length,
    optional: OPTIONAL_EVID.filter((id) => ROLES.some((role) => has(players?.[role], id))).length,
    side: sideEndingFor(players) ? 1 : 0,
    secrets: secretCount(players),
  };
}

export function achievementsFor(w, players) {
  const values = achievementValues(w, players);
  return ACHIEVEMENTS.map((a) => {
    const value = values[a.stat] || 0;
    const tier = a.tiers.filter((n) => value >= n).length;
    return { ...a, value, tier, unlocked: tier > 0, next: a.tiers[tier] ?? null };
  });
}

export function sideEndingFor(players) {
  const count = secretCount(players);
  if (count >= 3) return { id: 'all', ...SIDE_ENDINGS.all };
  if (count === 2) return { id: 'pair', ...SIDE_ENDINGS.pair };
  if (count === 1) {
    const id = secretIds(players)[0];
    const key = id === 'secret_zhou' ? 'zhou' : id === 'secret_cheng' ? 'cheng' : 'xu';
    return { id: key, ...SIDE_ENDINGS[key] };
  }
  return null;
}

export function actAsk(w, p, suspectId, qid) {
  const s = SUSPECTS[suspectId];
  const q = s?.topics.find((t) => t.id === qid);
  if (!q) return { ok: false, msg: '?' };
  if (q.requires && !q.requires(w, p)) return { ok: false, msg: q.locked || '你现在问不出这个。' };
  const key = suspectId + ':' + qid;
  if (p.asked[key]) return { ok: false, msg: '已问询。' };
  p.asked[key] = true;
  (q.grant || []).forEach((id) => grant(p, id));
  return { ok: true, answer: q.answer, grant: q.grant || [], hint: q.hint || '' };
}

// 这个人还有几句话说不出（有前置条件没满足）
export function lockedTopics(w, p, suspectId) {
  const s = SUSPECTS[suspectId];
  if (!s) return 0;
  return s.topics.filter(
    (t) => (!t.ch || t.ch === w.chapter) && t.requires && !t.requires(w, p) && !p.asked[suspectId + ':' + t.id]
  ).length;
}

export function actIntuition(w, p) {
  if (p.intuition <= 0) return { ok: false, msg: '直觉已用尽。' };
  const live = liveHotspots(w, p);
  if (!live.length) return { ok: false, msg: '当前无可操作对象。' };
  p.intuition--;
  return { ok: true, live };
}

// 装备作用于目标
export function actUse(w, p, toolId, hotId) {
  const tool = TOOLS[toolId];
  if (!tool) return { ok: false, msg: '没有这件装备。' };
  if (tool.role && tool.role !== p.role) return { ok: false, msg: '这不是你的装备。' };
  const h = hotspotOf(w, p, hotId);
  if (!h) return { ok: false, msg: '' };
  const u = h.use;
  if (!u || u.tool !== toolId) {
    return { ok: false, msg: `「${tool.label}」对${h.label || '这里'}用不上。` };
  }
  const ids = u.ev ? (Array.isArray(u.ev) ? u.ev : [u.ev]) : [];
  if (ids.length && ids.every((id) => has(p, id))) {
    return { ok: false, msg: '该取到的已经取到了。' };
  }
  ids.forEach((id) => grant(p, id));
  if (toolId === 'lockpick') {
    w.stats = w.stats || { locks: 0, threats: 0, hidden: 0 };
    w.stats.locks = (w.stats.locks || 0) + 1;
  }
  return { ok: true, msg: u.text || `${tool.label}用在了${h.label}上。`, grant: ids };
}

// ---------------- 章节合议 ----------------
export function needsFor(w, role) {
  return currentChapter(w).verdict?.[role] || [];
}

export function missingFor(w, p) {
  return needsFor(w, p.role).filter((id) => !has(p, id));
}

export function canConclude(w, p) {
  return missingFor(w, p).length === 0;
}

// ---------------- 章节收束 ----------------
export function coreFor(w, role) {
  return currentChapter(w).core?.[role] || [];
}

export function missingCore(w, p) {
  return coreFor(w, p.role).filter((id) => !has(p, id));
}

export function coreReady(w, p) {
  return missingCore(w, p).length === 0;
}

// 这一章不判对错。两个人都拿到自己那一半核心事实后，谁先收束都可以。
export function actClose(w, players, role) {
  const p = players[role];
  if (!p) return { ok: false, msg: '?' };
  if (w.ended === 'chapter') return { ok: false, msg: '本章已收束。' };
  if (!currentChapter(w).core) return { ok: false, msg: '这一章不需要收束。' };
  if (!coreReady(w, p)) return { ok: false, msg: '还有关键事实没确认。' };
  if (!coreReady(w, players.A) || !coreReady(w, players.B)) {
    return { ok: false, msg: '还有关键事实没确认。' };
  }

  w.ended = 'chapter';
  w.rev++;
  return { ok: true, ended: true };
}

export function actSubmit(w, players, role, choiceId) {
  const p = players[role];
  const ch = currentChapter(w);
  if (!ch.verdict) return { ok: false, msg: '本章无需合议。' };
  const options = ch.verdict.options;
  if (!options) {
    const miss = missingFor(w, p);
    if (miss.length) return { ok: false, msg: '证据还不够。' };
  }
  let choice = choiceId;
  if (options) {
    if (!choice) choice = options.find((o) => o.correct)?.id || options[0]?.id;
    const opt = options.find((o) => o.id === choice);
    if (!opt) return { ok: false, msg: '先选一个结论。' };
    p.verdictChoice = choice;
    if (!opt.correct) {
      w.ended = 'bad';
      w.ending = opt.bad || ch.verdict.badEnding || 'bad-verdict';
      w.rev++;
      return { ok: true, ended: true, bad: true, ending: w.ending };
    }
  }
  p.submitAt = Date.now();
  p.submitCh = w.chapter;
  const other = players[role === 'A' ? 'B' : 'A'];
  const fresh = other && other.submitAt && other.submitCh === w.chapter;
  if (fresh && Math.abs(p.submitAt - other.submitAt) <= SUBMIT_WINDOW && canConclude(w, other)) {
    w.ended = 'chapter';
    w.rev++;
    return { ok: true, ended: true };
  }
  return { ok: true, waiting: true, msg: '已确认。等待对方确认。' };
}

// ---------------- 章节推进 ----------------
export function nextChapter(w) {
  const from = w.chapter;
  const i = CHAPTERS.findIndex((c) => c.id === from);
  const n = CHAPTERS[i + 1];
  if (!n) return null;
  w.chapter = n.id;
  w.room = n.start;
  w.visited = w.visited || {};
  w.visited[n.start] = true;
  w.unlockedRooms = w.unlockedRooms || {};
  for (const rid of (CHAPTER_UNLOCKS[from] || [])) w.unlockedRooms[rid] = true;
  w.ended = null;
  w.ending = null;
  w.since = Date.now();
  w.rev++;
  return n;
}

// ---------------- 指认 ----------------
export function confrontOf(w) {
  return currentChapter(w).confront || null;
}

export function currentClaim(w) {
  const c = confrontOf(w);
  if (!c) return null;
  return c.claims[w.claim || 0] || null;
}

export function actConfront(w, players, p, itemId) {
  const c = confrontOf(w);
  const claim = currentClaim(w);
  if (!c || !claim) return { ok: false, msg: '现在没有要对质的话。' };
  if (!p.inv[itemId]) return { ok: false, msg: '你手上没有这件东西。' };

  p.confront = p.confront || {};
  p.confront[claim.id] = itemId;

  const a = players.A.confront?.[claim.id];
  const b = players.B.confront?.[claim.id];
  const mineRight = itemId === claim.need[p.role];
  if (!mineRight) {
    return { ok: true, resolved: false, mine: false, text: '她没有接话。这件不对。' };
  }
  if (a && b) {
    const bothRight = a === claim.need.A && b === claim.need.B;
    if (bothRight) {
      w.claim = (w.claim || 0) + 1;
      w.rev++;
      const done = w.claim >= c.claims.length;
      if (done) {
        grant(players.A, 'ev_confession');
        grant(players.B, 'ev_confession');
      }
      return { ok: true, resolved: true, mine: true, text: claim.resolve, done };
    }
    return { ok: true, resolved: false, mine: true, text: '你这边压对了，他那件不对。' };
  }
  return { ok: true, resolved: false, mine: true, text: '压上去。等对方也把东西拿出来。' };
}
// ---------------- 终章 ----------------
export const isFinale = (w) => !!currentChapter(w).finale;

export function finaleOptions(role) {
  return FINALE[role] || null;
}

export function actFinale(w, players, role, choiceId) {
  if (!isFinale(w)) return { ok: false, msg: '还没到结账的时候。' };
  if (w.ended === 'finale') return { ok: false, msg: '已经结账了。' };
  const f = FINALE[role];
  if (!f || !f.options.some((o) => o.id === choiceId)) return { ok: false, msg: '?' };

  const p = players[role];
  p.finale = choiceId;
  const a = players.A.finale;
  const b = players.B.finale;
  if (a && b) {
    w.ended = 'finale';
    w.ending = `${a}-${b}`;
    w.rev++;
    return { ok: true, done: true, ending: w.ending };
  }
  return { ok: true, waiting: true };
}

// 终章唯一一次提交：两个人各填自己的字段，签完不能再改。
export function actFinalReport(w, players, role, report) {
  if (!isFinale(w)) return { ok: false, msg: '还没到写报告的时候。' };
  if (w.ended === 'finale') return { ok: false, msg: '报告已经结案。' };
  if (w.ended === 'bad') return { ok: false, msg: '这一局已经结束。' };
  const p = players[role];
  if (!p) return { ok: false, msg: '?' };
  if (p.finalReport) return { ok: false, msg: '你已经签过字了。' };

  const fields = FINAL_REPORT.roles[role] || [];
  for (const key of fields) {
    if (!report || !report[key]) return { ok: false, msg: '报告还没填完。' };
  }

  const optionSets = {
    culprit: FINAL_REPORT.culprit,
    method: FINAL_REPORT.method,
    stager: FINAL_REPORT.stager,
    time: FINAL_REPORT.time,
    data: FINAL_REPORT.data,
  };
  for (const [key, options] of Object.entries(optionSets)) {
    if (report[key] && !options.some((o) => o.id === report[key])) {
      return { ok: false, msg: '报告有一栏无效。' };
    }
  }
  for (const key of ['evidenceA', 'evidenceB']) {
    if (report[key] && !p.inv?.[report[key]]) return { ok: false, msg: '你手上没有这件证物。' };
  }

  p.finalReport = { ...report };
  p.finalSignedAt = Date.now();
  const a = players.A.finalReport;
  const b = players.B.finalReport;
  if (!a || !b) {
    w.rev++;
    return { ok: true, waiting: true, msg: '已签字，等对方。' };
  }
  return resolveFinalReport(w, players);
}

// 两端可能同时签字，最后由谁先收到对方签好的状态都可以在这里统一结算。
export function resolveFinalReport(w, players) {
  if (!isFinale(w)) return { ok: false, msg: '还没到写报告的时候。' };
  if (w.ended === 'finale') return { ok: false, msg: '报告已经结案。' };
  const a = players.A?.finalReport;
  const b = players.B?.finalReport;
  if (!a || !b) return { ok: false, msg: '报告还没签完。' };

  const truth = FINAL_REPORT.truth;
  const ok =
    a.culprit === truth.culprit &&
    a.method === truth.method &&
    truth.evidenceA.includes(a.evidenceA) &&
    b.stager === truth.stager &&
    b.time === truth.time &&
    truth.evidenceB.includes(b.evidenceB) &&
    ['open', 'seal'].includes(b.data);

  w.ended = ok ? 'finale' : 'bad';
  w.ending = ok ? `both-${b.data}` : 'bad-final';
  w.rev++;
  return { ok: true, done: true, bad: !ok, ending: w.ending };
}

export function endingOf(key) {
  return ENDINGS[key] || null;
}
