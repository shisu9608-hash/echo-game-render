// ============================================================
//  尸体：按剧情死法画的三角度遗体
//  - 一氧化碳中毒：尸斑樱桃红，没有血泊
//  - 后脑创口是死后补击：边缘干涸，没有生活反应
//  - 右手有煤油/烟灰，指甲无挣扎伤
//  - 侧卧、俯卧、仰卧
// ============================================================

const SIDE = { w: 240, h: 100 };
const TOP = { w: 260, h: 112 };

function sideSvg() {
  return `
<svg class="body-svg" viewBox="0 0 ${SIDE.w} ${SIDE.h}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
  <ellipse cx="118" cy="76" rx="96" ry="10" fill="rgba(0,0,0,.44)"/>
  <!-- 远侧腿 -->
  <path d="M 124 59 C 155 61 186 62 211 59 L 216 66 C 188 71 155 72 124 70 Z" fill="#161e24"/>
  <ellipse cx="216" cy="66" rx="9" ry="5" fill="#0d1012" transform="rotate(-4 216 66)"/>
  <!-- 躯干与大衣 -->
  <path d="M 48 41 C 72 34 108 37 131 47 L 134 72 C 106 80 72 79 50 72 Z" fill="#2b353b"/>
  <path d="M 54 43 C 75 39 103 41 121 48 L 122 55 C 100 49 75 48 56 52 Z" fill="#121a1f" opacity=".8"/>
  <path d="M 56 46 L 70 55 L 58 61 Z" fill="#b9b1a2"/>
  <path d="M 68 47 L 62 63 L 78 55 Z" fill="#1a2429"/>
  <!-- 近侧腿 -->
  <path d="M 126 49 C 158 47 190 49 213 54 L 210 62 C 189 64 159 65 128 66 Z" fill="#222c32"/>
  <ellipse cx="218" cy="57" rx="9" ry="5" fill="#0e1113" transform="rotate(-5 218 57)"/>
  <!-- 靠近镜头的手臂 -->
  <path d="M 70 49 C 86 53 96 63 108 72" stroke="#2b353b" stroke-width="10" stroke-linecap="round" fill="none"/>
  <path d="M 106 71 C 110 72 114 75 118 77" stroke="#bda086" stroke-width="6" stroke-linecap="round" fill="none"/>
  <ellipse cx="118" cy="78" rx="4" ry="2.8" fill="rgba(22,16,12,.55)"/>
  <path d="M 113 75 L 118 80 M 115 73 L 120 78" stroke="#8e7055" stroke-width=".9" stroke-linecap="round"/>
  <!-- 头 -->
  <ellipse cx="34" cy="36" rx="14" ry="16" fill="#c2a38a"/>
  <ellipse cx="40" cy="39" rx="8" ry="11" fill="rgba(0,0,0,.07)"/>
  <path d="M 24 31 C 26 21 35 17 44 20 C 51 23 54 30 52 38 C 50 30 45 25 38 25 C 32 25 27 27 24 31 Z" fill="#1a1310"/>
  <ellipse cx="41" cy="40" rx="2.8" ry="3.6" fill="#a9866a"/>
  <!-- 闭眼、鼻、唇、尸斑 -->
  <path d="M 27 35 C 29 34 31 34 33 35" stroke="#5c4232" stroke-width="1.15" fill="none" stroke-linecap="round"/>
  <path d="M 30 39 Q 28 41 26.5 41.5" stroke="#9c7b61" stroke-width="1" fill="none" stroke-linecap="round"/>
  <path d="M 27 45 Q 30 46.2 33 45" stroke="#763b34" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  <path d="M 25 41 C 29 39 34 39 37 42 C 34 47 28 47 25 44 Z" fill="rgba(115,32,28,.25)"/>
  <!-- 后脑干涸创口 -->
  <path d="M 45 26 L 51 32" stroke="#3b1712" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M 46 27 L 50 31" stroke="#5a2a20" stroke-width="1.1" stroke-linecap="round"/>
  <!-- 背侧尸斑，不是血泊 -->
  <path d="M 62 34 C 82 29 109 31 130 39" fill="none" stroke="rgba(130,34,30,.2)" stroke-width="7"/>
  <path d="M 73 43 C 94 40 115 43 131 50" fill="none" stroke="rgba(120,30,27,.16)" stroke-width="5"/>
  <!-- 掉落的笔和鞋 -->
  <ellipse cx="153" cy="82" rx="8" ry="4" fill="#14100d" transform="rotate(-7 153 82)"/>
  <path d="M 176 88 L 190 84" stroke="#3a3f45" stroke-width="2" stroke-linecap="round"/>
  <circle cx="192" cy="83" r="1.4" fill="#c8b06a"/>
</svg>`;
}

