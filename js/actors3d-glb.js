import * as THREE from './three.module.js';
import { GLTFLoader } from './GLTFLoader.js';
import { currentPose } from './anim-v2.js';

const ROLES = ['A', 'B', 'S', 'N1', 'N2', 'N3', 'N4'];
const MODELS = Object.fromEntries(ROLES.map((r) => [r, `/assets/actors/${r}.glb`]));

let sceneEl = null;
let canvas = null;
let renderer = null;
let scene = null;
let camera = null;
let actors = new Map();
let loaded = false;
let width = 0;
let height = 0;

function resize() {
  if (!sceneEl || !renderer) return;
  const w = Math.max(1, Math.round(sceneEl.clientWidth));
  const h = Math.max(1, Math.round(sceneEl.clientHeight));
  if (w === width && h === height) return;
  width = w; height = h;
  renderer.setSize(w, h, false);
  camera.left = 0; camera.right = w; camera.top = h; camera.bottom = 0;
  camera.updateProjectionMatrix();
}

function findBones(root) {
  const wanted = ['thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'upperarm_l', 'upperarm_r',
    'lowerarm_l', 'lowerarm_r', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head'];
  const out = {};
  root.traverse((o) => {
    if (o.isBone) {
      const name = o.name.toLowerCase();
      for (const want of wanted) {
        if (name === want.toLowerCase() || name.endsWith('_' + want.toLowerCase().replace(/^.*_/, ''))) {
          if (!out[want]) out[want] = o;
        }
      }
    }
  });
  // more forgiving aliases
  root.traverse((o) => {
    if (!o.isBone) return;
    const n = o.name.toLowerCase().replace(/[_\s-]/g, '');
    const map = {
      thighleft: 'thigh_l', leftthigh: 'thigh_l', thighright: 'thigh_r', rightthigh: 'thigh_r',
      calfleft: 'calf_l', leftcalf: 'calf_l', calfright: 'calf_r', rightcalf: 'calf_r',
      upperarmleft: 'upperarm_l', leftupperarm: 'upperarm_l', upperarmright: 'upperarm_r', rightupperarm: 'upperarm_r',
      lowerarmleft: 'lowerarm_l', leftlowerarm: 'lowerarm_l', lowerarmright: 'lowerarm_r', rightlowerarm: 'lowerarm_r',
      head: 'Head', neck: 'neck_01', spine01: 'spine_01', spine02: 'spine_02', spine03: 'spine_03',
    };
    if (map[n] && !out[map[n]]) out[map[n]] = o;
  });
  for (const b of Object.values(out)) b.userData.rest = b.rotation.clone();
  return out;
}

function rotateBoneWorld(bone, axis, angle) {
  if (!bone) return;
  bone.updateWorldMatrix(true, false);
  const parentQ = new THREE.Quaternion();
  bone.parent.getWorldQuaternion(parentQ);
  const worldQ = new THREE.Quaternion();
  bone.getWorldQuaternion(worldQ);
  const worldRot = new THREE.Quaternion().setFromAxisAngle(axis, angle);
  const targetQ = worldRot.multiply(worldQ);
  bone.quaternion.copy(parentQ.clone().invert().multiply(targetQ).normalize());
  bone.updateWorldMatrix(true, false);
}

async function loadActor(role) {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(MODELS[role]);
  const root = gltf.scene;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const min = box.min, max = box.max;
  const modelHeight = Math.max(0.01, max.y - min.y);
  root.position.set(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2);

  const wrap = new THREE.Group();
  wrap.add(root);
  wrap.userData.role = role;
  const bones = findBones(root);
  // lower the T-pose arms once, in world space
  rotateBoneWorld(bones.upperarm_l, new THREE.Vector3(0, 0, 1), -Math.PI / 2);
  rotateBoneWorld(bones.upperarm_r, new THREE.Vector3(0, 0, 1), Math.PI / 2);
  for (const key of ['upperarm_l', 'upperarm_r']) {
    if (bones[key]) bones[key].userData.rest = bones[key].rotation.clone();
  }

  return {
    role, root, wrap, bones, modelHeight,
    phase: 0, lastX: null, lastY: null, lastTime: 0, yaw: 0, offline: false,
  };
}

function animateActor(a, time, rect, el, sceneH) {
  const dt = Math.min(64, Math.max(1, time - (a.lastTime || time)));
  a.lastTime = time;
  const cx = rect.left - sceneEl.getBoundingClientRect().left + rect.width / 2;
  const cy = sceneH - (rect.bottom - sceneEl.getBoundingClientRect().top);
  const dx = a.lastX == null ? 0 : cx - a.lastX;
  const dy = a.lastY == null ? 0 : cy - a.lastY;
  const jump = Math.hypot(dx, dy) > 46;
  a.lastX = cx; a.lastY = cy;

  const H = rect.height;
  const walking = !jump && (el.classList.contains('walking') || Math.hypot(dx, dy) > 0.16);
  a.phase += dt * (walking ? 0.008 : 0.0012);

  let targetYaw = 0;
  if (walking) {
    if (Math.abs(dx) > Math.abs(dy) * 0.62) targetYaw = dx < 0 ? -Math.PI / 2 : Math.PI / 2;
    else targetYaw = dy < -0.05 ? Math.PI : 0;
  } else if (el.classList.contains('face-left')) targetYaw = -Math.PI / 2;
  else if (el.classList.contains('face-right')) targetYaw = Math.PI / 2;
  a.yaw += (targetYaw - a.yaw) * 0.18;

  a.wrap.position.set(cx, cy, 0);
  a.wrap.scale.setScalar(H / a.modelHeight);
  a.wrap.rotation.y = a.yaw;
  // per-frame vertical step bounce
  a.root.position.y = 0;

  const b = a.bones;
  const swing = walking ? Math.sin(a.phase) * 0.62 : 0;
  const rest = (bone) => bone?.userData?.rest;
  const set = (bone, axis, value) => {
    if (!bone) return;
    const r = rest(bone);
    bone.rotation[axis] = (r ? r[axis] : 0) + value;
  };

  if (walking) {
    set(b.thigh_l, 'x', swing);
    set(b.thigh_r, 'x', -swing);
    set(b.calf_l, 'x', Math.max(0, -swing) * 0.45);
    set(b.calf_r, 'x', Math.max(0, swing) * 0.45);
    set(b.upperarm_l, 'x', -swing * 0.72);
    set(b.upperarm_r, 'x', swing * 0.72);
    set(b.lowerarm_l, 'x', 0.12);
    set(b.lowerarm_r, 'x', 0.12);
    a.root.position.y = Math.abs(Math.cos(a.phase)) * 0.012;
  } else {
    const p = currentPose(a.role) || {};
    const lean = (p.lean || 0) * Math.PI / 180;
    set(b.spine_01, 'x', lean * 0.22);
    set(b.spine_02, 'x', lean * 0.22);
    set(b.spine_03, 'x', lean * 0.18);
    set(b.Head, 'x', (p.head || 0) * Math.PI / 180 * 0.35);
    set(b.upperarm_l, 'x', (p.armL || 0) * Math.PI / 180 * -0.55);
    set(b.upperarm_r, 'x', (p.armR || 0) * Math.PI / 180 * -0.55);
    a.root.position.y = ((p.bob || 0) + (p.sink || 0)) * a.modelHeight / 220;
  }

  const offline = el.classList.contains('offline');
  if (offline !== a.offline) {
    a.offline = offline;
    a.root.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        m.transparent = offline;
        m.opacity = offline ? 0.42 : 1;
        m.needsUpdate = true;
      }
    });
  }
  a.wrap.visible = true;
}

