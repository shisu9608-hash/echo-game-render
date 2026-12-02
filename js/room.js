// ============================================================
//  房间外壳：一点透视的墙面与地板
//  不用 CSS 3D 变换（不可控），直接用 SVG 把透视线画死。
//  之后所有可交互物件仍然叠在它上面。
// ============================================================

export function roomSvg(W = 1600, H = 900) {
  const floorY = H * 0.60; // 墙脚线
  const vp = { x: W * 0.46, y: H * 0.32 }; // 灭点（视平线）

  // 地板缝：从画面底边指向灭点，被墙脚线截断
  const t = (floorY - H) / (vp.y - H);
  let planks = '';
  for (let xb = -520; xb <= W + 520; xb += 122) {
    const x1 = xb + t * (vp.x - xb);
    planks += `M ${xb} ${H} L ${x1.toFixed(1)} ${floorY} `;
  }
  // 地板横缝：越远越密
  let joints = '';
  for (let i = 1; i <= 9; i++) {
    const y = floorY + (H - floorY) * Math.pow(i / 10, 1.85);
    joints += `M 0 ${y.toFixed(1)} L ${W} ${y.toFixed(1)} `;
  }
  // 墙纸竖纹
  let stripes = '';
  for (let x = 0; x <= W; x += 64) {
    stripes += `M ${x} 0 L ${x} ${floorY} `;
  }

  return `
<svg class="room-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="rm-wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#131e22"/>
      <stop offset="0.45" stop-color="#1e2d33"/>
      <stop offset="1" stop-color="#25363c"/>
    </linearGradient>
    <linearGradient id="rm-side" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="rgba(0,0,0,0.55)"/>
      <stop offset="1" stop-color="rgba(0,0,0,0)"/>
    </linearGradient>
    <linearGradient id="rm-side2" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0" stop-color="rgba(0,0,0,0.5)"/>
      <stop offset="1" stop-color="rgba(0,0,0,0)"/>
    </linearGradient>
    <linearGradient id="rm-floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1a1008"/>
      <stop offset="0.35" stop-color="#2a1a0d"/>
      <stop offset="1" stop-color="#0d0703"/>
    </linearGradient>
    <linearGradient id="rm-fog" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="rgba(10,16,18,0.72)"/>
      <stop offset="1" stop-color="rgba(10,16,18,0)"/>
    </linearGradient>
    <radialGradient id="rm-lamp" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="rgba(242,186,104,0.20)"/>
      <stop offset="0.55" stop-color="rgba(242,186,104,0.07)"/>
      <stop offset="1" stop-color="rgba(242,186,104,0)"/>
    </radialGradient>
    <linearGradient id="rm-board" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#33200f"/>
      <stop offset="1" stop-color="#180e06"/>
    </linearGradient>
  </defs>

  <!-- 墙 -->
  <rect x="0" y="0" width="${W}" height="${floorY}" fill="url(#rm-wall)"/>
  <path d="${stripes}" stroke="rgba(255,255,255,0.055)" stroke-width="3" fill="none"/>
  <!-- 墙角压暗 -->
  <rect x="0" y="0" width="${W * 0.16}" height="${floorY}" fill="url(#rm-side)"/>
  <rect x="${W * 0.84}" y="0" width="${W * 0.16}" height="${floorY}" fill="url(#rm-side2)"/>
  <!-- 顶部檐口 -->
  <rect x="0" y="0" width="${W}" height="16" fill="#0b1417"/>
  <rect x="0" y="16" width="${W}" height="3" fill="rgba(255,255,255,0.05)"/>
  <!-- 墙面灯光 -->
  <ellipse cx="${W * 0.55}" cy="${floorY * 0.78}" rx="${W * 0.26}" ry="${floorY * 0.36}" fill="url(#rm-lamp)"/>

  <!-- 地板 -->
  <rect x="0" y="${floorY}" width="${W}" height="${H - floorY}" fill="url(#rm-floor)"/>
  <path d="${planks}" stroke="rgba(0,0,0,0.55)" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="${planks}" stroke="rgba(255,214,160,0.05)" stroke-width="1" fill="none" stroke-linecap="round"/>
  <path d="${joints}" stroke="rgba(0,0,0,0.42)" stroke-width="2.5" fill="none"/>
  <!-- 地板上的灯光 -->
  <ellipse cx="${W * 0.55}" cy="${floorY + (H - floorY) * 0.26}" rx="${W * 0.26}" ry="${(H - floorY) * 0.34}" fill="url(#rm-lamp)"/>
  <!-- 远端雾气，把地板和墙分开 -->
  <rect x="0" y="${floorY}" width="${W}" height="${(H - floorY) * 0.22}" fill="url(#rm-fog)"/>

  <!-- 踢脚线 -->
  <rect x="0" y="${floorY - 16}" width="${W}" height="16" fill="url(#rm-board)"/>
  <rect x="0" y="${floorY - 16}" width="${W}" height="2" fill="rgba(255,225,180,0.14)"/>
  <rect x="0" y="${floorY - 2}" width="${W}" height="4" fill="rgba(0,0,0,0.55)"/>
</svg>`;
}

export function mountRoom() {
  const host = document.getElementById('room');
  if (!host) return;
  host.innerHTML = roomSvg();

  // 轻微视差：房间跟着鼠标反向挪一点，制造纵深
  const scene = document.getElementById('scene');
  if (!scene) return;
  scene.addEventListener('pointermove', (e) => {
    const r = scene.getBoundingClientRect();
    const dx = (e.clientX - r.left) / r.width - 0.5;
    const dy = (e.clientY - r.top) / r.height - 0.5;
    host.style.transform = `translate(${(-dx * 16).toFixed(1)}px, ${(-dy * 9).toFixed(1)}px) scale(1.035)`;
  });
  scene.addEventListener('pointerleave', () => {
    host.style.transform = 'translate(0, 0) scale(1.035)';
  });
}