function horizontalSvg(prone) {
  const skin = '#c2a38a';
  const shade = '#9c7b61';
  const livid = 'rgba(120,30,27,.24)';
  const hair = '#1a1310';
  return `
<svg class="body-svg" viewBox="0 0 ${TOP.w} ${TOP.h}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
  <ellipse cx="130" cy="91" rx="120" ry="9" fill="rgba(0,0,0,.44)"/>
  <!-- 远侧腿 -->
  <path d="M 142 57 C 170 55 210 58 238 64 L 236 77 C 208 72 172 70 143 72 Z" fill="#151d22"/>
  <ellipse cx="242" cy="70" rx="12" ry="6" fill="#0c0f11"/>
  <!-- 近侧腿 -->
  <path d="M 142 37 C 174 34 211 37 239 45 L 236 58 C 208 51 174 48 143 50 Z" fill="#222b31"/>
  <ellipse cx="243" cy="51" rx="12" ry="6" fill="#0d1012"/>
  <!-- 躯干 -->
  <path d="M 51 33 C 68 27 102 26 135 32 L 148 42 L 147 72 C 119 85 79 85 54 77 Z" fill="${prone ? '#202b31' : '#2c363c'}"/>
  <path d="M 55 37 C 77 31 108 31 136 38 L 138 46 C 108 40 79 41 56 47 Z" fill="#11181c" opacity=".75"/>
  <!-- 手臂 -->
  <path d="M 54 40 C 41 45 32 56 29 70 C 34 76 43 77 49 71 C 51 59 58 52 68 48 Z" fill="#283238"/>
  <path d="M 145 43 C 158 47 169 58 174 70 C 170 77 161 79 155 73 C 152 61 146 55 138 51 Z" fill="#283238"/>
  <ellipse cx="31" cy="74" rx="8" ry="5.5" fill="${skin}"/>
  <ellipse cx="176" cy="73" rx="8" ry="5.5" fill="${skin}"/>
  <ellipse cx="177" cy="75" rx="5" ry="3" fill="rgba(16,12,9,.4)"/>
  <!-- 头颈 -->
  <ellipse cx="34" cy="56" rx="20" ry="22" fill="${skin}"/>
  <ellipse cx="42" cy="58" rx="10" ry="16" fill="rgba(0,0,0,.06)"/>
  <path d="M 14 54 C 15 38 26 28 39 30 C 51 32 56 42 56 55 C 53 46 46 41 37 41 C 27 41 19 46 14 54 Z" fill="${hair}"/>
  ${prone ? `
    <path d="M 22 36 C 28 29 41 28 49 35 C 54 41 54 49 50 56 C 44 46 35 43 27 46 Z" fill="${hair}"/>
    <path d="M 43 36 L 51 45" stroke="#3b1712" stroke-width="4.6" stroke-linecap="round"/>
    <path d="M 44 37 L 50 44" stroke="#5a2a20" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M 18 57 C 28 48 48 49 55 60 C 46 68 28 69 18 61 Z" fill="${livid}"/>
    <path d="M 58 44 C 91 38 125 40 142 48" fill="none" stroke="${livid}" stroke-width="9"/>
  ` : `
    <path d="M 25 57 Q 28 56 31 57 M 37 57 Q 40 56 43 57" stroke="#4f3727" stroke-width="1.1" fill="none" stroke-linecap="round"/>
    <path d="M 34 58 Q 32 63 35 65" stroke="${shade}" stroke-width="1" fill="none" stroke-linecap="round"/>
    <path d="M 28 69 Q 34 72 40 69" stroke="#763b34" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    <ellipse cx="22" cy="64" rx="4.5" ry="6" fill="${livid}"/>
  `}
  <!-- 衣服细节和尸斑 -->
  <path d="M 59 40 C 79 35 108 36 131 42" stroke="rgba(180,170,150,.16)" stroke-width="2" fill="none"/>
  <path d="M 59 78 C 87 85 116 85 140 78" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="4"/>
  <path d="M 60 47 C 86 42 114 43 134 50" fill="none" stroke="${livid}" stroke-width="4"/>
</svg>`;
}

