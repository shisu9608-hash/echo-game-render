// 程序化音效：不引素材，全部用 Web Audio 现场合成。
// 浏览器要求先有一次用户手势，所以 AudioContext 在第一次点击时才创建。
const KEY = 'echo-sound';
let ctx = null;
let master = null;
let enabled = true;
let ambientWanted = false;
let ambient = null;
let visibilityBound = false;

try {
  enabled = localStorage.getItem(KEY) !== 'off';
} catch {}

function bindVisibility() {
  if (visibilityBound || typeof document === 'undefined') return;
  visibilityBound = true;
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) {
      ctx.suspend().catch(() => {});
    } else if (enabled && ambientWanted) {
      ctx.resume().then(() => startAmbient()).catch(() => {});
    }
  });
}

function ensure() {
  if (!enabled) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.07;
    master.connect(ctx.destination);
    bindVisibility();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone({ freq, to = freq, dur = 0.12, type = 'sine', gain = 1, delay = 0 }) {
  const c = ensure();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

// 很轻的房间底噪：低通过的白噪 + 55Hz 低频，一直循环
export function startAmbient() {
  ambientWanted = true;
  const c = ensure();
  if (!c || ambient) return;
  const len = Math.max(1, Math.floor(c.sampleRate * 2));
  const buffer = c.createBuffer(1, len, c.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = (last + (Math.random() * 2 - 1) * 0.08) * 0.98;
    data[i] = last;
  }
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 220;
  const gain = c.createGain();
  gain.gain.value = 0.055;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start();

  const hum = c.createOscillator();
  hum.type = 'sine';
  hum.frequency.value = 55;
  const humGain = c.createGain();
  humGain.gain.value = 0.012;
  hum.connect(humGain);
  humGain.connect(master);
  hum.start();

  ambient = { src, hum, gain, humGain };
}

export function stopAmbient(keepWanted = false) {
  if (!keepWanted) ambientWanted = false;
  if (!ambient || !ctx) return;
  const { src, hum, gain, humGain } = ambient;
  const t = ctx.currentTime;
  try {
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0.0001, t, 0.08);
    humGain.gain.cancelScheduledValues(t);
    humGain.gain.setTargetAtTime(0.0001, t, 0.08);
    src.stop(t + 0.25);
    hum.stop(t + 0.25);
  } catch {}
  ambient = null;
}

export function tick(urgent = false) {
  tone({
    freq: urgent ? 1180 : 880,
    dur: urgent ? 0.05 : 0.035,
    type: 'triangle',
    gain: urgent ? 0.55 : 0.28,
  });
}

export function unlock() {
  ensure();
}

export function isEnabled() {
  return enabled;
}

export function toggle() {
  enabled = !enabled;
  try {
    localStorage.setItem(KEY, enabled ? 'on' : 'off');
  } catch {}
  if (enabled) {
    ensure();
    if (ambientWanted) startAmbient();
    tone({ freq: 540, to: 720, dur: 0.09, type: 'triangle', gain: 0.7 });
  } else {
    stopAmbient(true);
  }
  return enabled;
}

export function tap() {
  tone({ freq: 460, to: 380, dur: 0.035, type: 'triangle', gain: 0.5 });
}

export function page() {
  tone({ freq: 760, to: 620, dur: 0.05, type: 'triangle', gain: 0.45 });
}

export function pickup() {
  tone({ freq: 660, dur: 0.10, type: 'sine', gain: 0.9 });
  tone({ freq: 990, dur: 0.16, type: 'sine', gain: 0.8, delay: 0.075 });
}

export function confirm() {
  tone({ freq: 520, dur: 0.10, type: 'triangle', gain: 0.7 });
  tone({ freq: 780, dur: 0.18, type: 'triangle', gain: 0.55, delay: 0.08 });
}

export function success() {
  const notes = [392, 523.25, 659.25, 783.99];
  notes.forEach((f, i) => tone({ freq: f, dur: 0.75 - i * 0.08, type: 'sine', gain: 0.55, delay: i * 0.12 }));
  tone({ freq: 196, dur: 1.1, type: 'sine', gain: 0.25 });
}

export function error() {
  tone({ freq: 220, to: 150, dur: 0.18, type: 'sawtooth', gain: 0.35 });
}

export function bad() {
  tone({ freq: 92, to: 42, dur: 1.1, type: 'sawtooth', gain: 0.30 });
  tone({ freq: 180, to: 70, dur: 0.55, type: 'triangle', gain: 0.16, delay: 0.04 });
  tone({ freq: 55, dur: 1.4, type: 'sine', gain: 0.26, delay: 0.08 });
}
