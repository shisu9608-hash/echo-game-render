// ============================================================
//  尸体：一条连续外轮廓 + 分区数据
//  侧卧、侧视。脸靠轮廓本身表达（额、鼻、唇、下巴都在轮廓上），
//  不靠内部线条描五官——那个比例下画出来只会是碎线。
// ============================================================

const VB = { w: 240, h: 100 };

function smoothClosed(pts) {
  const n = pts.length;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(pts[n - 1], pts[0]);
  let d = `M ${start[0].toFixed(2)} ${start[1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % n]);
    d += ` Q ${p[0]} ${p[1]} ${m[0].toFixed(2)} ${m[1].toFixed(2)}`;
  }
  return d + ' Z';
}

// 侧卧：头在左，脚在右，顺时针一圈
const OUTLINE = [
  // 头顶 → 额头 → 眉弓 → 鼻梁 → 鼻尖 → 鼻下 → 上唇 → 下巴 → 下颌
  [43, 20], [36, 23], [31, 27], [29, 31], [26, 35], [27, 37.5], [26.6, 40], [29, 42], [32, 45], [38, 49],
  // 颈前 → 肩
  [45, 53], [54, 58], [63, 61],
  // 胸 → 腹 → 胯
  [78, 67], [96, 70], [114, 69], [130, 66],
  // 大腿前 → 膝 → 小腿前
  [146, 65], [162, 67], [178, 68], [194, 65], [206, 61],
  // 踝 → 脚
  [214, 62], [219, 57], [213, 53],
  // 小腿后 → 膝后 → 大腿后
  [200, 52], [186, 50], [170, 48], [152, 44],
  // 臀 → 腰 → 背
  [148, 41], [138, 36], [126, 31], [110, 29], [94, 27], [80, 27], [70, 29],
  // 肩 → 颈后 → 后脑
  [62, 31], [57, 29], [52, 25], [48, 22],
];

export function bodySvg(cls = '') {
  const silhouette = smoothClosed(OUTLINE);
  return `
<svg class="body-svg ${cls}" viewBox="0 0 ${VB.w} ${VB.h}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
  <defs>
    <clipPath id="bd-clip"><path d="${silhouette}"/></clipPath>
  </defs>

  <!-- 地面影子：硬边 -->
  <ellipse cx="118" cy="70" rx="94" ry="11" fill="rgba(0,0,0,0.4)"/>

  <!-- 血泊 -->
  <ellipse cx="34" cy="57" rx="19" ry="8.5" fill="#4a100c"/>
  <ellipse cx="20" cy="61" rx="5" ry="3" fill="#4a100c"/>
  <ellipse cx="48" cy="62" rx="4" ry="2.2" fill="#4a100c"/>
  <circle cx="53" cy="54" r="1.3" fill="#4a100c"/>

  <!-- 身体 -->
  <path d="${silhouette}" fill="#7c8890"/>

  <g clip-path="url(#bd-clip)">
    <!-- 裤子：顺着胯的弧线分界 -->
    <path d="M 140 20 C 150 34 152 52 146 72 C 160 78 200 78 240 76 L 240 20 Z" fill="#2c3540"/>
    <path d="M 140 20 C 150 34 152 52 146 72" fill="none" stroke="#1a2027" stroke-width="2"/>

    <!-- 头部皮肤 -->
    <ellipse cx="36" cy="33" rx="13" ry="14.5" fill="#d3b18a"/>

    <!-- 头发：后脑一圈，露出脸 -->
    <path d="M 32 29 C 34 22 41 19 47 21 C 53 24 55 31 53 38 C 53 31 49 26 43 25 C 38 24 34 26 32 29 Z" fill="#171009"/>
    <path d="M 33 28 C 37 23 44 22 48 26" fill="none" stroke="#2b2015" stroke-width="1.3"/>

    <!-- 耳朵 -->
    <ellipse cx="41" cy="36" rx="2.6" ry="3.4" fill="#c2a07a"/>

    <!-- 闭着的眼睛：一条弧 -->
    <path d="M 30.5 32.5 C 32 31.6 33.6 31.8 34.6 32.6" fill="none" stroke="#6d5236" stroke-width="1.1" stroke-linecap="round"/>

    <!-- 创口：后脑 -->
    <path d="M 47 24 L 53 30" stroke="#5c0f0b" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M 48 25 L 52 29" stroke="#8a1a12" stroke-width="1.2" stroke-linecap="round"/>

    <!-- 身前的手：只露手背和手指 -->
    <path d="M 96 72 C 101 74 105 75 108 76" stroke="#d3b18a" stroke-width="5.4" stroke-linecap="round" fill="none"/>
    <path d="M 105 74 L 110 78" stroke="#a8835c" stroke-width="1" stroke-linecap="round"/>
    <path d="M 106 77 L 110 81" stroke="#a8835c" stroke-width="1" stroke-linecap="round"/>

    <!-- 贴地的暗部 -->
    <path d="M 48 56 C 78 72 112 73 142 67" fill="none" stroke="rgba(0,0,0,0.22)" stroke-width="14"/>
    <path d="M 146 64 C 174 64 196 62 210 60" fill="none" stroke="rgba(0,0,0,0.2)" stroke-width="11"/>
  </g>

  <!-- 掉在一边的鞋 -->
  <ellipse cx="150" cy="80" rx="8.5" ry="4.4" fill="#15100c" transform="rotate(-6 150 80)"/>
  <!-- 地上的笔 -->
  <path d="M 176 86 L 190 82" stroke="#3a3f45" stroke-width="2" stroke-linecap="round"/>
  <circle cx="192" cy="81" r="1.4" fill="#c8b06a"/>
</svg>`;
}

// 场景里用：SVG 打底，如果 assets/body.png 存在就盖在上面
export function bodyLayer() {
  return `<div class="body-wrap">${bodySvg()}
    <img class="body-photo" src="assets/body.png" alt="" onerror="this.remove()">
  </div>`;
}

export const BODY_REGIONS = [
  {
    id: 'head',
    label: '头部',
    x: 0.5,
    y: 30,
    w: 16,
    h: 66,
    ev: ['ev_wound', 'ev_temple', 'ev_epidural', 'ev_postmortem'],
    text: '后脑有一处凹陷性创口，但边缘没有出血和生活反应；左侧颞部被头发盖住的地方有淤血和骨折线，颅内有硬膜外血肿。后脑伤是死后形成的，真正的致命伤在左侧。',
  },
  {
    id: 'back',
    label: '背部',
    x: 18,
    y: 6,
    w: 32,
    h: 88,
    ev: ['ev_livor'],
    text: '尸斑集中在背侧，指压不褪。尸身没有被翻动过——发现时的姿势，就是倒下时的姿势。',
  },
  {
    id: 'hand',
    label: '右手',
    x: 49,
    y: 70,
    w: 11,
    h: 24,
    ev: ['ev_hands'],
    text: '右手指甲缝内嵌有深色织物纤维，指尖有轻微擦伤。生前有过抓握。',
  },
];