function bodySvgFor(view) {
  if (view === 'body-back') return horizontalSvg(true);
  if (view === 'body-top') return horizontalSvg(false);
  return sideSvg();
}

// 场景与验尸页共用同一具 3D 人体制品，保证是同一个死者、同一套衣着
const CORPSE_FILE = { body: 'side', 'body-cold': 'side', 'body-back': 'back', 'body-top': 'top' };

function corpseImage(view) {
  const actual = CORPSE_FILE[view] ? view : 'body';
  const file = CORPSE_FILE[actual];
  return `<div class="body-wrap has-photo" data-body-view="${actual}"><img class="body-photo" src="/assets/corpse/${file}.png" alt="" draggable="false"></div>`;
}

export function bodyLayer(view = 'body') {
  return corpseImage(view);
}

export const BODY_REGIONS = [
  {
    id: 'head', label: '头部', x: 2, y: 8, w: 20, h: 56,
    ev: ['ev_nape_wound'],
    text: '后脑有一处创口，边缘没有出血，也没有生活反应；这一下是在死亡之后造成的。',
  },
  {
    id: 'back', label: '背部', x: 23, y: 5, w: 37, h: 68,
    ev: ['ev_cherry'],
    text: '尸斑呈樱桃红色，指压不褪。这种颜色不像普通冻死，更像一氧化碳。',
  },
  {
    id: 'hand', label: '右手', x: 38, y: 55, w: 14, h: 27,
    ev: ['ev_hand_oil'],
    text: '右手指缝里有少量煤油和烟灰，指甲边缘没有挣扎造成的伤。',
  },
];

const VIEW_REGIONS = {
  body: [
    { id: 'head-side', label: '面部', ev: ['ev_cherry'], text: '口唇和耳后呈樱桃红，指甲床没有发绀；这不像普通冻死。头发遮住了后脑，要翻到背面才能看见创口。' },
    { id: 'back-side', label: '背部', ev: ['ev_cherry'], text: '右侧尸斑呈樱桃红，指压不褪；分布符合一氧化碳中毒，不是普通失温。' },
    { id: 'hand-side', label: '右手', ev: ['ev_hand_oil'], text: '右手指缝里有煤油和烟灰，指甲边缘没有挣扎造成的伤。' },
  ],
  'body-back': [
    { id: 'head-back', label: '后脑', ev: ['ev_nape_wound'], text: '拨开后发，后脑有一处边缘干涸的创口，没有生活反应——这一下是在死亡之后补的。' },
    { id: 'back-back', label: '背部', ev: ['ev_cherry'], text: '背侧尸斑集中，与遗体俯卧的姿势一致；不是被拖到这里以后才形成的。' },
    { id: 'hand-back', label: '右手', ev: ['ev_hand_oil'], text: '右手从桌沿垂下，指缝有煤油和烟灰，手背没有防御性伤痕。' },
  ],
  'body-top': [
    { id: 'head-top', label: '体位', ev: [], text: '从上方看，遗体距煤油炉约两步，鞋跟没有拖擦痕，身下也没有移动留下的灰线；发现时就是这个位置。' },
    { id: 'back-top', label: '背部', ev: ['ev_cherry'], text: '俯视能看到双肩和鞋跟的落点一致，尸斑也按这个姿势沉积；现场没有第二组拖拽痕迹。' },
    { id: 'hand-top', label: '右手', ev: ['ev_hand_oil'], text: '右手朝煤油炉方向摊开，指缝有煤油和烟灰；没有抓挠或搏斗留下的伤。' },
  ],
};

