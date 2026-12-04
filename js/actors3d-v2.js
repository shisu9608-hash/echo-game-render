import * as THREE from './three.module.js';
import { CHARS } from './characters-v2.js';
import { currentPose } from './anim-v2.js';

const ROLES = ['A', 'B', 'S', 'N1', 'N2', 'N3', 'N4'];
const DEG = Math.PI / 180;

let sceneEl = null;
let canvas = null;
let renderer = null;
let scene = null;
let camera = null;
let actors = new Map();
let running = false;
let lastTime = 0;
let width = 0;
let height = 0;

const OUTLINE_MAT = new THREE.LineBasicMaterial({ color: 0x080d0f, transparent: true, opacity: 0.6 });

function addOutline(mesh, angle = 28) {
  try {
    const line = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, angle), OUTLINE_MAT);
    line.renderOrder = 2;
    mesh.add(line);
  } catch {}
  return mesh;
}

function color(value, fallback = '#3b454b') {
  try { return new THREE.Color(value || fallback); } catch { return new THREE.Color(fallback); }
}

function flat(colorValue, opts = {}) {
  return new THREE.MeshLambertMaterial({
    color: colorValue,
    flatShading: true,
    transparent: false,
    ...opts,
  });
}

function addBox(parent, w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = false;
  m.receiveShadow = false;
  parent.add(m);
  return m;
}

function addCyl(parent, r, h, material, x = 0, y = 0, z = 0, seg = 6) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.84, r, h, seg), material);
  m.position.set(x, y, z);
  parent.add(m);
  addOutline(m);
  return m;
}

function addSphere(parent, r, material, x = 0, y = 0, z = 0, detail = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), material);
  m.position.set(x, y, z);
  parent.add(m);
  addOutline(m, 24);
  return m;
}

