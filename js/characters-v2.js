// ============================================================
//  角色：纯 SVG 画的人，不用任何图片
//  有发型、衣着、高矮胖瘦；左侧布光、右侧暗面、落地阴影，
//  在 2D 里靠"明暗 + 近大远小 + 影子"做纵深。
// ============================================================

export const CHARS = {
  A: {
    name: '沈默',
    height: 1.0,
    build: 1.04,
    hair: 'side',
    skin: '#c9a27f',
    skinShade: '#a7805f',
    hairColor: '#211914',
    coatGrad: ['#394650', '#202b33', '#0d1317'],
    trouser: '#1b2329',
    shoe: '#0b0d0f',
    shirt: '#c9c3b4',
    accent: '#8a7b5a',
    style: 'trench',
  },
  B: {
    name: '林雾',
    height: 0.92,
    build: 0.82,
    hair: 'bun',
    skin: '#d8b696',
    skinShade: '#b18e6c',
    hairColor: '#17110d',
    coatGrad: ['#b6c6c6', '#7c9293', '#354648'],
    trouser: '#2a3739',
    shoe: '#121515',
    shirt: '#e7e9e3',
    accent: '#8fb2ad',
    style: 'lab',
  },
  S: {
    name: '老周',
    height: 0.98,
    build: 1.08,
    hair: 'slick',
    skin: '#bf946e',
    skinShade: '#98704f',
    hairColor: '#4a4740',
    coatGrad: ['#5b5143', '#3a332a', '#16130f'],
    trouser: '#24201a',
    shoe: '#0e0c09',
    shirt: '#beb7a7',
    accent: '#7b6a45',
    style: 'parka',
  },
  N1: {
    name: '程岚',
    height: 0.9,
    build: 0.8,
    hair: 'bun',
    skin: '#d6b18f',
    skinShade: '#ad8866',
    hairColor: '#18110d',
    coatGrad: ['#53646a', '#334347', '#141d20'],
    trouser: '#263338',
    shoe: '#111516',
    shirt: '#d9d7cc',
    accent: '#8ea6a2',
    style: 'knit',
  },
  N2: {
    name: '许棠',
    height: 0.87,
    build: 0.82,
    hair: 'ponytail',
    skin: '#d5ae8b',
    skinShade: '#ad8764',
    hairColor: '#1b120d',
    coatGrad: ['#6e765d', '#4b5341', '#20251b'],
    trouser: '#2d3027',
    shoe: '#14130f',
    shirt: '#d5d0bd',
    accent: '#9a8f5d',
    style: 'field',
  },
  N3: {
    name: '陈默',
    height: 1.03,
    build: 1.15,
    hair: 'slick',
    skin: '#c39a76',
    skinShade: '#9d7554',
    hairColor: '#241c15',
    coatGrad: ['#4b5a63', '#2d3a41', '#11191d'],
    trouser: '#1c272d',
    shoe: '#0d1112',
    shirt: '#c3c7c2',
    accent: '#6b7f86',
    style: 'overalls',
  },
  N4: {
    name: '白露',
    height: 0.9,
    build: 0.8,
    hair: 'bun',
    skin: '#d9b795',
    skinShade: '#b28e6b',
    hairColor: '#1b1410',
    coatGrad: ['#c8d0c8', '#8e9c96', '#45514e'],
    trouser: '#35403d',
    shoe: '#171818',
    shirt: '#eeeeea',
    accent: '#9bb5a5',
    style: 'lab',
  },
};

// 身份特征：帽子、眼镜、领带
const ACC = {
  A: { hat: 'flat', hatColor: '#2a343c' },
  B: { glasses: true },
  S: { hat: 'cap', hatColor: '#3f3a30', hatBand: '#8a7b5a' },
  N1: { glasses: true },
  N2: {},
  N3: { hat: 'cap', hatColor: '#334047', hatBand: '#60747a' },
  N4: {},
};
for (const [k, v] of Object.entries(ACC)) if (CHARS[k]) Object.assign(CHARS[k], v);

// 每个人不是同一张脸：眼型、眉形、嘴形、年龄感分开
const FACE_TRAITS = {
  A: { eye: 'narrow', brow: 'flat', mouth: 'flat', lip: '#744039', age: 0, stubble: true },
  B: { eye: 'soft', brow: 'soft', mouth: 'soft', lip: '#8a4a45', age: 0 },
  S: { eye: 'narrow', brow: 'heavy', mouth: 'flat', lip: '#6f3c35', age: 1, stubble: true },
  N1: { eye: 'soft', brow: 'soft', mouth: 'soft', lip: '#8a4d48', age: 0 },
  N2: { eye: 'soft', brow: 'arched', mouth: 'soft', lip: '#96504a', age: 0 },
  N3: { eye: 'narrow', brow: 'heavy', mouth: 'flat', lip: '#66413b', age: 0 },
  N4: { eye: 'soft', brow: 'soft', mouth: 'soft', lip: '#8e4d48', age: 0 },
};
for (const [k, v] of Object.entries(FACE_TRAITS)) if (CHARS[k]) CHARS[k].face = v;