export const BODY_VIEW_REGIONS = VIEW_REGIONS;
BODY_REGIONS.push(...Object.values(VIEW_REGIONS).flat());

// 验尸台视角：遗体覆盖尸布，只露出头部和右手；不再展示丑陋的裸体模型。
function examSvg(view) {
  const prone = view === 'body-back';
  const skin = '#b99b80';
  const shade = '#8e7055';
  const sheet = '#35413f';
  const sheet2 = '#232d2b';
  const metal = '#242e2d';
  const lip = '#6f3d36';
  const face = prone ? `
    <path d="M 17 48 C 19 34 30 27 42 30 C 53 33 57 43 55 55 C 51 45 44 40 35 41 C 26 42 21 44 17 48 Z" fill="#1a1310"/>
    <path d="M 42 34 L 49 42" stroke="#3b1712" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M 43 35 L 48 41" stroke="#5a2a20" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M 18 54 C 27 47 45 48 51 57 C 44 64 27 65 18 58 Z" fill="rgba(100,28,24,.22)"/>
  ` : `
    <path d="M 24 50 Q 27 49 30 50 M 35 50 Q 38 49 41 50" stroke="#4f3727" stroke-width="1" fill="none" stroke-linecap="round"/>
    <path d="M 32 51 Q 31 55 34 57" stroke="${shade}" stroke-width=".9" fill="none" stroke-linecap="round"/>
    <path d="M 27 60 Q 32 62 37 60" stroke="${lip}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    <ellipse cx="21" cy="56" rx="4" ry="5" fill="rgba(100,28,24,.2)"/>
  `;
  return `
<svg class="body-svg body-exam-svg" viewBox="0 0 260 112" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
  <ellipse cx="135" cy="94" rx="118" ry="9" fill="rgba(0,0,0,.5)"/>
  <rect x="46" y="76" width="190" height="7" rx="2" fill="${metal}"/>
  <rect x="58" y="82" width="6" height="22" fill="#1b2423"/><rect x="218" y="82" width="6" height="22" fill="#1b2423"/>
  <rect x="70" y="24" width="168" height="58" rx="28" fill="${sheet}"/>
  <rect x="66" y="30" width="174" height="54" rx="25" fill="${sheet2}" opacity=".55"/>
  <path d="M 76 33 C 104 22 158 20 210 30 L 230 48 L 222 80 C 174 86 112 84 72 74 Z" fill="${sheet}"/>
  <path d="M 80 36 C 108 27 160 26 208 35" fill="none" stroke="rgba(190,210,200,.12)" stroke-width="3"/>
  <path d="M 96 50 C 130 43 176 44 211 52" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="4"/>
  <path d="M 112 34 C 144 28 180 30 207 40" fill="none" stroke="rgba(190,210,200,.08)" stroke-width="2"/>
  <path d="M 90 66 C 128 60 176 61 214 70" fill="none" stroke="rgba(0,0,0,.24)" stroke-width="3"/>
  <path d="M 58 42 C 65 38 76 38 82 43 C 77 55 66 57 58 52 Z" fill="${sheet}"/>
  <ellipse cx="36" cy="54" rx="20" ry="23" fill="${skin}"/>
  <ellipse cx="44" cy="57" rx="10" ry="17" fill="rgba(0,0,0,.06)"/>
  ${face}
  <ellipse cx="27" cy="78" rx="8" ry="5" fill="${skin}"/>
  <ellipse cx="28" cy="80" rx="5" ry="3" fill="rgba(16,12,9,.4)"/>
  <path d="M 42 85 L 56 81" stroke="#3a3f45" stroke-width="2" stroke-linecap="round"/>
</svg>`;
}

export function bodyExamLayer(view = 'body') {
  return corpseImage(view);
}