function makeActor(role) {
  const c = CHARS[role] || CHARS.A;
  const b = c.build || 1;
  const skin = flat(color(c.skin, '#b68f72'), { flatShading: false });
  const shade = flat(color(c.skinShade, '#8f6d54'), { flatShading: false });
  const coat = flat(color(c.coatGrad?.[0], '#3a4650'));
  const coatDark = flat(color(c.coatGrad?.[1], '#202b33'));
  const trouser = flat(color(c.trouser, '#1b2329'));
  const shoe = flat(color(c.shoe, '#0b0d0f'));
  const shirt = flat(color(c.shirt, '#c9c3b4'));
  const hair = flat(color(c.hairColor, '#211914'));
  const accent = flat(color(c.accent, '#8a7b5a'));
  const dark = flat('#101517');
  const lens = flat('#9ecdd0', { transparent: true, opacity: 0.24 });
  const materialList = [skin, shade, coat, coatDark, trouser, shoe, shirt, hair, accent, dark, lens];

  const root = new THREE.Group();
  root.userData.role = role;
  const hipY = 45;

  // legs pivot at hips; feet land on y=0
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 5.1 * b, hipY, 0);
    root.add(leg);
    addCyl(leg, 3.25 * b, 42, trouser, 0, -21, 0, 6);
    addBox(leg, 7.2 * b, 4.4, 10.5, shoe, 0, -43, 1.6);
    legs.push(leg);
  }

  const upper = new THREE.Group();
  upper.position.y = hipY;
  root.add(upper);

  // torso / coat: a tapered low-poly cylinder instead of a brick
  addCyl(upper, 9.4 * b, 26, coat, 0, 13, 0, 8).scale.set(1.0, 1, 0.92);
  addBox(upper, 5.5 * b, 14, 1.6, shirt, 0, 17, 5.1);
  if (c.style === 'overalls') {
    addBox(upper, 13 * b, 18, 1.5, coatDark, 0, 9, 5.2);
  } else {
    addBox(upper, 19 * b, 3, 10, coatDark, 0, 1, 0);
  }
  const hemY = c.style === 'lab' || c.style === 'trench' || c.style === 'parka' ? -9 : -3;
  addCyl(upper, 10.2 * b, 26, coatDark, 0, hemY, -1.2, 8).scale.set(1, 1, 0.84);
  addBox(upper, 5.5 * b, 1.4, 1.4, accent, 0, -3, 5.15);
  addBox(upper, 6 * b, 1.2, 1.2, accent, 0, 2, 5.1);

  // arms pivot at shoulders
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * (9.6 * b + 2.8), 25, 0);
    upper.add(arm);
    addCyl(arm, 2.7 * b, 27, coat, 0, -13.5, 0, 6);
    addSphere(arm, 2.5 * b, skin, 0, -28.5, 0, 1);
    arms.push(arm);
  }

  // neck and head
  addCyl(upper, 2.5 * b, 6, shade, 0, 30, 0, 7);
  const head = new THREE.Group();
  head.position.set(0, 38, 0);
  upper.add(head);
  addSphere(head, 8.1 * b, skin, 0, 0, 0, 1).scale.set(0.88, 1.02, 0.88);
  head.scale.setScalar(0.94);
  addSphere(head, 7.5 * b, shade, 0, 0, -1.8, 1).scale.set(0.9, 1.0, 0.55);

  // face (front is +Z, the camera side)
  const eyeY = 1.5;
  for (const side of [-1, 1]) {
    addSphere(head, 0.82, dark, side * 2.9 * b, eyeY, 7.25 * b, 1);
    addBox(head, 2.1 * b, 0.42, 0.4, dark, side * 2.9 * b, eyeY + 1.25, 7.3 * b);
  }
  addBox(head, 1.2, 2.7, 1.25, shade, 0, -0.9, 7.2 * b);
  addBox(head, 3.7 * b, 0.45, 0.5, dark, 0, -4.2, 7.1 * b);

  // hair and hat
  const hat = c.hat;
  if (!hat) {
    if (c.hair === 'bun') {
      addSphere(head, 8.2 * b, hair, 0, 2.4, -1.7, 1).scale.set(1.0, 0.55, 0.95);
      addSphere(head, 4.2 * b, hair, 0, 3.2, -7.3, 1);
    } else if (c.hair === 'ponytail') {
      addSphere(head, 8.2 * b, hair, 0, 2.4, -1.7, 1).scale.set(1.0, 0.6, 0.95);
      addCyl(head, 3.4 * b, 17, hair, 0, -2, -8.5, 6);
    } else if (c.hair === 'side') {
      addSphere(head, 8.3 * b, hair, 0, 2.0, -1.2, 1).scale.set(1.0, 0.55, 0.95);
      addBox(head, 2.5, 10, 5, hair, 0, -1, -5.8);
    } else {
      addSphere(head, 8.1 * b, hair, 0, 2.0, -1.2, 1).scale.set(1.0, 0.5, 0.95);
    }
  } else {
    addSphere(head, 8.0 * b, hair, 0, 1.8, -1.2, 1).scale.set(1.0, 0.5, 0.95);
    const crown = addCyl(head, 6.3 * b, 4.2, flat(color(c.hatColor, '#2a343c')), 0, 8.5, 0, 8);
    crown.scale.set(1.1, 1, 1.05);
    addBox(head, 14.5 * b, 1.2, 10.5, flat(color(c.hatColor, '#2a343c')), 0, 6.8, 1.0);
  }

  if (c.glasses) {
    for (const side of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.18, 4, 8), dark);
      ring.position.set(side * 3.0 * b, eyeY, 7.7 * b);
      head.add(ring);
    }
    addBox(head, 1.2, 0.18, 0.18, dark, 0, eyeY, 7.8 * b);
  }

  // ground contact shadow, a soft flat disc under the feet
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x030606, transparent: true, opacity: 0.42, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24), shadowMat);
  shadow.scale.set(15 * b, 4.2, 1);
  shadow.position.set(0, 1.2, -1.5);
  root.add(shadow);

  return { role, root, upper, head, legL: legs[0], legR: legs[1], armL: arms[0], armR: arms[1], materials: materialList, b, dir: 1, offline: false };
}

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