function frame(time) {
  if (!loaded || !sceneEl) {
    requestAnimationFrame(frame);
    return;
  }
  resize();
  const hidden = sceneEl.classList.contains('actors-hidden');
  const sr = sceneEl.getBoundingClientRect();
  if (!sr.width) {
    requestAnimationFrame(frame);
    return;
  }
  for (const [role, a] of actors) {
    const el = document.getElementById('actor-' + role);
    if (!el) { a.wrap.visible = false; continue; }
    const st = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const visible = !hidden && st.display !== 'none' && st.visibility !== 'hidden' && rect.width > 2 && rect.height > 2 && st.opacity !== '0';
    if (!visible) { a.wrap.visible = false; continue; }
    animateActor(a, time, rect, el, sr.height);
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

export async function initActors3D(sceneNode) {
  if (!sceneNode || renderer) return;
  sceneEl = sceneNode;
  canvas = document.createElement('canvas');
  canvas.className = 'actors-3d';
  canvas.setAttribute('aria-hidden', 'true');
  sceneEl.appendChild(canvas);
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.warn('[actors3d] WebGL unavailable', err);
    canvas.remove();
    return;
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  scene = new THREE.Scene();
  camera = new THREE.OrthographicCamera(0, 1, 1, 0, -500, 2000);
  camera.position.set(0, 0, 1000);

  scene.add(new THREE.AmbientLight(0xdde8e2, 0.55));
  const key = new THREE.DirectionalLight(0xfff0d0, 0.95);
  key.position.set(-0.6, 1.0, 1.4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x86c1cc, 0.38);
  rim.position.set(0.8, 0.2, -0.4);
  scene.add(rim);

  const results = await Promise.allSettled(ROLES.map(loadActor));
  results.forEach((r, idx) => {
    if (r.status === 'fulfilled') {
      actors.set(ROLES[idx], r.value);
      scene.add(r.value.wrap);
    } else {
      console.warn('[actors3d] model failed', ROLES[idx], r.reason);
    }
  });
  if (!actors.size) {
    canvas.remove();
    return;
  }
  loaded = true;
  sceneEl.classList.add('scene-3d');
  const ro = new ResizeObserver(resize);
  ro.observe(sceneEl);
  window.addEventListener('resize', resize);
  requestAnimationFrame(frame);
}