// 人物尺寸基准（viewBox 0 0 100 220）
const CX = 50;
const HEAD_CY = 25;
const HEAD_RX = 12.0;
const HEAD_RY = 12.8;
const SHOULDER_Y = 51;
const WAIST_Y = 110;
const HEM_Y = 136;

function hairMarkup(style, c) {
  const fill = c.hairColor;

  // 一圈头发包住头顶：发际线在额头，两侧垂到太阳穴
  const cap = (outer, lift) => `
    <path d="M ${CX - outer} 27
             C ${CX - outer - 0.6} 14, ${CX - 6.9} ${9.0 - lift}, ${CX} ${9.0 - lift}
             C ${CX + 6.9} ${9.0 - lift}, ${CX + outer + 0.6} 14, ${CX + outer} 27
             C ${CX + 9.8} 19.6, ${CX + 5} 17.2, ${CX} 17.2
             C ${CX - 5} 17.2, ${CX - 9.8} 19.6, ${CX - outer} 27 Z"
          fill="${fill}"/>`;

  if (style === 'bun') {
    return `
      <circle cx="${CX - 1.2}" cy="11" r="7" fill="${fill}"/>
      ${cap(12.6, 0)}
      <circle cx="${CX - 1.2}" cy="11" r="7" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="0.8"/>`;
  }
  if (style === 'ponytail') {
    return `
      ${cap(12.4, 0.2)}
      <path d="M 55 30 C 61 33 63 40 61 47 C 60 51 58 54 57 55 C 59 48 58 38 55 30 Z" fill="${fill}"/>
      <path d="M 34 36 C 39 31 50 30 56 36" fill="none" stroke="#2b2015" stroke-width="1.3" opacity="0.8"/>`;
  }
  if (style === 'slick') {
    return `
      ${cap(12.3, -0.6)}
      <path d="M ${CX - 7.2} 13 C ${CX - 2.6} 10.4, ${CX + 3.2} 10.6, ${CX + 7.4} 13.4"
            stroke="rgba(255,255,255,.15)" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
  }
  // side part
  return `
    ${cap(12.8, 0.6)}
    <path d="M ${CX - 9} 16.4 C ${CX - 3.6} 13.4, ${CX + 3.4} 13.6, ${CX + 8.4} 16.8
             C ${CX + 3.2} 15.4, ${CX - 3.4} 15.2, ${CX - 9} 16.4 Z" fill="rgba(0,0,0,.4)"/>`;
}

function clothingMarkup(c, sh, wh, hip) {
  if (c.style === 'parka') {
    return `
      <path d="M ${CX - 8} 44 Q ${CX} 56 ${CX + 8} 44 L ${CX + 13} 51 Q ${CX} 64 ${CX - 13} 51 Z"
            fill="${c.shirt}" opacity="0.8"/>
      <path d="M ${CX - 4} 48 L ${CX} 196" stroke="rgba(0,0,0,.32)" stroke-width="1.4"/>
      <path d="M ${CX - 11} 62 Q ${CX} 72 ${CX + 11} 62" stroke="rgba(255,255,255,.16)" stroke-width="2" fill="none"/>
      <rect x="${CX - 14}" y="82" width="10" height="12" rx="1.5" fill="${c.coatGrad[2]}" opacity="0.65"/>
      <rect x="${CX + 4}" y="82" width="10" height="12" rx="1.5" fill="${c.coatGrad[2]}" opacity="0.65"/>
      <rect x="${CX - 3.4}" y="64" width="6.8" height="4" rx="1" fill="${c.accent}"/>`;
  }
  if (c.style === 'overalls') {
    return `
      <path d="M ${CX - 5.8} 48 L ${CX} 62 L ${CX + 5.8} 48 L ${CX + 2.4} 45 L ${CX} 49 L ${CX - 2.4} 45 Z"
            fill="${c.shirt}"/>
      <path d="M ${CX - 12} 58 L ${CX - 8} 54 L ${CX - 7} 104 L ${CX + 7} 104 L ${CX + 8} 54 L ${CX + 12} 58
               L ${CX + 12} 118 L ${CX - 12} 118 Z" fill="${c.accent}" opacity="0.82"/>
      <rect x="${CX - 8}" y="82" width="16" height="14" rx="1" fill="rgba(0,0,0,.18)"/>
      <path d="M ${CX - 8} 58 L ${CX - 12} 48 M ${CX + 8} 58 L ${CX + 12} 48"
            stroke="rgba(255,255,255,.22)" stroke-width="1.4"/>`;
  }
  if (c.style === 'knit') {
    return `
      <path d="M ${CX - 6.4} 44 Q ${CX} 54 ${CX + 6.4} 44 L ${CX + 4.8} 50 Q ${CX} 58 ${CX - 4.8} 50 Z"
            fill="${c.shirt}"/>
      <path d="M ${CX - 12} 58 L ${CX + 12} 58 L ${CX + 11} 104 L ${CX - 11} 104 Z"
            fill="${c.coatGrad[0]}" opacity="0.55"/>
      <path d="M ${CX - 10} 72 L ${CX + 10} 72 M ${CX - 10} 78 L ${CX + 10} 78 M ${CX - 10} 84 L ${CX + 10} 84"
            stroke="rgba(0,0,0,.18)" stroke-width="0.8"/>`;
  }
  if (c.style === 'field') {
    return `
      <path d="M ${CX - 6.2} 47 L ${CX} 70 L ${CX + 6.2} 47 L ${CX + 2.4} 45 L ${CX} 49 L ${CX - 2.4} 45 Z"
            fill="${c.shirt}"/>
      <path d="M ${CX - 12.6} 58 L ${CX + 12.6} 58 L ${CX + 13.8} 102 L ${CX - 13.8} 102 Z"
            fill="${c.coatGrad[0]}" opacity="0.55"/>
      <rect x="${CX - 11}" y="68" width="8" height="9" rx="1" fill="${c.accent}" opacity="0.55"/>
      <rect x="${CX + 3}" y="68" width="8" height="9" rx="1" fill="${c.accent}" opacity="0.55"/>
      <path d="M ${CX} 66 L ${CX} 100" stroke="rgba(0,0,0,.28)" stroke-width="1"/>`;
  }
  if (c.style === 'lab') {
    return `
      <path d="M ${CX - 5.6} 47 L ${CX} 74 L ${CX + 5.6} 47 L ${CX + 2.6} 45.4 L ${CX} 50 L ${CX - 2.6} 45.4 Z"
            fill="${c.shirt}"/>
      <path d="M ${CX - 5.6} 47 L ${CX - 12} 53 L ${CX - 4.4} 58 Z" fill="rgba(255,255,255,.10)"/>
      <path d="M ${CX + 5.6} 47 L ${CX + 12} 53 L ${CX + 4.4} 58 Z" fill="rgba(0,0,0,.14)"/>
      <line x1="${CX}" y1="76" x2="${CX}" y2="${HEM_Y - 1}" stroke="rgba(0,0,0,.22)" stroke-width="1"/>
      <circle cx="${CX}" cy="86" r="1.5" fill="${c.accent}"/>
      <circle cx="${CX}" cy="106" r="1.5" fill="${c.accent}"/>
      <circle cx="${CX}" cy="126" r="1.5" fill="${c.accent}"/>
      <path d="M ${CX - sh + 0.4} 52 L ${CX - sh + 0.8} 96" stroke="rgba(255,255,255,.35)" stroke-width="1.2" fill="none"/>`;
  }

  if (c.style === 'suit') {
    return `
      <path d="M ${CX - 6.4} 46 L ${CX} 86 L ${CX + 6.4} 46 L ${CX + 2.6} 44.6 L ${CX} 50 L ${CX - 2.6} 44.6 Z"
            fill="${c.shirt}"/>
      <path d="M ${CX - 6.4} 46 L ${CX - 12.6} 54 L ${CX - 4.6} 60 Z" fill="rgba(255,255,255,.05)"/>
      <path d="M ${CX + 6.4} 46 L ${CX + 12.6} 54 L ${CX + 4.6} 60 Z" fill="rgba(0,0,0,.18)"/>
      <path d="M ${CX - 6.6} 33 L ${CX - 2.6} 41 L ${CX} 38 L ${CX + 2.6} 41 L ${CX + 6.6} 33
               L ${CX + 3} 36 L ${CX} 39.6 L ${CX - 3} 36 Z" fill="${c.accent}"/>
      <line x1="${CX}" y1="66" x2="${CX}" y2="${HEM_Y - 2}" stroke="rgba(0,0,0,.3)" stroke-width="1"/>`;
  }

  // trench
  return `
    <path d="M ${CX - 6.2} 47 L ${CX} 82 L ${CX + 6.2} 47 L ${CX + 2.4} 45 L ${CX} 49 L ${CX - 2.4} 45 Z"
          fill="${c.shirt}"/>
    <path d="M ${CX - 6.6} 47 L ${CX - 13.4} 54 L ${CX - 4.8} 62 Z" fill="${c.coatGrad[0]}"/>
    <path d="M ${CX + 6.6} 47 L ${CX + 13.4} 54 L ${CX + 4.8} 62 Z" fill="${c.coatGrad[2]}"/>
    <rect x="${CX - wh - 1.4}" y="${WAIST_Y - 3.5}" width="${(wh + 1.4) * 2}" height="7.5" rx="1.6" fill="${c.trouser}"/>
    <rect x="${CX - 3.2}" y="${WAIST_Y - 2.6}" width="6.4" height="5.4" rx="1" fill="${c.accent}"/>
    <line x1="${CX}" y1="64" x2="${CX}" y2="${HEM_Y - 2}" stroke="rgba(0,0,0,.26)" stroke-width="1"/>`;
}

function faceMarkup(c) {
  const f = c.face || FACE_TRAITS.A;
  const eyeW = f.eye === 'narrow' ? 1.9 : 2.1;
  const eyeH = f.eye === 'narrow' ? 1.2 : 1.45;
  const mouth = f.mouth === 'soft'
    ? 'M 46.2 34.7 Q 50 36.0 53.8 34.7 Q 50 37.1 46.2 34.7 Z'
    : 'M 46.2 34.9 Q 50 35.6 53.8 34.9 Q 50 36.1 46.2 34.9 Z';
  const browL = f.brow === 'arched'
    ? 'M 43.6 20.3 Q 46.3 18.4 49.2 20.0'
    : f.brow === 'heavy'
      ? 'M 43.4 20.6 Q 46.4 19.4 49.3 20.5'
      : 'M 43.6 20.5 Q 46.4 19.8 49.2 20.6';
  const browR = f.brow === 'arched'
    ? 'M 50.8 20.0 Q 53.7 18.4 56.4 20.3'
    : f.brow === 'heavy'
      ? 'M 50.7 20.5 Q 53.6 19.4 56.6 20.6'
      : 'M 50.8 20.6 Q 53.6 19.8 56.4 20.5';
  return `
      <g class="face-features">
        <ellipse cx="${CX}" cy="35.8" rx="9.4" ry="4.6" fill="rgba(255,241,220,.035)"/>
        <path d="${browL}" stroke="rgba(32,21,15,.72)" stroke-width="1.08" stroke-linecap="round" fill="none"/>
        <path d="${browR}" stroke="rgba(32,21,15,.72)" stroke-width="1.08" stroke-linecap="round" fill="none"/>
        <ellipse cx="45.4" cy="25.4" rx="${eyeW}" ry="${eyeH}" fill="#cdbfa8" opacity=".48"/>
        <ellipse cx="54.6" cy="25.4" rx="${eyeW}" ry="${eyeH}" fill="#eadfcd" opacity=".92"/>
        <ellipse cx="45.55" cy="25.5" rx="1.08" ry="1.22" fill="#3b2619"/>
        <ellipse cx="54.45" cy="25.5" rx="1.55" ry="1.6" fill="#3b2619"/>
        <ellipse cx="45.55" cy="25.5" rx=".5" ry=".6" fill="#0c0806"/>
        <ellipse cx="54.45" cy="25.5" rx=".72" ry=".82" fill="#0c0806"/>
        <circle cx="46.05" cy="25.05" r=".38" fill="rgba(255,255,255,.72)"/>
        <circle cx="54.95" cy="25.05" r=".38" fill="rgba(255,255,255,.72)"/>
        <path d="M 42.7 24.1 Q 45.5 22.9 48.2 24.0" stroke="rgba(63,37,24,.55)" stroke-width=".75" fill="none" stroke-linecap="round"/>
        <path d="M 51.8 24.0 Q 54.5 22.9 57.3 24.1" stroke="rgba(63,37,24,.55)" stroke-width=".75" fill="none" stroke-linecap="round"/>
        <path d="M 50.1 25.7 Q 49.3 28.8 48.7 30.8 Q 49.8 31.5 51.0 30.9" stroke="${c.skinShade}" stroke-width=".8" fill="none" stroke-linecap="round"/>
        <ellipse cx="48.6" cy="31.0" rx=".65" ry=".4" fill="rgba(90,50,35,.35)"/>
        <path d="${mouth}" fill="${f.lip}" opacity=".72"/><path d="M 46.8 35.5 Q 50 36.4 53.2 35.5" stroke="rgba(255,215,195,.32)" stroke-width=".7" fill="none" stroke-linecap="round"/>
        <path d="M 47.6 34.3 Q 50 33.3 52.4 34.3" stroke="rgba(255,220,200,.35)" stroke-width=".55" fill="none" stroke-linecap="round"/>
        <path d="M 40.5 29.6 Q 42.1 33.2 45.3 35.9" stroke="rgba(70,35,25,.28)" stroke-width=".8" fill="none" stroke-linecap="round"/>
        <path d="M 59.5 29.6 Q 57.9 33.2 54.7 35.9" stroke="rgba(70,35,25,.22)" stroke-width=".8" fill="none" stroke-linecap="round"/>
        <ellipse cx="37.9" cy="25.6" rx="1.8" ry="3.4" fill="${c.skinShade}" opacity=".82"/>
        <ellipse cx="62.1" cy="25.6" rx="1.5" ry="3.1" fill="${c.skinShade}" opacity=".68"/>
        ${f.age ? `<path d="M 42.2 28.7 Q 44.6 29.7 46.5 28.9 M 53.5 28.9 Q 55.4 29.7 57.8 28.7" stroke="rgba(75,40,28,.36)" stroke-width=".55" fill="none"/>
        <path d="M 44.2 32.3 Q 45.2 33.2 46.2 32.4 M 53.8 32.4 Q 54.8 33.2 55.8 32.3" stroke="rgba(75,40,28,.3)" stroke-width=".5" fill="none"/>` : ''}
        ${f.stubble ? `<ellipse cx="50" cy="34.6" rx="6.6" ry="4.2" fill="rgba(54,38,28,.075)"/>` : ''}
      </g>`;
}

function svgFor(role) {
  const c = CHARS[role];
  const id = 'ch-' + role;
  const b = c.build;
  const sh = 21.5 * b;
  const wh = 12.4 * b;
  const hip = 16 * b;

  const torso = `
    M ${CX - sh} ${SHOULDER_Y}
    C ${CX - sh - 1.2} 74 ${CX - wh - 0.6} 92 ${CX - wh} ${WAIST_Y}
    C ${CX - wh - 0.6} 118 ${CX - hip - 0.4} 126 ${CX - hip} ${HEM_Y}
    L ${CX + hip} ${HEM_Y}
    C ${CX + hip + 0.4} 126 ${CX + wh + 0.6} 118 ${CX + wh} ${WAIST_Y}
    C ${CX + wh + 0.6} 92 ${CX + sh + 1.2} 74 ${CX + sh} ${SHOULDER_Y}
    C ${CX + sh * 0.5} 45.5 ${CX - sh * 0.5} 45.5 ${CX - sh} ${SHOULDER_Y}
    Z`;

  const armY0 = 55;
  const armL = `M ${CX - sh + 3} ${armY0} L ${CX - sh - 0.5} 85 L ${CX - sh - 2} 106`;
  const armR = `M ${CX + sh - 3} ${armY0} L ${CX + sh + 0.5} 85 L ${CX + sh + 2} 106`;

  return `
<svg class="actor-svg" viewBox="0 0 100 206" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMax meet">
  <defs>
    <linearGradient id="${id}-coat" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${c.coatGrad[0]}"/>
      <stop offset="0.42" stop-color="${c.coatGrad[1]}"/>
      <stop offset="1" stop-color="${c.coatGrad[2]}"/>
    </linearGradient>
    <linearGradient id="${id}-shade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0.34" stop-color="rgba(0,0,0,0)"/>
      <stop offset="1" stop-color="rgba(0,0,0,0.55)"/>
    </linearGradient>
    <linearGradient id="${id}-rim" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="rgba(255,238,205,0.42)"/>
      <stop offset="0.14" stop-color="rgba(255,238,205,0)"/>
    </linearGradient>
    <linearGradient id="${id}-vol" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="rgba(255,255,255,0.10)"/>
      <stop offset="0.55" stop-color="rgba(255,255,255,0)"/>
      <stop offset="1" stop-color="rgba(0,0,0,0.28)"/>
    </linearGradient>
    <linearGradient id="${id}-skin" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${c.skin}"/>
      <stop offset="0.58" stop-color="${c.skin}"/>
      <stop offset="1" stop-color="${c.skinShade}"/>
    </linearGradient>
    <linearGradient id="${id}-leg" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${c.trouser}"/>
      <stop offset="1" stop-color="#050505"/>
    </linearGradient>
  </defs>

  <g id="${id}-fig">
    <g id="${id}-legL">
      <path d="M ${CX - 7.2} 118 L ${CX - 8.2} 158 L ${CX - 7.2} 194" stroke="url(#${id}-leg)"
            stroke-width="10.2" stroke-linecap="round" fill="none"/>
      <ellipse cx="${CX - 8.4}" cy="199" rx="8.2" ry="4.4" fill="${c.shoe}"/>
    </g>
    <g id="${id}-legR">
      <path d="M ${CX + 7.2} 118 L ${CX + 8.2} 158 L ${CX + 7.2} 194" stroke="url(#${id}-leg)"
            stroke-width="10.2" stroke-linecap="round" fill="none"/>
      <ellipse cx="${CX + 8.4}" cy="199" rx="8.2" ry="4.4" fill="${c.shoe}"/>
    </g>

    <path d="${torso}" fill="url(#${id}-coat)"/>
    <path d="${torso}" fill="url(#${id}-shade)"/>
    <path d="${torso}" fill="url(#${id}-rim)"/>
    <path d="${torso}" fill="url(#${id}-vol)"/>
    ${clothingMarkup(c, sh, wh, hip)}
    ${bodyAccessory(c)}
    <path d="${torso}" fill="none" stroke="rgba(255,222,170,.16)" stroke-width="0.9"/>

    <g id="${id}-armL">
      <path d="${armL}" stroke="url(#${id}-coat)" stroke-width="9.2" stroke-linecap="round" fill="none"/>
      <circle cx="${CX - sh - 2}" cy="108" r="4.1" fill="url(#${id}-skin)"/>
    </g>
    <g id="${id}-armR">
      <path d="${armR}" stroke="url(#${id}-coat)" stroke-width="9.2" stroke-linecap="round" fill="none"/>
      <circle cx="${CX + sh + 2}" cy="108" r="4.1" fill="url(#${id}-skin)"/>
    </g>

    <rect x="${CX - 4.4}" y="39" width="8.8" height="10.5" rx="2.6" fill="${c.skinShade}"/>
    <g id="${id}-head">
      <ellipse class="face" cx="${CX}" cy="${HEAD_CY}" rx="${HEAD_RX}" ry="${HEAD_RY}" fill="url(#${id}-skin)"/>
      <ellipse cx="${CX + 7.2}" cy="${HEAD_CY + 2.4}" rx="3.6" ry="9" fill="rgba(0,0,0,.09)"/>
      <circle class="backhead" cx="${CX}" cy="${HEAD_CY}" r="${HEAD_RX + 1.2}" fill="${c.hairColor}"/>
      ${hairMarkup(c.hair, c)}
      ${faceMarkup(c)}
      ${headAccessory(c)}
    </g>
  </g>
</svg>`;
}

// 头部配件：帽子、眼镜
function headAccessory(c) {
  const out = [];
  if (c.glasses) {
    out.push(`
      <g class="acc-glasses">
        <rect x="${CX - 9.8}" y="22.7" width="8.1" height="5.4" rx="1.6"
              fill="rgba(190,220,235,.30)" stroke="#0e1214" stroke-width="1.5"/>
        <rect x="${CX + 1.7}" y="22.7" width="8.1" height="5.4" rx="1.6"
              fill="rgba(190,220,235,.30)" stroke="#0e1214" stroke-width="1.5"/>
        <path d="M ${CX - 1.2} 25 L ${CX + 1.2} 25" stroke="#0e1214" stroke-width="1.6"/>
        <path d="M ${CX - 10.6} 24.4 L ${CX - 12.6} 23.2" stroke="#0e1214" stroke-width="1.2"/>
        <path d="M ${CX + 10.6} 24.4 L ${CX + 12.6} 23.2" stroke="#0e1214" stroke-width="1.2"/>
      </g>`);
  }
  if (c.hat === 'cap') {
    // 保安大檐帽：帽顶 + 更宽的帽檐 + 亮色帽带 + 帽徽
    out.push(`
      <path d="M ${CX - 14} 15.4 L ${CX - 12} 7.2 C ${CX - 5} 3.8, ${CX + 5} 3.8, ${CX + 12} 7.2
               L ${CX + 14} 15.4 Z" fill="${c.hatColor || '#2b333d'}"/>
      <path d="M ${CX - 16.6} 15.2 Q ${CX} 18.8 ${CX + 16.6} 15.2 Q ${CX} 21 ${CX - 16.6} 15.2 Z"
            fill="${c.hatColor || '#222932'}" stroke="rgba(255,255,255,.18)" stroke-width="0.7"/>
      <rect x="${CX - 13}" y="11.4" width="26" height="3.2" fill="${c.hatBand || '#c9a458'}"/>
      <circle cx="${CX}" cy="9.2" r="1.9" fill="${c.hatBand || '#c9a458'}"/>`);
  }
  if (c.hat === 'flat') {
    // 侦探低檐帽：略斜，帽檐明显
    out.push(`
      <path d="M ${CX - 13.4} 15.4 C ${CX - 13.6} 6.6, ${CX + 10.4} 5.4, ${CX + 13.4} 15.4 Z"
            fill="${c.hatColor || '#4a4238'}"/>
      <path d="M ${CX - 17} 15.2 Q ${CX - 2} 17.6 ${CX + 15.6} 14.4 Q ${CX - 1} 19 ${CX - 17} 15.2 Z"
            fill="${c.hatColor || '#3a342c'}" stroke="rgba(255,255,255,.22)" stroke-width="0.8"/>
      <path d="M ${CX - 12.6} 12.6 C ${CX - 6} 10.2, ${CX + 5} 10.2, ${CX + 12} 12.4"
            stroke="rgba(255,255,255,.16)" stroke-width="1.1" fill="none"/>`);
  }
  return out.join('');
}

// 身上配件：领带
function bodyAccessory(c) {
  if (!c.tie) return '';
  const col = c.tieColor || '#8f2b2b';
  return `
    <g class="acc-tie">
    <path d="M ${CX - 3.4} 49 L ${CX + 3.4} 49 L ${CX + 2.4} 58 L ${CX - 2.4} 58 Z" fill="${col}"/>
    <path d="M ${CX - 2.6} 58 L ${CX + 2.6} 58 L ${CX + 1.6} 84 L ${CX} 89 L ${CX - 1.6} 84 Z" fill="${col}"/>
    <path d="M ${CX - 2.2} 58 L ${CX - 0.6} 60 L ${CX - 0.6} 82" stroke="rgba(255,255,255,.22)" stroke-width="0.9" fill="none"/>
    </g>`;
}

export function portraitMarkup(role) {
  const c = CHARS[role] || CHARS.S;
  const skin = c.skin;
  const shade = c.skinShade;
  const coat = c.coatGrad[1];
  const dark = c.coatGrad[2];
  const shirt = c.shirt;
  const hair = c.hairColor;
  const cap = c.hat === 'cap';
  const flatHat = c.hat === 'flat';
  const bun = c.hair === 'bun';
  const glasses = !!c.glasses;
  const tie = c.tie ? `<path d="M120 224 L131 232 L124 262 L120 276 L116 262 L109 232 Z" fill="${c.tieColor || '#8f2b2b'}"/>` : '';
  const outfit =
    c.style === 'parka'
      ? `<path d="M76 228 Q120 252 164 228 L180 246 Q120 278 60 246 Z" fill="${dark}" opacity="0.72"/>
         <path d="M118 238 L118 356" stroke="rgba(0,0,0,.36)" stroke-width="3"/>
         <rect x="92" y="286" width="26" height="24" rx="3" fill="${dark}" opacity="0.5"/>
         <rect x="122" y="286" width="26" height="24" rx="3" fill="${dark}" opacity="0.5"/>`
      : c.style === 'overalls'
        ? `<path d="M86 248 L96 236 L112 240 L112 356 L80 356 Z" fill="${c.accent}" opacity="0.72"/>
           <path d="M154 248 L144 236 L128 240 L128 356 L160 356 Z" fill="${c.accent}" opacity="0.72"/>
           <rect x="104" y="274" width="32" height="26" rx="2" fill="rgba(0,0,0,.18)"/>`
        : c.style === 'knit'
          ? `<path d="M92 224 Q120 242 148 224 L154 238 Q120 258 86 238 Z" fill="${dark}" opacity="0.55"/>
             <path d="M96 270 L144 270 M96 286 L144 286 M96 302 L144 302" stroke="rgba(0,0,0,.18)" stroke-width="2"/>`
          : c.style === 'field'
            ? `<path d="M80 236 L104 226 L120 244 L136 226 L160 236 L168 264 L152 270 L148 356 L92 356 L88 270 L72 264 Z"
                     fill="${dark}" opacity="0.32"/>
               <rect x="88" y="278" width="22" height="20" rx="2" fill="${c.accent}" opacity="0.35"/>
               <rect x="130" y="278" width="22" height="20" rx="2" fill="${c.accent}" opacity="0.35"/>`
            : '';
  const headwear = cap
    ? `<path d="M58 86 Q60 45 120 43 Q180 45 182 86 Z" fill="${dark}"/>
       <path d="M48 84 Q120 96 192 84 L196 96 Q120 108 44 96 Z" fill="${hair}"/>
       <rect x="58" y="80" width="124" height="9" rx="3" fill="${c.accent || '#c9a458'}"/>`
    : flatHat
      ? `<path d="M52 92 Q56 52 120 50 Q184 52 188 92 Z" fill="${hair}"/>
         <path d="M42 90 Q120 104 198 90 L204 101 Q120 116 36 101 Z" fill="${dark}"/>`
      : bun
        ? `<circle cx="120" cy="48" r="20" fill="${hair}"/>
           <path d="M68 102 Q70 52 120 50 Q170 52 172 102 Q146 84 120 84 Q94 84 68 102 Z" fill="${hair}"/>`
        : `<path d="M66 106 Q66 50 120 50 Q174 50 174 106 Q150 82 120 82 Q90 82 66 106 Z" fill="${hair}"/>`;

  const f = c.face || FACE_TRAITS.A;
  return `
<svg class="ask-bust" viewBox="0 0 240 360" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
  <rect x="0" y="0" width="240" height="360" fill="transparent"/>
  <path d="M40 360 L48 258 Q64 224 102 214 L138 214 Q176 224 192 258 L200 360 Z" fill="${coat}"/>
  <path d="M98 218 L120 272 L142 218 L154 224 L138 360 L102 360 L86 224 Z" fill="${shirt}"/>
  ${tie}
  ${outfit}
  <rect x="106" y="156" width="28" height="58" rx="10" fill="${shade}"/>
  <g transform="translate(120 150) scale(1.0 .82) translate(-120 -116)">
  <path d="M 78 96 C 78 72 90 58 120 58 C 150 58 162 72 162 96 C 162 116 156 134 147 150 C 138 166 128 174 120 174 C 112 174 102 166 93 150 C 84 134 78 116 78 96 Z" fill="${skin}" stroke="${shade}" stroke-width="2"/>
  <path d="M 91 126 C 96 116 104 110 112 109" stroke="rgba(70,35,25,.14)" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M 149 126 C 144 116 136 110 128 109" stroke="rgba(70,35,25,.12)" stroke-width="3" fill="none" stroke-linecap="round"/>
  <ellipse cx="151" cy="124" rx="15" ry="42" fill="rgba(0,0,0,.07)"/>
  ${headwear}
  <ellipse cx="70" cy="124" rx="6" ry="12" fill="${shade}" opacity=".9"/>
  <ellipse cx="170" cy="124" rx="6" ry="12" fill="${shade}" opacity=".9"/>
  <path d="M 78 99 Q 90 93 104 97" stroke="rgba(40,25,18,.66)" stroke-width="2.6" stroke-linecap="round" fill="none"/>
  <path d="M 136 97 Q 150 93 162 99" stroke="rgba(40,25,18,.66)" stroke-width="2.6" stroke-linecap="round" fill="none"/>
  <ellipse cx="101" cy="122" rx="7.6" ry="3.2" fill="#d8c9b0" opacity=".52"/>
  <ellipse cx="139" cy="122" rx="7.6" ry="3.2" fill="#d8c9b0" opacity=".52"/>
  <ellipse cx="102" cy="122.5" rx="2.8" ry="3.1" fill="#3b2619"/>
  <ellipse cx="138" cy="122.5" rx="2.8" ry="3.1" fill="#3b2619"/>
  <ellipse cx="102" cy="122.5" rx="1.2" ry="1.4" fill="#0c0806"/>
  <ellipse cx="138" cy="122.5" rx="1.2" ry="1.4" fill="#0c0806"/>
  <circle cx="103.4" cy="121" r="1.2" fill="rgba(255,255,255,.75)"/>
  <circle cx="139.4" cy="121" r="1.2" fill="rgba(255,255,255,.75)"/>
  <path d="M 88 117 Q 101 113 114 117" stroke="rgba(63,37,24,.55)" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M 89 124 Q 101 120 113 124" stroke="rgba(63,37,24,.4)" stroke-width="1.2" fill="none" stroke-linecap="round"/>
  <path d="M 126 117 Q 139 113 152 117" stroke="rgba(63,37,24,.55)" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M 127 124 Q 139 120 151 124" stroke="rgba(63,37,24,.4)" stroke-width="1.2" fill="none" stroke-linecap="round"/>
  <path d="M 120 116 Q 115 128 113 139 Q 119 145 125 139" stroke="${shade}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <ellipse cx="112" cy="140" rx="2.8" ry="1.6" fill="rgba(90,50,35,.3)"/>
  <path d="M 108 153 Q 120 150.5 132 153" stroke="${f.lip}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M 110 156 Q 120 158 130 156" stroke="rgba(90,45,38,.55)" stroke-width="1.2" fill="none" stroke-linecap="round"/>
  <path d="M 112 151 Q 120 149 128 151" stroke="rgba(255,220,200,.3)" stroke-width="1" fill="none" stroke-linecap="round"/>
  ${f.age ? `<path d="M 78 128 Q 88 133 98 129 M 142 129 Q 152 133 162 128" stroke="rgba(75,40,28,.35)" stroke-width="2" fill="none"/>
  <path d="M 92 143 Q 98 147 104 143 M 136 143 Q 142 147 148 143" stroke="rgba(75,40,28,.3)" stroke-width="1.6" fill="none"/>` : ''}
  ${f.stubble ? `<ellipse cx="120" cy="151" rx="20" ry="12" fill="rgba(54,38,28,.06)"/>` : ''}
  ${f.age ? `<path d="M 76 129 Q 86 134 96 130 M 144 130 Q 154 134 164 129" stroke="rgba(70,40,28,.32)" stroke-width="2" fill="none"/>
  <path d="M 90 143 Q 97 147 104 143 M 136 143 Q 143 147 150 143" stroke="rgba(70,40,28,.28)" stroke-width="1.5" fill="none"/>
  <path d="M 84 111 Q 90 114 96 111 M 144 111 Q 150 114 156 111" stroke="rgba(70,40,28,.22)" stroke-width="1.2" fill="none"/>` : ''}
  ${glasses ? `<circle cx="101" cy="122" r="16" fill="none" stroke="${dark}" stroke-width="3"/><circle cx="139" cy="122" r="16" fill="none" stroke="${dark}" stroke-width="3"/><path d="M116 122 L124 122" stroke="${dark}" stroke-width="3"/>` : ''}
  </g>
</svg>`;
}

export function characterMarkup(role) {
  const c = CHARS[role];
  return `
    <div class="actor-shadow"></div>
    <div class="actor-flip">${svgFor(role)}</div>
    <span class="actor-name"${c.name ? '' : ' hidden'} style="--name-tint:${c.accent}">${c.name}</span>`;
}

export function refsFor(role) {
  const id = 'ch-' + role;
  const q = (n) => document.getElementById(`${id}-${n}`);
  return {
    fig: q('fig'),
    legL: q('legL'),
    legR: q('legR'),
    armL: q('armL'),
    armR: q('armR'),
    head: q('head'),
  };
}

// 关节坐标，和上面画的时候用的是同一套数
export function geometry(role) {
  const sh = 20 * CHARS[role].build;
  return {
    sh,
    legL: { x: CX - 7.2, y: 116 },
    legR: { x: CX + 7.2, y: 116 },
    armL: { x: CX - sh + 3, y: 55 },
    armR: { x: CX + sh - 3, y: 55 },
    hip: { x: CX, y: 124 },
  };
}