function sync(time) {
  if (!sceneEl) return;
  resize();
  const hidden = sceneEl.classList.contains('actors-hidden');
  const sr = sceneEl.getBoundingClientRect();
  if (!sr.width || !sr.height) return;

  for (const role of ROLES) {
    const el = document.getElementById('actor-' + role);
    let a = actors.get(role);
    if (!el) {
      if (a) a.root.visible = false;
      continue;
    }
    if (!a) {
      a = makeActor(role);
      a.root.visible = false;
      scene.add(a.root);
      actors.set(role, a);
    }
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const visible = !hidden && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 2 && rect.height > 2 && style.opacity !== '0';
    if (!visible) {
      a.root.visible = false;
      continue;
    }
    a.root.visible = true;
    const H = rect.height;
    const cx = rect.left - sr.left + rect.width / 2;
    const cy = sr.height - (rect.bottom - sr.top);
    const dt = Math.min(64, Math.max(1, time - (a.lastTime || time)));
    a.lastTime = time;

    let dx = a.lastX == null ? 0 : cx - a.lastX;
    let dy = a.lastY == null ? 0 : cy - a.lastY;
    if (Math.hypot(dx, dy) > 46) { dx = 0; dy = 0; } // room jump, not a walk step
    a.lastX = cx;
    a.lastY = cy;
    const walking = el.classList.contains('walking') || Math.hypot(dx, dy) > 0.18;
    a.phase = (a.phase || 0) + dt * (walking ? 0.011 : 0.0016);

    a.root.position.x = cx;
    a.root.position.y = cy;
    a.root.position.z = 0;
    a.root.scale.setScalar(H / 118);

    // 真正转身：左右走侧身，向上/远离镜头时转到背面，向下/靠近镜头时回正面
    let targetYaw = 0;
    if (walking) {
      if (Math.abs(dx) > Math.abs(dy) * 0.62) targetYaw = dx < 0 ? -Math.PI / 2 : Math.PI / 2;
      else targetYaw = dy < -0.05 ? Math.PI : 0;
    } else if (el.classList.contains('face-left')) {
      targetYaw = -Math.PI / 2;
    } else if (el.classList.contains('face-right')) {
      targetYaw = Math.PI / 2;
    }
    a.yaw = a.yaw == null ? targetYaw : a.yaw + (targetYaw - a.yaw) * 0.18;
    a.root.rotation.y = a.yaw;

    const p = currentPose(role) || {};
    const lean = (p.lean || 0) * DEG;
    a.upper.rotation.x = lean * 0.7;
    a.head.rotation.x = (p.head || 0) * DEG * 0.55;

    if (walking) {
      const swing = Math.sin(a.phase) * 0.58;
      a.legL.rotation.x = swing;
      a.legR.rotation.x = -swing;
      a.armL.rotation.x = -swing * 0.64;
      a.armR.rotation.x = swing * 0.64;
      a.root.position.y += Math.abs(Math.cos(a.phase)) * H * 0.016;
    } else {
      a.legL.rotation.x = ((p.legL || 0) - (p.lean || 0) * 0.82) * DEG * 0.9;
      a.legR.rotation.x = ((p.legR || 0) - (p.lean || 0) * 0.82) * DEG * 0.9;
      a.armL.rotation.x = (p.armL || 0) * DEG * 0.85;
      a.armR.rotation.x = (p.armR || 0) * DEG * 0.85;
      a.root.position.y += ((p.bob || 0) + (p.sink || 0)) * H / 220;
    }
    if (!walking && !p.legL && !p.armL && !p.lean) {
      a.upper.rotation.z = Math.sin(time * 0.0015 + role.charCodeAt(0)) * 0.012;
      a.head.rotation.z = Math.sin(time * 0.0011 + role.charCodeAt(0)) * 0.018;
    } else {
      a.upper.rotation.z = 0;
      a.head.rotation.z = 0;
    }

    const offline = el.classList.contains('offline');
    if (offline !== a.offline) {
      a.offline = offline;
      for (const m of a.materials) {
        m.transparent = offline;
        m.opacity = offline ? 0.44 : 1;
        m.needsUpdate = true;
      }
    }
  }
}

function loop(time) {
  if (!running) return;
  const dt = Math.min(50, time - lastTime || 16);
  lastTime = time;
  try {
    sync(time);
    renderer.render(scene, camera);
  } catch (err) {
    console.warn('[actors3d]', err);
  }
  requestAnimationFrame(loop);
}

export function initActors3D(sceneNode) {
  if (!sceneNode || renderer) return { sync: () => {} };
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
    return { sync: () => {} };
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  scene = new THREE.Scene();
  camera = new THREE.OrthographicCamera(0, 1, 1, 0, -500, 2000);
  camera.position.set(0, 0, 1000);

  scene.add(new THREE.AmbientLight(0xdde8e2, 1.05));
  const key = new THREE.DirectionalLight(0xfff0d0, 1.45);
  key.position.set(-0.5, 1, 1.6);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x8fc6d0, 0.4);
  fill.position.set(0.7, -0.2, 1.2);
  scene.add(fill);

  sceneEl.classList.add('scene-3d');

  const ro = new ResizeObserver(() => resize());
  ro.observe(sceneEl);
  window.addEventListener('resize', resize);

  running = true;
  requestAnimationFrame((t) => { lastTime = t; loop(t); });
  return { sync: () => sync(performance.now()) };
}
