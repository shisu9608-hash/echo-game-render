// ============================================================
//  角色：纯 SVG 画的人，不用任何图片
//  有发型、衣着、高矮胖瘦；左侧布光、右侧暗面、落地阴影，
//  在 2D 里靠"明暗 + 近大远小 + 影子"做纵深。
// ============================================================

export const CHARS = {
  A: {
    name: '福尔摩棍',
    height: 1.0,
    build: 1.12,
    hair: 'side',
    skin: '#c39a76',
    skinShade: '#9d7554',
    hairColor: '#1a1209',
    coatGrad: ['#7a5c38', '#3a2c1c', '#191209'],
    trouser: '#241a10',
    shoe: '#0e0b08',
    shirt: '#c9bda2',
    accent: '#8a6a26',
    style: 'trench',
  },
  B: {
    name: '华授',
    height: 0.91,
    build: 0.86,
    hair: 'bun',
    skin: '#d2ab88',
    skinShade: '#ab8563',
    hairColor: '#120d0a',
    coatGrad: ['#aab6bd', '#6d7c85', '#2f3a40'],
    trouser: '#2a343a',
    shoe: '#141212',
    shirt: '#e9e5dc',
    accent: '#9fc6d8',
    style: 'lab',
  },
  S: {
    name: '保安',
    height: 0.97,
    build: 1.0,
    hair: 'slick',
    skin: '#c49b78',
    skinShade: '#a1795a',
    hairColor: '#2a2520',
    coatGrad: ['#4a4d54', '#282a2f', '#0f1012'],
    trouser: '#17181a',
    shoe: '#0d0d0d',
    shirt: '#e2ded4',
    accent: '#7a6440',
    style: 'suit',
  },
  N1: {
    name: '郭平',
    height: 1.04,
    build: 1.16,
    hair: 'slick',
    skin: '#c9a37f',
    skinShade: '#a37f5c',
    hairColor: '#4a4038',
    coatGrad: ['#4b5360', '#2b323c', '#12161b'],
    trouser: '#181d23',
    shoe: '#0c0b0a',
    shirt: '#dfe3e6',
    accent: '#8f2f2f',
    style: 'suit',
  },
  N2: {
    name: '林知夏',
    height: 0.88,
    build: 0.8,
    hair: 'ponytail',
    skin: '#d8b492',
    skinShade: '#b28e6a',
    hairColor: '#14100c',
    coatGrad: ['#7d8b93', '#4f5d66', '#232b31'],
    trouser: '#2b333c',
    shoe: '#151212',
    shirt: '#e6e9ea',
    accent: '#9fc6d8',
    style: 'lab',
  },
  N3: {
    name: '田甜',
    height: 0.9,
    build: 0.92,
    hair: 'bun',
    skin: '#d6b28e',
    skinShade: '#b08c68',
    hairColor: '#1b1410',
    coatGrad: ['#9a8f7d', '#6b6255', '#332e26'],
    trouser: '#2a2b2e',
    shoe: '#141414',
    shirt: '#e8e2d6',
    accent: '#b08d5c',
    style: 'suit',
  },
  N4: {
    name: '陈屿',
    height: 0.99,
    build: 0.9,
    hair: 'slick',
    skin: '#c9a37f',
    skinShade: '#a37f5c',
    hairColor: '#16120e',
    coatGrad: ['#3d4652', '#232a33', '#0e1116'],
    trouser: '#14181d',
    shoe: '#0b0a09',
    shirt: '#cfd6d8',
    accent: '#4a6b7a',
    style: 'lab',
  },
};

// 身份特征：帽子、眼镜、领带
const ACC = {
  A: { hat: 'flat', hatColor: '#4a4238' }, // 侦探：灰棕低檐帽
  B: { glasses: true }, // 法医：眼镜
  S: { hat: 'cap', hatColor: '#2b333d', hatBand: '#c9a458' }, // 保安：大檐帽 + 金帽带
  N1: { tie: true, tieColor: '#8f2b2b' }, // CEO：领带
  N2: { glasses: false },
  N3: { tie: true, tieColor: '#5f6b73' }, // 行政：窄领带
  N4: { glasses: true }, // 技术负责人：眼镜
};
for (const [k, v] of Object.entries(ACC)) if (CHARS[k]) Object.assign(CHARS[k], v);

// 人物尺寸基准（viewBox 0 0 100 220）
const CX = 50;
const HEAD_CY = 25;
const HEAD_RX = 11.9;
const HEAD_RY = 14;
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

function svgFor(role) {
  const c = CHARS[role];
  const id = 'ch-' + role;
  const b = c.build;
  const sh = 20 * b;
  const wh = 11.6 * b;
  const hip = 15 * b;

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

    <rect x="${CX - 4.2}" y="35" width="8.4" height="16" rx="2.6" fill="${c.skinShade}"/>
    <g id="${id}-head">
      <ellipse class="face" cx="${CX}" cy="${HEAD_CY}" rx="${HEAD_RX}" ry="${HEAD_RY}" fill="url(#${id}-skin)"/>
      <ellipse cx="${CX + 7.2}" cy="${HEAD_CY + 2.4}" rx="3.6" ry="9" fill="rgba(0,0,0,.09)"/>
      <circle class="backhead" cx="${CX}" cy="${HEAD_CY}" r="${HEAD_RX + 1.2}" fill="${c.hairColor}"/>
      ${hairMarkup(c.hair, c)}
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
        <rect x="${CX - 10.6}" y="22.2" width="9.4" height="6.4" rx="1.8"
              fill="rgba(190,220,235,.30)" stroke="#0e1214" stroke-width="1.5"/>
        <rect x="${CX + 1.2}" y="22.2" width="9.4" height="6.4" rx="1.8"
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

  return `
<svg class="ask-bust" viewBox="0 0 240 360" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
  <rect x="0" y="0" width="240" height="360" fill="transparent"/>
  <path d="M40 360 L48 258 Q64 224 102 214 L138 214 Q176 224 192 258 L200 360 Z" fill="${coat}"/>
  <path d="M98 218 L120 272 L142 218 L154 224 L138 360 L102 360 L86 224 Z" fill="${shirt}"/>
  ${tie}
  <rect x="108" y="160" width="24" height="34" rx="8" fill="${shade}"/>
  <ellipse cx="120" cy="120" rx="54" ry="62" fill="${skin}" stroke="${shade}" stroke-width="2"/>
  ${headwear}
  <ellipse cx="101" cy="122" rx="5" ry="7" fill="#241b16"/>
  <ellipse cx="139" cy="122" rx="5" ry="7" fill="#241b16"/>
  <path d="M112 148 Q120 154 128 148" stroke="${shade}" stroke-width="3" fill="none" stroke-linecap="round"/>
  ${glasses ? `<circle cx="101" cy="122" r="15" fill="none" stroke="${dark}" stroke-width="3"/><circle cx="139" cy="122" r="15" fill="none" stroke="${dark}" stroke-width="3"/><path d="M116 122 L124 122" stroke="${dark}" stroke-width="3"/>` : ''}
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
