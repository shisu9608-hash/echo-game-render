// ============================================================
//  静默频率 · 新壳垂直切片
//  只替换内容与场景，不改底层状态机、联机、取证和章节逻辑。
// ============================================================
import * as B from './content.js';
import { bodyLayer } from './body-v2.js';

const NEW_EVID = {
  ev_nape_wound: {
    kind: 'negative',
    label: '后脑创口（无生活反应）',
    desc: '后脑的创口边缘没有出血，也没有生活反应。这一下是在死亡之后造成的。',
  },
  ev_cherry: {
    kind: 'trace',
    label: '樱桃红尸斑',
    desc: '尸斑呈樱桃红色，指压不褪。普通冻死不会是这个颜色。',
  },
  ev_hand_oil: {
    kind: 'trace',
    label: '指缝里的煤油',
    desc: '右手指缝里有煤油和烟灰，指甲边缘没有挣扎造成的伤。',
  },
  ev_heater: {
    kind: 'object',
    label: '煤油炉进气口',
    desc: '煤油炉的进气口被一圈旧胶布封住了大半，炉子还在低低地烧。',
  },
  ev_soot: {
    kind: 'trace',
    label: '炉口的烟灰',
    desc: '炉口周围的烟灰被擦过，胶布边缘却留着新鲜的手指印。',
  },
  ev_level: {
    kind: 'object',
    label: '柴油机气门扳手',
    desc: '一把拆柴油机气门用的长柄扳手，柄头有旧磕痕，扳口里嵌着黑油。它不该出现在控制台上。',
  },
  ev_tape: {
    kind: 'keyword',
    label: '最后一盘磁带',
    desc: '录音机里最后一段磁带，记录的是凌晨两点十七分的风声和一声很轻的碰撞。',
  },
  ev_radio_log: {
    kind: 'trace',
    label: '电台日志',
    desc: '日志停在凌晨两点十五分，最后一行写着：信号中断，重复，信号中断。',
  },
  ev_schedule: {
    kind: 'keyword',
    label: '值班表',
    desc: '昨夜值班表：老周守前半夜，许棠守后半夜。交接时间写着 02:00。',
  },
  ev_cold_tea: {
    kind: 'object',
    label: '半杯冷茶',
    desc: '控制台边的搪瓷缸，茶还剩三分之一，已经凉透。杯沿只有一个人的唇印。',
  },
  ev_fuel: {
    kind: 'object',
    label: '柴油领用单',
    desc: '领用单上，老周这个月多领了两桶柴油，签字栏空着。',
  },
  ev_xu_log: {
    kind: 'conflict',
    label: '被改过的通讯日志',
    desc: '许棠把 02:15 到 02:40 的几行记录重新抄过，原页被撕掉了。',
  },
  ev_med_missing: {
    kind: 'object',
    label: '缺了一支的镇静剂',
    desc: '医务室的药品登记上少了一支镇静剂，白露说记不清领给谁了。',
  },
  ev_boot_print: {
    kind: 'trace',
    label: '雪地靴印',
    desc: '天线基座的进气口前有两道靴印，鞋底纹路和老周那双旧靴子一致。',
  },
  ev_light_out: {
    kind: 'keyword',
    label: '02:35 控制室灯灭',
    desc: '许棠在通讯室看见控制室的灯在 02:35 灭掉，之后没有再亮。',
  },
  ev_co_blood: {
    kind: 'trace',
    label: '碳氧血红蛋白 42%',
    desc: '血样里碳氧血红蛋白达到 42%。这不是冻死，也不是心脏病。',
  },
  ev_heart_big: {
    kind: 'object',
    label: '肥大的心脏',
    desc: '心脏比正常人重，但心肌没有急性梗死。它可能是诱因，不是死因。',
  },
  ev_cold_log: {
    kind: 'trace',
    label: '冷藏间温度记录',
    desc: '遗体 09:40 入柜，之前一直在 26℃ 的控制室里。',
  },
  ev_level_print: {
    kind: 'trace',
    label: '工具箱把手上的指纹',
    desc: '老周工具柜的提手内侧有一枚完整指纹，纹线属于老周。工具柜里空着一格长柄工具位。',
  },
  ev_watch_box: {
    kind: 'object',
    label: '空表盒',
    desc: '台长室抽屉里有一只空表盒，顾长明常戴的旧手表不见了。',
  },
  ev_intake_fiber: {
    kind: 'trace',
    label: '进气口的纤维',
    desc: '天线基座进气口的铁丝网上挂着一小段深蓝色毛线，和程岚的围巾一致。',
  },
  ev_credit_page: {
    kind: 'keyword',
    label: '被换掉的署名页',
    desc: '论文署名页被重印过：程岚的名字被划到致谢里，第一作者只剩顾长明。',
  },
  ev_watch: {
    kind: 'object',
    label: '顾长明的手表',
    desc: '老周腕上那块旧表，表背刻着顾长明的名字缩写。',
  },
  ev_scarf: {
    kind: 'object',
    label: '空着的衣钩',
    desc: '程岚宿舍门后的衣钩空着，钩上还挂着一小段深蓝色毛线。',
  },
};

const NEW_TOOLS = {
  lockpick: { ...B.TOOLS.lockpick, label: '撬锁片', desc: '对付抽屉、柜门这类旧锁。' },
  recorder: { ...B.TOOLS.recorder, label: '磁带录音机', desc: '把现场的声音和电台通话录下来。' },
  glass: { ...B.TOOLS.glass, label: '放大镜', desc: '看纸面压痕、焊点和细小的擦痕。' },
  reagent: { ...B.TOOLS.reagent, label: '显影剂', desc: '在硬质表面提取指纹和油迹。' },
  uv: { ...B.TOOLS.uv, label: '紫外灯', desc: '照出被擦掉的痕迹和残留的烟灰。' },
  scalpel: { ...B.TOOLS.scalpel, label: '解剖刀', desc: '法医的解剖工具。' },
};

const PROLOGUE = {
  id: 'prologue',
  title: '序章 · 静默站',
  conclusion: '一氧化碳中毒。后脑的创口没有生活反应，是死亡之后才补上的。',
  rooms: ['office'],
  start: 'office',
  goal: '先把顾长明的死因钉死，再决定现场要不要封。',
  core: { A: ['ev_heater'], B: ['ev_nape_wound'] },
};

const CH1 = {
  id: 'ch1',
  title: '第一章 · 雪线',
  conclusion: '死亡时间落在 02:15–02:40。信号中断之后，他还在控制室里待了二十多分钟。',
  rooms: ['lobby'],
  start: 'lobby',
  goal: '把死亡时间卡进一个能解释所有记录的时间窗。',
  core: { A: ['ev_schedule'], B: ['ev_light_out'] },
};

const CH2 = {
  id: 'ch2',
  title: '第二章 · 尸温',
  conclusion: '后脑的创口没有生活反应。真正的死因是吸入一氧化碳，头部伤是死后补上的。',
  rooms: ['clinic'],
  start: 'clinic',
  goal: '分清哪一处伤是死因，哪一处只是死后留下的。',
  core: { A: ['ev_co_blood'], B: ['ev_heart_big'] },
};

const CH3 = {
  id: 'ch3',
  title: '第三章 · 进气口',
  conclusion: '老周在顾长明死后进过控制室。他补了后脑那一击，也拿走了手表。',
  rooms: ['office2'],
  start: 'office2',
  goal: '确认顾长明死后，谁又进过控制室。',
  core: { A: ['ev_boot_print'], B: ['ev_level_print'] },
};

const CH4 = {
  id: 'ch4',
  title: '第四章 · 信号',
  conclusion: '程岚有动机，也有机会。她提前封住了进气口，让一氧化碳在控制室里积起来。',
  rooms: ['archive'],
  start: 'archive',
  goal: '把“谁有动机”和“谁真的动了手”分开。',
  core: { A: ['ev_credit_page'], B: ['ev_intake_fiber'] },
};

const CH5 = {
  id: 'ch5',
  title: '第五章 · 报告',
  conclusion: '程岚造成死亡，老周伪造现场。报告不能只写一个人。',
  rooms: ['office'],
  start: 'office',
  finale: true,
  goal: '写一份只提交一次的结案报告。',
};

const OFFICE = {
  name: '北岭站 · 主控室',
  scene: 'office',
  spots: { A: { x: 58, y: 91 }, B: { x: 70, y: 92 }, npc: { x: 88, y: 89 } },
  npcs: [{ slot: 'S', id: 'laozhao', name: '老周', spot: { x: 88, y: 89 } }],
  props: () => `
    <div class="obj o-window"></div>
    <div class="obj o-door hot" data-h="door"><span class="tag">门</span></div>
    <div class="obj o-chair"><div class="ch-back"></div><div class="ch-seat"></div></div>
    <div class="obj o-desk"><div class="d-top"></div><div class="d-apron"></div><div class="d-leg l"></div><div class="d-leg r"></div><div class="d-kb"></div></div>
    <div class="obj o-body hot" data-h="body">${bodyLayer('body', false)}<span class="tag">顾长明</span></div>
    <div class="obj o-monitor hot" data-h="console"><div class="m-screen"></div><div class="m-stand"></div><span class="tag">无线电控制台</span></div>
    <div class="obj o-paper hot" data-h="level"><div class="p-block"></div><span class="tag">气门扳手</span></div>
    <div class="obj o-bin hot" data-h="heater"><div class="b-body"></div><span class="tag">煤油炉</span></div>
    <div class="obj o-lockbox hot" data-h="lockbox"><div class="olb-body"></div><span class="tag">控制台侧柜</span></div>
    <div class="obj o-cam hot" data-h="mic"><div class="c-body"><div class="c-lens"></div><div class="c-led"></div></div><span class="tag">广播喇叭</span></div>
  `,
  hotspots: {
    body: {
      label: '顾长明的尸体',
      spot: { x: 30, y: 90 },
      exam: 'body',
      look: (w, p) => ({
        title: '顾长明的尸体',
        text:
          p.role === 'B'
            ? '侧卧，后脑有创口，口唇发红，身上有煤油味。'
            : '侧卧，后脑有一处干涸的创口，没有血，右手垂在控制台边，炉子还亮着。',
        tip: p.role === 'B' ? '可分区验尸。' : '需法医验尸。',
      }),
    },
    level: {
      label: '气门扳手',
      spot: { x: 64, y: 90 },
      look: () => ({
        title: '气门扳手',
        text: '一把长柄气门扳手，横在控制台边。柄头有旧磕痕，扳口里嵌着黑油，手柄上有一圈刚被擦过的亮痕。',
      }),
      take: {
        id: 'ev_level',
        role: 'A',
        msg: '气门扳手已封存：柄头有磕痕，扳口有黑油。',
        alt: { id: 'ev_level', role: 'B', msg: '气门扳手已封存。' },
        vanish: true,
      },
    },
    console: {
      label: '无线电控制台',
      spot: { x: 50, y: 90 },
      look: () => ({
        title: '无线电控制台',
        text: '面板上的频率停在 1420 兆赫，记录灯还亮着，磁带已经转到尽头。',
      }),
      use: {
        tool: 'glass',
        ev: 'ev_radio_log',
        text: '放大镜照出日志边缘的压痕：最后一行不是夜里写的，是后来补上去的。',
      },
    },
    heater: {
      label: '煤油炉',
      spot: { x: 77, y: 91 },
      look: () => ({
        title: '煤油炉',
        text: '炉子还在低烧。进气口被一圈旧胶布封住了大半，胶布边缘被摸得很亮。',
      }),
      take: {
        id: 'ev_heater',
        role: 'A',
        msg: '煤油炉已拍照：进气口被胶布封住。',
        alt: { id: 'ev_heater', role: 'B', msg: '煤油炉已拍照。' },
      },
      use: {
        tool: 'reagent',
        ev: 'ev_soot',
        text: '显影剂喷在炉口：烟灰被擦过，胶布边缘留下几枚新鲜手指印。',
      },
    },
    mic: {
      label: '广播喇叭',
      spot: { x: 84, y: 90 },
      look: () => ({
        title: '广播喇叭',
        text: '墙上的旧喇叭，线还接着控制台。磁带里的声音就是从这里放出去的。',
      }),
      take: {
        id: 'ev_tape',
        role: 'A',
        msg: '磁带已取出：最后一段停在凌晨两点十七分。',
        alt: { id: 'ev_tape', role: 'B', msg: '磁带已取出。' },
        vanish: true,
      },
      use: {
        tool: 'recorder',
        ev: 'ev_tape',
        text: '录音机接上喇叭线路，回放最后一段：风声、一次很轻的碰撞，然后是很长的空白。',
      },
    },
    lockbox: {
      label: '控制台侧柜',
      spot: { x: 46, y: 90 },
      look: () => ({ title: '控制台侧柜', text: '侧柜上着锁，锁孔边缘有一圈新擦痕。' }),
      use: { tool: 'lockpick', ev: 'ev_office_panel', text: '撬锁片打开侧柜，里面是一页维护记录和一把没有归还的备用钥匙。' },
    },
    door: {
      label: '门',
      spot: { x: 12, y: 90 },
      unlockWith: 'ev_level',
      unlockHint: '门闩锈死了。需要一把能插进缝隙的长柄工具。',
      goto: 'platform',
      look: () => ({
        title: '门',
        text: '门从里面反锁着。门缝里塞着布条，风还是从缝里钻进来。门闩旁边有一道被撬过的旧痕。',
      }),
    },
  },
};

const LOBBY = {
  name: '北岭站 · 大厅',
  scene: 'lobby',
  spots: { A: { x: 38, y: 91 }, B: { x: 52, y: 93 }, npc: { x: 84, y: 89 } },
  npcs: [{ slot: 'S', id: 'laozhao', name: '老周', spot: { x: 84, y: 89 } }],
  props: () => `
    <div class="obj lb-board hot" data-h="board"><div class="lbb-face"></div><span class="tag">值班表</span></div>
    <div class="obj lb-stove hot" data-h="stove"><div class="lbs-body"></div><span class="tag">柴油炉</span></div>
    <div class="obj lb-window"></div>
    <div class="obj lb-clock hot" data-h="clock"><div class="lbc-face"></div><span class="tag">挂钟</span></div>
    <div class="obj lb-table hot" data-h="table"><div class="lbt-top"></div><span class="tag">长桌</span></div>
    <div class="obj lb-speaker hot" data-h="speaker"><div class="lbsp-body"></div><span class="tag">广播喇叭</span></div>
    <div class="obj lb-door1 hot" data-h="radio" style="--door-left:3%"><span class="tag">通讯室</span></div>
    <div class="obj lb-door2 hot" data-h="mess" style="--door-left:90%"><span class="tag">食堂</span></div>
  `,
  hotspots: {
    board: {
      label: '值班表',
      spot: { x: 24, y: 90 },
      look: () => ({ title: '值班表', text: '纸边卷起，前半夜老周，后半夜许棠，交接写着 02:00。' }),
      take: { id: 'ev_schedule', role: 'A', msg: '值班表已拍下：02:00 交接。' },
    },
    stove: {
      label: '柴油炉',
      spot: { x: 72, y: 91 },
      look: () => ({ title: '柴油炉', text: '炉膛还温着，油壶只剩一个底。' }),
      take: { id: 'ev_fuel', role: 'A', msg: '柴油领用单已拍下：这个月多领了两桶。' },
    },
    clock: {
      label: '挂钟',
      spot: { x: 62, y: 90 },
      look: () => ({ title: '挂钟', text: '挂钟停在 02:12，钟摆歪向一边。' }),
    },
    table: {
      label: '长桌',
      spot: { x: 46, y: 91 },
      look: () => ({ title: '长桌', text: '桌上有一只搪瓷缸，茶凉了，杯沿只留着一个唇印。' }),
      take: { id: 'ev_cold_tea', role: 'B', msg: '冷茶已取样：只剩一个人的唇印。' },
      use: { tool: 'lockpick', ev: 'ev_lobby_drawer', text: '撬锁片拨开长桌侧面的旧抽屉，翻出一本失物登记。' },
    },
    speaker: {
      label: '广播喇叭',
      spot: { x: 70, y: 86 },
      look: () => ({ title: '广播喇叭', text: '大厅的喇叭，线接着通讯室。昨晚两点多还响过一次。' }),
    },
    radio: {
      label: '去通讯室',
      spot: { x: 12, y: 90 },
      goto: 'radio',
      look: () => ({ title: '通讯室', text: '门虚掩着，里面有一股热机器的味道。' }),
    },
    mess: {
      label: '去食堂',
      spot: { x: 90, y: 90 },
      goto: 'mess',
      look: () => ({ title: '食堂', text: '食堂的灯还亮着，锅里有半锅冷粥。' }),
    },
  },
};

const RADIO = {
  name: '北岭站 · 通讯室',
  scene: 'radio',
  spots: { A: { x: 34, y: 91 }, B: { x: 48, y: 93 }, npc: { x: 76, y: 90 } },
  npcs: [{ slot: 'N2', id: 'xutang', name: '许棠', spot: { x: 76, y: 90 } }],
  props: () => `
    <div class="obj rd-rack hot" data-h="tape"><div class="rdr-body"></div><span class="tag">磁带架</span></div>
    <div class="obj rd-console hot" data-h="console"><div class="rdc-body"></div><div class="rdc-dial"></div><span class="tag">发射机</span></div>
    <div class="obj rd-desk"><div class="rdd-top"></div><div class="rdd-leg"></div></div>
    <div class="obj rd-log hot" data-h="log"><div class="rdl-body"></div><span class="tag">通讯日志</span></div>
    <div class="obj rd-window"></div>
    <div class="obj rd-chair"></div>
    <div class="obj rd-door hot" data-h="back"><span class="tag">回大厅</span></div>
  `,
  hotspots: {
    tape: {
      label: '磁带架',
      spot: { x: 22, y: 90 },
      look: () => ({ title: '磁带架', text: '一排编号磁带，02:17 那盘被单独抽出来放在最上层。' }),
      take: { id: 'ev_tape', role: 'A', msg: '02:17 的磁带已封存。' },
      vanish: true,
    },
    console: {
      label: '发射机',
      spot: { x: 44, y: 90 },
      look: () => ({ title: '发射机', text: '频率停在 1420 兆赫，表盘上有一道新划痕。' }),
      use: {
        tool: 'glass',
        ev: 'ev_radio_log',
        text: '放大镜照出日志压痕：02:15 之后还有一行被擦掉的频率记录。',
      },
    },
    log: {
      label: '通讯日志',
      spot: { x: 60, y: 91 },
      look: () => ({ title: '通讯日志', text: '最后一行写着信号中断，纸面有重新抄写的压痕。' }),
      take: { id: 'ev_xu_log', role: 'A', msg: '日志涂改页已拍下。' },
    },
    back: {
      label: '回大厅',
      spot: { x: 90, y: 90 },
      goto: 'lobby',
      look: () => ({ title: '门', text: '回大厅。' }),
    },
  },
};

const MESS = {
  name: '北岭站 · 食堂',
  scene: 'mess',
  spots: { A: { x: 36, y: 91 }, B: { x: 50, y: 93 }, npc: { x: 76, y: 90 } },
  npcs: [{ slot: 'N4', id: 'bailu', name: '白露', spot: { x: 88, y: 90 } }],
  props: () => `
    <div class="obj ms-table"><div class="mst-top"></div><div class="mst-leg"></div></div>
    <div class="obj ms-kettle hot" data-h="kettle"><div class="msk-body"></div><span class="tag">水壶</span></div>
    <div class="obj ms-shelf hot" data-h="shelf"><div class="mss-body"></div><span class="tag">储物架</span></div>
    <div class="obj ms-stove hot" data-h="stove"><div class="msv-body"></div><span class="tag">灶台</span></div>
    <div class="obj ms-window"></div>
    <div class="obj ms-door hot" data-h="back"><span class="tag">回大厅</span></div>
  `,
  hotspots: {
    kettle: {
      label: '水壶',
      spot: { x: 56, y: 90 },
      look: () => ({ title: '水壶', text: '壶底还有一点温水，旁边放着一只没洗的杯子。' }),
    },
    shelf: {
      label: '储物架',
      spot: { x: 22, y: 90 },
      look: () => ({ title: '储物架', text: '罐头、盐、两瓶白酒。最上层空着一格。' }),
      use: { tool: 'lockpick', ev: 'ev_mess_order', text: '储物架底层的小柜被撬开，里面压着一张食堂采购单。' },
    },
    stove: {
      label: '灶台',
      spot: { x: 78, y: 90 },
      look: () => ({ title: '灶台', text: '锅里半锅冷粥。灶眼是凉的，昨晚没有开火。' }),
    },
    back: {
      label: '回大厅',
      spot: { x: 90, y: 90 },
      goto: 'lobby',
      look: () => ({ title: '门', text: '回大厅。' }),
    },
  },
};

const CLINIC = {
  name: '北岭站 · 医务室',
  scene: 'clinic',
  spots: { A: { x: 34, y: 91 }, B: { x: 48, y: 93 }, npc: { x: 85, y: 90 } },
  npcs: [{ slot: 'N4', id: 'bailu', name: '白露', spot: { x: 85, y: 90 } }, { slot: 'N2', id: 'xutang', name: '许棠', spot: { x: 66, y: 90 } }],
  props: () => `
    <div class="obj cl-cab hot" data-h="cabinet"><div class="clc-body"></div><span class="tag">药柜</span></div>
    <div class="obj cl-bed"><div class="clb-top"></div><div class="clb-leg"></div></div>
    <div class="obj cl-desk hot" data-h="record"><div class="cld-top"></div><span class="tag">病历夹</span></div>
    <div class="obj cl-window"></div>
    <div class="obj cl-door1 hot" data-h="cold" style="--door-left:2%"><span class="tag">冷藏间</span></div>
    <div class="obj cl-door2 hot" data-h="lab" style="--door-left:90%"><span class="tag">化验台</span></div>
  `,
  hotspots: {
    cabinet: {
      label: '药柜',
      spot: { x: 22, y: 90 },
      look: () => ({ title: '药柜', text: '药瓶按字母排好，只有一格空着，登记本上少了一支镇静剂。' }),
      take: { id: 'ev_med_missing', role: 'A', msg: '药品登记已拍下：少了一支镇静剂。' },
      use: { tool: 'lockpick', ev: 'ev_clinic_manifest', text: '撬锁片挑开药柜底层的旧锁，夹页里掉出一张 1987 年的旧床位卡。' },
    },
    record: {
      label: '病历夹',
      spot: { x: 70, y: 90 },
      look: () => ({ title: '病历夹', text: '顾长明的旧病历：高血压、心脏肥大，没有急性梗死记录。' }),
      take: { id: 'ev_heart_big', role: 'B', msg: '旧病历已拍下：心脏肥大，但无急性梗死。' },
      use: { tool: 'lockpick', ev: 'ev_clinic_records', text: '撬锁片挑开病历柜的旧锁，里面夹着一张 1987 年的镇静剂领用单。' },
    },
    cold: {
      label: '去冷藏间',
      spot: { x: 8, y: 90 },
      goto: 'cold',
      look: () => ({ title: '冷藏间', text: '门后是冷气，混着消毒水味。' }),
    },
    lab: {
      label: '去化验台',
      spot: { x: 88, y: 90 },
      goto: 'lab',
      look: () => ({ title: '化验台', text: '一台旧离心机还在转。' }),
    },
  },
};

const COLD = {
  name: '北岭站 · 冷藏间',
  scene: 'cold',
  spots: { A: { x: 36, y: 91 }, B: { x: 52, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj cd-body hot" data-h="body">${bodyLayer('body-cold', false)}<span class="tag">顾长明</span></div>
    <div class="obj cd-drawers"><div class="cdd-face"></div></div>
    <div class="obj cd-gauge hot" data-h="temp"><div class="cdg-face"></div><span class="tag">温度记录</span></div>
    <div class="obj cd-gurney"></div>
    <div class="obj cd-door hot" data-h="back"><span class="tag">回医务室</span></div>
  `,
  hotspots: {
    body: {
      label: '顾长明的遗体',
      spot: { x: 34, y: 90 },
      exam: 'body',
      look: (w, p) => ({
        title: '顾长明的遗体',
        text: p.role === 'B' ? '后脑创口无生活反应，口唇发红，背侧尸斑呈樱桃红色。' : '后脑有创口，身上有煤油味。',
        tip: p.role === 'B' ? '可分区验尸。' : '需法医验尸。',
      }),
    },
    temp: {
      label: '温度记录',
      spot: { x: 78, y: 88 },
      look: () => ({ title: '温度记录', text: '遗体 09:40 入柜，之前一直停在 26℃ 的控制室里。' }),
      take: { id: 'ev_cold_log', role: 'A', msg: '冷藏记录已拍下。' },
      use: { tool: 'lockpick', ev: 'ev_cold_gauge', text: '撬锁片打开温度表的后盖，里面塞着一张被改过两次的校准记录。' },
    },
    back: {
      label: '回医务室',
      spot: { x: 10, y: 90 },
      goto: 'clinic',
      look: () => ({ title: '门', text: '回医务室。' }),
    },
  },
};

const LAB = {
  name: '北岭站 · 化验台',
  scene: 'lab',
  spots: { A: { x: 34, y: 91 }, B: { x: 50, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj lb2-bench hot" data-h="bench"><div class="lb2b-top"></div><div class="lb2b-leg"></div><span class="tag">血样台</span></div>
    <div class="obj lb2-micro"><div class="lb2m-body"></div></div>
    <div class="obj lb2-fume"><div class="lb2f-body"></div></div>
    <div class="obj lb2-tubes hot" data-h="tubes"><div class="lb2t-body"></div><span class="tag">血样架</span></div>
    <div class="obj lb2-door hot" data-h="back"><span class="tag">回医务室</span></div>
  `,
  hotspots: {
    bench: {
      label: '血样台',
      spot: { x: 40, y: 90 },
      look: () => ({ title: '血样台', text: '一排血样管，标签上写着顾长明的名字。' }),
      use: {
        tool: 'reagent',
        ev: 'ev_co_blood',
        text: '显影剂显出血样里的碳氧血红蛋白：42%。这不是冻死。',
      },
    },
    tubes: {
      label: '血样架',
      spot: { x: 68, y: 90 },
      look: () => ({ title: '血样架', text: '两管血，一管已经凝固，另一管还留着。' }),
      take: { id: 'ev_co_blood', role: 'A', msg: '血样已封存，等化验结果。' },
      use: { tool: 'lockpick', ev: 'ev_lab_samples', text: '撬锁片打开样本柜，最里面有一管没有登记的血样。' },
    },
    back: {
      label: '回医务室',
      spot: { x: 88, y: 90 },
      goto: 'clinic',
      look: () => ({ title: '门', text: '回医务室。' }),
    },
  },
};

const OFFICE2 = {
  name: '北岭站 · 台长室',
  scene: 'office2',
  spots: { A: { x: 38, y: 91 }, B: { x: 52, y: 93 }, npc: { x: 82, y: 89 } },
  npcs: [{ slot: 'S', id: 'laozhao', name: '老周', spot: { x: 82, y: 89 } }],
  props: () => `
    <div class="obj o2-desk"><div class="o2d-top"></div><div class="o2d-leg"></div></div>
    <div class="obj o2-drawer hot" data-h="drawer"><div class="o2r-body"></div><span class="tag">抽屉</span></div>
    <div class="obj o2-level hot" data-h="level"><div class="o2l-body"></div><span class="tag">工具柜</span></div>
    <div class="obj o2-files hot" data-h="files"><div class="o2f-body"></div><span class="tag">人事文件柜</span></div>
    <div class="obj o2-safe hot" data-h="safe"><div class="o2s-body"></div><span class="tag">保险箱</span></div>
    <div class="obj o2-window"></div>
    <div class="obj o2-door1 hot" data-h="antenna" style="--door-left:2%"><span class="tag">天线基座</span></div>
    <div class="obj o2-door2 hot" data-h="generator" style="--door-left:90%"><span class="tag">发电机房</span></div>
  `,
  hotspots: {
    drawer: {
      label: '抽屉',
      spot: { x: 30, y: 90 },
      look: () => ({ title: '抽屉', text: '抽屉里有一只空表盒，绒布上压着手表的印子。' }),
      take: { id: 'ev_watch_box', role: 'A', msg: '空表盒已封存：顾长明的手表不见了。' },
      use: { tool: 'lockpick', ev: 'ev_code_note', text: '撬锁片挑开抽屉夹层，摸出一张折过的纸条：0314。' },
    },
    files: {
      label: '人事文件柜',
      spot: { x: 44, y: 90 },
      look: () => ({ title: '人事文件柜', text: '文件柜锁着，柜门贴着「人事档案，非请勿开」。' }),
      use: { tool: 'lockpick', ev: 'ev_office2_files', text: '撬锁片打开文件柜，人事表上有一行被涂掉又补写的入职日期。' },
    },
    level: {
      label: '工具柜',
      spot: { x: 55, y: 90 },
      look: () => ({ title: '工具柜', text: '老周的工具柜，最上层空着一格长柄工具位。提手内侧有一圈被擦过的油亮。' }),
      use: {
        tool: 'reagent',
        ev: 'ev_level_print',
        text: '显影剂显出工具柜提手内侧的指纹：纹线属于老周。柜里空着的那一格，正好放得下一把气门扳手。',
      },
    },
    safe: {
      label: '保险箱',
      spot: { x: 72, y: 90 },
      look: () => ({ title: '保险箱', text: '保险箱没锁，里面只剩几份过期的值班表。' }),
      use: {
        tool: 'lockpick',
        ev: 'ev_safe_ticket',
        text: '撬锁片拨开保险箱暗格，里面是一张当手表的旧当票。',
      },
    },
    antenna: {
      label: '去天线基座',
      spot: { x: 8, y: 90 },
      goto: 'antenna',
      look: () => ({ title: '天线基座', text: '外面的风从门缝里灌进来。' }),
    },
    generator: {
      label: '去发电机房',
      spot: { x: 91, y: 90 },
      goto: 'generator',
      look: () => ({ title: '发电机房', text: '发电机的轰鸣隔着门也听得见。' }),
    },
  },
};

const ANTENNA = {
  name: '北岭站 · 天线基座',
  scene: 'antenna',
  spots: { A: { x: 36, y: 91 }, B: { x: 52, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj an-mast"></div>
    <div class="obj an-intake hot" data-h="intake"><div class="ani-body"></div><span class="tag">进气口</span></div>
    <div class="obj an-crate hot" data-h="crate"><div class="anc-body"></div><span class="tag">维修箱</span></div>
    <div class="obj an-snow"></div>
    <div class="obj an-cable"></div>
    <div class="obj an-prints hot" data-h="prints"><div class="anp-body"></div><span class="tag">雪地靴印</span></div>
    <div class="obj an-door hot" data-h="back"><span class="tag">回台长室</span></div>
  `,
  hotspots: {
    crate: {
      label: '维修箱',
      spot: { x: 44, y: 90 },
      look: () => ({ title: '维修箱', text: '维修箱被雪埋了半截，锁扣上结着冰。' }),
      use: { tool: 'lockpick', ev: 'ev_antenna_crate', text: '撬锁片敲开冰锁，维修日志里记着雪夜里有人上过天线基座。' },
    },
    intake: {
      label: '进气口',
      spot: { x: 60, y: 90 },
      look: () => ({ title: '进气口', text: '控制室的新风进气口，铁丝网上挂着一小段深蓝色毛线。' }),
      take: { id: 'ev_intake_fiber', role: 'B', msg: '进气口纤维已提取：深蓝色毛线。' },
    },
    prints: {
      label: '雪地靴印',
      spot: { x: 28, y: 90 },
      look: () => ({ title: '雪地靴印', text: '进气口前有两道旧靴印，鞋底纹路很深。' }),
      take: { id: 'ev_boot_print', role: 'A', msg: '靴印已拍照：纹路和老周的旧靴子一致。' },
    },
    back: {
      label: '回台长室',
      spot: { x: 10, y: 90 },
      goto: 'office2',
      look: () => ({ title: '门', text: '回台长室。' }),
    },
  },
};

const GENERATOR = {
  name: '北岭站 · 发电机房',
  scene: 'generator',
  spots: { A: { x: 34, y: 91 }, B: { x: 50, y: 93 }, npc: { x: 76, y: 90 } },
  npcs: [{ slot: 'N3', id: 'chenmo', name: '陈默', spot: { x: 88, y: 90 } }],
  props: () => `
    <div class="obj gn-engine"><div class="gne-body"></div></div>
    <div class="obj gn-breaker hot" data-h="breaker"><div class="gnb-body"></div><span class="tag">配电盘</span></div>
    <div class="obj gn-cans hot" data-h="cans"><div class="gnc-body"></div><span class="tag">油桶</span></div>
    <div class="obj gn-tools"></div>
    <div class="obj gn-door hot" data-h="back"><span class="tag">回台长室</span></div>
  `,
  hotspots: {
    breaker: {
      label: '配电盘',
      spot: { x: 30, y: 90 },
      look: () => ({ title: '配电盘', text: '总闸被换过，接线柱上有新拧的痕迹。' }),
      use: { tool: 'lockpick', ev: 'ev_generator_fuel', text: '撬锁片打开配电盘侧面的小门，摸出一张柴油领用单。' },
    },
    cans: {
      label: '油桶',
      spot: { x: 58, y: 90 },
      look: () => ({ title: '油桶', text: '四只油桶，两只满的，两只空着。' }),
    },
    back: {
      label: '回台长室',
      spot: { x: 10, y: 90 },
      goto: 'office2',
      look: () => ({ title: '门', text: '回台长室。' }),
    },
  },
};

const ARCHIVE = {
  name: '北岭站 · 档案室',
  scene: 'archive',
  spots: { A: { x: 34, y: 91 }, B: { x: 48, y: 93 }, npc: { x: 76, y: 90 } },
  npcs: [{ slot: 'N1', id: 'cheng', name: '程岚', spot: { x: 76, y: 90 } }, { slot: 'N2', id: 'laozhao', name: '老周', spot: { x: 90, y: 90 } }],
  props: () => `
    <div class="obj ar-shelf hot" data-h="shelf"><div class="ars-body"></div><span class="tag">档案架</span></div>
    <div class="obj ar-box hot" data-h="box"><div class="arb-body"></div><span class="tag">资料箱</span></div>
    <div class="obj ar-desk"><div class="ard-top"></div></div>
    <div class="obj ar-secret hot" data-h="secret"><span class="tag">暗门</span></div>
    <div class="obj ar-map hot" data-h="map"><div class="arm-body"></div><span class="tag">地图柜</span></div>
    <div class="obj ar-window"></div>
    <div class="obj ar-door1 hot" data-h="vault" style="--door-left:2%"><span class="tag">保险库</span></div>
    <div class="obj ar-door2 hot" data-h="dorm" style="--door-left:90%"><span class="tag">宿舍</span></div>
  `,
  hotspots: {
    shelf: {
      label: '档案架',
      spot: { x: 22, y: 90 },
      look: () => ({ title: '档案架', text: '按年份码着观测记录，最上层有一份被抽走了一半。' }),
      take: { id: 'ev_credit_page', role: 'A', msg: '署名页已拍下：程岚被划到致谢里。' },
      use: {
        tool: 'uv',
        ev: 'ev_credit_page',
        text: '紫外灯照出重印纸页的荧光：署名页被换过，程岚的名字被压到致谢里。',
      },
    },
    box: {
      label: '资料箱',
      spot: { x: 48, y: 90 },
      look: () => ({ title: '资料箱', text: '一箱旧论文抽印本，封面上的署名都只有顾长明。' }),
      use: { tool: 'lockpick', ev: 'ev_secret_manifest', text: '撬锁片挑开箱底夹层，里面压着一张没有入库记录的旧货运清单。' },
    },
    map: {
      label: '地图柜',
      spot: { x: 36, y: 90 },
      look: () => ({ title: '地图柜', text: '地图柜里塞着一卷旧站区图，柜门锁着。' }),
      use: { tool: 'lockpick', ev: 'ev_archive_map', text: '撬锁片打开地图柜，旧站区图上有一间房被红笔划掉。' },
    },
    secret: {
      label: '书架后的暗门',
      spot: { x: 62, y: 90 },
      puzzle: true,
      code: '0314',
      requires: ['ev_code_note', 'ev_archive_map'],
      flag: 'hidden_open',
      door: '.ar-secret',
      goto: 'hidden',
      look: () => ({ title: '暗门', text: '档案架后面有一道和墙同色的细缝，锁孔旁刻着四个很浅的数字位。' }),
    },
    vault: {
      label: '去保险库',
      spot: { x: 8, y: 90 },
      goto: 'vault',
      look: () => ({ title: '保险库', text: '保险库的门虚掩着。' }),
    },
    dorm: {
      label: '去宿舍',
      spot: { x: 90, y: 90 },
      goto: 'dorm',
      look: () => ({ title: '宿舍', text: '宿舍走廊的灯坏了，只剩应急灯。' }),
    },
  },
};

const VAULT = {
  name: '北岭站 · 保险库',
  scene: 'vault',
  spots: { A: { x: 34, y: 91 }, B: { x: 50, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj vt-racks"></div>
    <div class="obj vt-tapes hot" data-h="tapes"><div class="vtt-body"></div><span class="tag">信号磁带</span></div>
    <div class="obj vt-safe hot" data-h="safe"><div class="vts-body"></div><span class="tag">保险柜</span></div>
    <div class="obj vt-door hot" data-h="back"><span class="tag">回档案室</span></div>
  `,
  hotspots: {
    tapes: {
      label: '信号磁带',
      spot: { x: 42, y: 90 },
      look: () => ({ title: '信号磁带', text: '一整套 02:00–03:00 的观测磁带，最后一盘被抽走了。' }),
      use: { tool: 'lockpick', ev: 'ev_vault_deposit', text: '撬锁片打开磁带柜底层的保管箱，里面是一封没有寄出的家信。' },
    },
    safe: {
      label: '保险柜',
      spot: { x: 70, y: 90 },
      look: () => ({ title: '保险柜', text: '保险柜里是收购合同和一封没寄出的信。' }),
      use: { tool: 'lockpick', ev: 'ev_vault_manifest', text: '撬锁片拨开保险柜底层的暗格，抽出一张旧备件清单。' },
    },
    secret2: {
      label: '衣柜后的暗门',
      spot: { x: 64, y: 90 },
      puzzle: true,
      code: '1987',
      requires: ['ev_clinic_manifest', 'ev_dorm_drawer'],
      flag: 'hidden2_open',
      door: '.dm-secret',
      goto: 'hidden2',
      look: () => ({ title: '暗门', text: '衣柜背板后面有一道更窄的门，门边刻着四个浅浅的数字位。' }),
    },
    back: {
      label: '回档案室',
      spot: { x: 10, y: 90 },
      goto: 'archive',
      look: () => ({ title: '门', text: '回档案室。' }),
    },
  },
};

const DORM = {
  name: '北岭站 · 宿舍',
  scene: 'dorm',
  spots: { A: { x: 34, y: 91 }, B: { x: 50, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj dm-bed"></div>
    <div class="obj dm-locker hot" data-h="locker"><div class="dml-body"></div><span class="tag">衣柜</span></div>
    <div class="obj dm-hook hot" data-h="hook"><div class="dmh-body"></div><span class="tag">衣钩</span></div>
    <div class="obj dm-drawer hot" data-h="drawer"><div class="dmd-body"></div><span class="tag">床头柜</span></div>
    <div class="obj dm-window"></div>
    <div class="obj dm-secret hot" data-h="secret2"><span class="tag">暗门</span></div>
    <div class="obj dm-door hot" data-h="back"><span class="tag">回档案室</span></div>
  `,
  hotspots: {
    drawer: {
      label: '床头柜',
      spot: { x: 42, y: 90 },
      look: () => ({ title: '床头柜', text: '床头柜抽屉锁着，柜面上有一圈药瓶留下的印子。' }),
      use: { tool: 'lockpick', ev: 'ev_dorm_drawer', text: '撬锁片拨开床头柜，里面有一只空药瓶和一张去山下的旧车票。' },
    },
    locker: {
      label: '衣柜',
      spot: { x: 24, y: 90 },
      look: () => ({ title: '衣柜', text: '程岚的衣柜，深蓝色围巾不在。' }),
      use: { tool: 'lockpick', ev: 'ev_hidden_letter', text: '撬锁片拨开衣柜背板，夹层里塞着一封没有寄出的旧信。' },
    },
    hook: {
      label: '衣钩',
      spot: { x: 52, y: 90 },
      look: () => ({ title: '衣钩', text: '门后的衣钩空着，钩上挂着一小段深蓝色毛线。' }),
      take: { id: 'ev_scarf', role: 'B', msg: '衣钩上的毛线已提取。' },
    },
    back: {
      label: '回档案室',
      spot: { x: 10, y: 90 },
      goto: 'archive',
      look: () => ({ title: '门', text: '回档案室。' }),
    },
  },
};

const CHENG = {
  name: '程岚',
  title: '天体物理研究员',
  intro: '三十四岁，袖口沾着粉笔灰，说话前会先算一遍。',
  topics: [
    {
      id: 'q_credit',
      text: '那篇论文，署名为什么变了？',
      answer: '顾长明说这是站里的集体成果。我的名字被挪到致谢里。',
      grant: ['ev_credit_page'],
      hint: '她的名字被挪走了。',
    },
    {
      id: 'q_antenna',
      text: '昨晚你去过天线基座吗？',
      answer: '没有。我在宿舍。',
      hint: '她没有说实话。',
    },
    {
      id: 'q_scarf',
      text: '你那条深蓝色围巾呢？',
      answer: '洗了，晾在暖气上。',
      requires: (w, p) => !!p.inv.ev_scarf,
      hint: '衣钩是空的。',
    },
    {
      id: 'q_signal',
      text: '那段信号，值多少钱？',
      answer: '值一座新天线。也值一个人一辈子的署名。',
      hint: '署名。',
    },
    {
      id: 'q_snow',
      text: '雪停之后你打算怎么办？',
      answer: '下山，换个地方重新开始。',
      hint: '她准备走。',
    },
  ],
};

const CHENMO = {
  name: '陈默',
  title: '机电工程师',
  intro: '四十二岁，手背有旧烫伤，站在发电机旁边像它的一部分。',
  topics: [
    {
      id: 'q_power',
      text: '昨晚发电机为什么跳闸？',
      answer: '负荷太大。我把总闸换了一根线，跟案子没关系。',
      hint: '他动过总闸。',
    },
    {
      id: 'q_heater',
      text: '控制室的煤油炉，你修过吗？',
      answer: '上个月修过一次。进气口老堵，我让老周别封。',
      hint: '进气口老堵。',
    },
    {
      id: 'q_old',
      text: '三年前那场事故，你在场吗？',
      answer: '在场。我签了字，拿了钱。',
      hint: '他签过字。',
    },
    {
      id: 'q_cheng',
      text: '程岚昨晚出去过吗？',
      answer: '我听见楼上有脚步，没看是谁。',
      hint: '楼上有脚步。',
    },
  ],
};

const LAOZHOU = {
  name: '老周',
  title: '守站人',
  intro: '五十九岁，在这座站里守了二十一年。说话慢，手一直插在棉袄袖子里。',
  topics: [
    {
      id: 'q_night',
      text: '昨晚你在哪？',
      answer: '值班室。炉子添了两次煤，后半夜风大，我起来看过一次。',
      hint: '他起来过一次。',
    },
    {
      id: 'q_heater',
      text: '控制室那个煤油炉，是谁点的？',
      answer: '我点的。天太冷，顾站长又不让开电暖，说电压不稳。',
      grant: ['ev_heater'],
      hint: '炉子是他点的。',
    },
    {
      id: 'q_radio',
      text: '他昨晚还在收信号？',
      answer: '两点多还在。我听见控制室里有声音，断断续续的。',
      grant: ['ev_radio_log'],
      hint: '两点多。',
    },
    {
      id: 'q_director',
      text: '顾长明这个人怎么样？',
      answer: '倔。为了那组信号，三天没怎么睡。',
      hint: '三天没怎么睡。',
    },
    {
      id: 'q_snow',
      text: '雪把路封了？',
      answer: '封了。电话线也断了，山下的人上不来。',
      hint: '外面的人进不来。',
    },
    {
      id: 'q_grandson',
      text: '你家里还有人吗？',
      answer: '有个孙女，在山下念书。等雪停了，我得回去给她过生日。',
      hint: '他在等雪停。',
    },
    {
      id: 'q_watch',
      text: '你腕上的表，哪来的？',
      answer: '……旧货。捡的。',
      requires: (w, p) => !!p.inv.ev_watch_box,
      grant: ['ev_watch'],
      hint: '他说是捡的。',
    },
  ],
};

const XUTANG = {
  name: '许棠',
  title: '通讯值班员',
  intro: '二十七岁，耳机挂在脖子上，手边永远有一杯凉掉的茶。',
  topics: [
    {
      id: 'q_night',
      text: '昨晚你值哪一班？',
      answer: '后半夜。两点交接，前半夜是老周。',
      grant: ['ev_schedule'],
      hint: '两点交接。',
    },
    {
      id: 'q_signal',
      text: '信号是什么时候断的？',
      answer: '两点十五。我记了日志，之后全是雪花。',
      grant: ['ev_radio_log'],
      hint: '两点十五。',
    },
    {
      id: 'q_log',
      text: '日志为什么有重新抄过的痕迹？',
      answer: '……我删了几行私人通话。跟案子没关系。',
      grant: ['ev_xu_log'],
      hint: '她删了私人通话。',
    },
    {
      id: 'q_tape',
      text: '两点十七分那段磁带，是谁录的？',
      answer: '机器自动录的。我听见控制室那边有碰撞声，没敢过去。两点三十五，控制室的灯灭了。',
      grant: ['ev_light_out'],
      hint: '两点三十五，灯灭了。',
    },
    {
      id: 'q_cheng',
      text: '程岚昨晚去过天线吗？',
      answer: '两点多她不在宿舍。我以为她去看雪。',
      hint: '两点多不在宿舍。',
    },
  ],
};

const BAILU = {
  name: '白露',
  title: '驻站医生',
  intro: '三十六岁，白大褂洗得发灰，说话时习惯先看人的手。',
  topics: [
    {
      id: 'q_night',
      text: '昨晚你在哪？',
      answer: '医务室。给老周量了血压，他最近总说胸闷。',
      grant: ['ev_med_missing'],
      hint: '老周最近胸闷。',
    },
    {
      id: 'q_med',
      text: '药柜里是不是少了一支镇静剂？',
      answer: '登记上少了一支。我记不清是给谁了，别写进报告。',
      hint: '她记不清。',
    },
    {
      id: 'q_zhou',
      text: '老周昨晚有什么不对劲？',
      answer: '他手抖得厉害，说是冷。我给他倒了杯热水。',
      hint: '手抖。',
    },
    {
      id: 'q_director',
      text: '顾长明身体怎么样？',
      answer: '血压高，心脏也不好。我劝过他下山，他不听。',
      hint: '他心脏不好。',
    },
    {
      id: 'q_snow',
      text: '雪停之前，有人下过山吗？',
      answer: '没有。电话线断了，车也发动不了。',
      hint: '外面的人进不来。',
    },
  ],
};

const SHELL_TIMELINE = [
  {
    id: 't0810',
    time: '08:10',
    title: '发现尸体',
    events: [{ text: '顾长明在控制室被发现，后脑有创口，煤油炉还亮着。', always: true }],
  },
  {
    id: 't0200',
    time: '02:00',
    title: '交接',
    events: [{ text: '老周和许棠在值班表上交接，后半夜由许棠值守。', ev: 'ev_schedule' }],
  },
  {
    id: 't0215',
    time: '02:15',
    title: '信号中断',
    events: [{ text: '电台日志停在两点十五分，最后一行写着信号中断。', ev: 'ev_radio_log' }],
  },
  {
    id: 't0217',
    time: '02:17',
    title: '最后一段磁带',
    events: [{ text: '磁带里录到风声、一次很轻的碰撞，然后是长空白。', ev: 'ev_tape' }],
  },
  {
    id: 't0235',
    time: '02:35',
    title: '控制室灯灭',
    events: [{ text: '许棠看见控制室的灯在 02:35 灭掉，之后没有再亮。', ev: 'ev_light_out' }],
  },
  {
    id: 't0305',
    time: '03:05',
    title: '气门扳手与工具柜',
    events: [
      { text: '工具柜提手内侧留下老周的指纹，柜里空着一格长柄工具位。', ev: 'ev_level_print' },
      { text: '台长室抽屉里的表盒空了。', ev: 'ev_watch_box' },
      { text: '老周腕上戴着顾长明的旧手表。', ev: 'ev_watch' },
    ],
  },
  {
    id: 't0320',
    time: '03:20',
    title: '天线基座',
    events: [
      { text: '进气口前留下老周的靴印。', ev: 'ev_boot_print' },
      { text: '进气口铁丝网上挂着深蓝色毛线。', ev: 'ev_intake_fiber' },
      { text: '程岚宿舍门后的衣钩空着。', ev: 'ev_scarf' },
    ],
  },
];

const SHELL_ENDINGS = {
  'both-seal': {
    title: '封存',
    text: '报告写了两个人：一个造成死亡，一个伪造现场。\n信号数据被锁回保险库，山下的收购照常进行。\n北岭站的雪停了。',
  },
  'both-open': {
    title: '公开',
    text: '报告写了两个人，信号数据也一并交了出去。\n收购黄了，观测站保住了。\n有人被带走，有人留在山上继续听雪。',
  },
  'one-seal': {
    title: '一个人',
    text: '报告只写了程岚。\n老周补上的那一击被留在现场，没人再提。\n数据封存，案子结了，但只结了一半。',
  },
  'one-open': {
    title: '半份',
    text: '报告只写了程岚，数据却公开了。\n老周在雪停前离开，带着那块旧手表。\n没有人再去追。',
  },
  'bad-stage': {
    title: '错位',
    text: '你们把补击的人写成了凶手。\n真正造成死亡的那条线被放走了，老周的手表也再没人提。\n报告失去了一半。',
  },
  'bad-killer': {
    title: '动机',
    text: '你们把一个有动机的人写成了凶手。\n进气口的纤维、署名页和她的值班空白，全被跳过。\n报告在复核时被推翻。',
  },
  'bad-final': {
    title: '漏网',
    text: '你们只写了一个人。\n另一个人的责任从报告里消失了。\n这不是结案，是放走了一半真相。',
  },
  'bad-finding': {
    title: '误判',
    text: '你们把一处旁证当成了死因。\n真正的创口没有生活反应，这一页被从头推翻。\n报告失去了解释力。',
  },
  'bad-time-early': {
    title: '太早',
    text: '你们把死亡时间放到了信号中断之前。\n02:17 的磁带里还有他的呼吸声。\n整条时间线从第一行就错了。',
  },
  'bad-time-late': {
    title: '太晚',
    text: '你们把死亡时间推到了老周巡房之后。\n尸斑和胃内容物都不支持。\n报告被退回，现场重新解封。',
  },
  'bad-head': {
    title: '凶器',
    text: '你们把那把气门扳手写成了死因。\n后脑创口没有生活反应，真正的死因被漏掉了。\n报告在第一次复核时就被打回。',
  },
  'bad-cold': {
    title: '风雪',
    text: '你们把死亡写成冻死。\n尸斑是樱桃红色，不是冻死的颜色。\n真正的死因随着那炉火一起被忽略。',
  },
  'bad-heart': {
    title: '心脏',
    text: '你们把一切归给心脏病。\n毒理和尸斑都不支持，现场那圈胶布也没人解释。\n案子草草结了。',
  },
  'bad-verdict': {
    title: '驳回',
    text: '结论和证据对不上。\n报告被驳回，现场解封，关键证物被退回。\n没有人再给你们第二次机会。',
  },
};

const SHELL_FINALE = {
  A: {
    question: '这份报告，怎么写？',
    options: [
      { id: 'both', label: '两个人都写进去', text: '程岚造成死亡，老周伪造现场。' },
      { id: 'one', label: '只写程岚', text: '把老周那一击从报告里拿掉。' },
    ],
  },
  B: {
    question: '信号数据，交不交？',
    options: [
      { id: 'open', label: '交出去', text: '连同署名页一起公开。' },
      { id: 'seal', label: '封存', text: '只交命案部分，数据留在山上。' },
    ],
  },
};

const SHELL_FINAL_REPORT = {
  truth: {
    culprit: 'cheng',
    method: 'co',
    stager: 'zhou',
    time: 'window',
    evidenceA: ['ev_credit_page'],
    evidenceB: ['ev_intake_fiber', 'ev_watch', 'ev_boot_print', 'ev_scarf'],
  },
  culprit: [
    { id: 'cheng', label: '程岚' },
    { id: 'zhou', label: '老周' },
    { id: 'xutang', label: '许棠' },
    { id: 'bailu', label: '白露' },
    { id: 'chenmo', label: '陈默' },
  ],
  method: [
    { id: 'co', label: '一氧化碳：进气口被封' },
    { id: 'head', label: '后脑重击' },
    { id: 'cold', label: '低温冻死' },
    { id: 'heart', label: '心脏病' },
  ],
  stager: [
    { id: 'cheng', label: '程岚' },
    { id: 'zhou', label: '老周' },
    { id: 'xutang', label: '许棠' },
    { id: 'bailu', label: '白露' },
    { id: 'chenmo', label: '陈默' },
  ],
  time: [
    { id: 'before', label: '02:15 之前' },
    { id: 'window', label: '02:15–02:40' },
    { id: 'after', label: '02:40 之后' },
  ],
  data: [
    { id: 'open', label: '公开信号数据' },
    { id: 'seal', label: '封存信号数据' },
  ],
  roles: {
    A: ['culprit', 'method', 'evidenceA'],
    B: ['stager', 'time', 'evidenceB', 'data'],
  },
};

NEW_EVID.ev_code_note = {
  kind: 'document',
  label: '抽屉夹层里的纸条',
  desc: '一张折过的纸条，上面只剩前两位：03。后半截被撕掉了，像是某个旧锁的编号。',
};
NEW_EVID.ev_carriage_log = {
  kind: 'document',
  label: '停摆车厢行车记录',
  desc: '车厢里留着一页行车记录：列车在 02:38 被手动制动，之后再也没有移动。',
};
NEW_EVID.ev_pump_log = {
  kind: 'document',
  label: '地下泵房值班记录',
  desc: '泵房值班记录最后一行写着：频率 17.4，阀门 0。纸角被水泡烂了。',
};
NEW_EVID.ev_reservoir_letter = {
  kind: 'document',
  label: '蓄水池里的旧信',
  desc: '一封藏在蓄水池边的旧信，提到「等雪停，把泵房的事说出去」。',
};
NEW_EVID.ev_safe_ticket = {
  kind: 'document',
  label: '保险箱里的当票',
  desc: '一张旧当票，当的是一只男式手表，日期在顾长明死前两天。',
};
NEW_EVID.ev_office_panel = {
  kind: 'document',
  label: '主控室维护记录',
  desc: '控制台侧板的维护记录：上个月换过一次门锁，备用钥匙没有归还。',
};
NEW_EVID.ev_lobby_drawer = {
  kind: 'document',
  label: '大厅失物登记',
  desc: '长桌抽屉里的失物登记，最后一页记着「顾长明，旧钥匙一串」。',
};
NEW_EVID.ev_radio_spares = {
  kind: 'object',
  label: '通讯室备件柜',
  desc: '备件柜里有一只烧黑的保险丝，型号和发射机主保险一致。',
};
NEW_EVID.ev_mess_order = {
  kind: 'document',
  label: '食堂采购单',
  desc: '采购单上多了一批没有入库的罐头，签字是老周。',
};
NEW_EVID.ev_clinic_records = {
  kind: 'document',
  label: '医务室旧处方',
  desc: '旧处方本里夹着一张 1987 年的镇静剂领用单。',
};
NEW_EVID.ev_cold_gauge = {
  kind: 'trace',
  label: '冷藏间校准记录',
  desc: '校准记录被改过两次，最后一次写在遗体入柜之后。',
};
NEW_EVID.ev_lab_samples = {
  kind: 'object',
  label: '未登记血样',
  desc: '样本柜里有一管没有登记的血样，标签被人撕掉了。',
};
NEW_EVID.ev_office2_files = {
  kind: 'document',
  label: '台长室人事表',
  desc: '人事表上有一行被涂掉又补写的入职日期。',
};
NEW_EVID.ev_antenna_crate = {
  kind: 'document',
  label: '天线维修日志',
  desc: '维修日志记着雪夜里有人上过天线基座，签名被雪水洇开了。',
};
NEW_EVID.ev_generator_fuel = {
  kind: 'document',
  label: '柴油领用单',
  desc: '柴油领用单的数量和库存对不上，差额刚好够一趟下山；单据角落有人写了「47」。',
};
NEW_EVID.ev_archive_map = {
  kind: 'document',
  label: '旧站区图',
  desc: '旧站区图上有一间房被红笔划掉，角落写着「不上图 · 14」。',
};
NEW_EVID.ev_vault_deposit = {
  kind: 'document',
  label: '保管箱旧信',
  desc: '保管箱里是一封没有寄出的家信，提到「等雪停就下山」。',
};
NEW_EVID.ev_dorm_drawer = {
  kind: 'object',
  label: '宿舍床头柜',
  desc: '床头柜里有一只空药瓶和一张去山下的旧车票，票背写着「87」。',
};
NEW_EVID.ev_relay_calibration = {
  kind: 'document',
  label: '中继校准记录',
  desc: '校准记录上的频率被改到 17.4，旁边有人补了「40」；签字时间在信号中断之后。',
};
NEW_EVID.ev_underpass_junction = {
  kind: 'document',
  label: '临时接线图',
  desc: '接线图画着一条绕过总闸的临时线路，通向站外；图角标着「02」。',
};
NEW_EVID.ev_snow_note = {
  kind: 'trace',
  label: '雪台边的信号记录',
  desc: '一张被雪水打湿的信号记录纸，最后一页写着「02:41 手动切断」。',
};
NEW_EVID.ev_relay_note = {
  kind: 'document',
  label: '中继机房值班条',
  desc: '一张被水浸过的值班条，上面反复出现同一个频率：17.4。',
};
NEW_EVID.ev_underpass_note = {
  kind: 'document',
  label: '地下通道粉笔字',
  desc: '通道墙上有几行粉笔字，最后一行写着「不要走电梯」。',
};
NEW_EVID.ev_stairwell_note = {
  kind: 'document',
  label: '旧楼梯间的车票',
  desc: '一张 1987 年的旧车票，终点站写着北岭。',
};
NEW_EVID.ev_hidden_ledger = {
  kind: 'document',
  label: '夹层里的旧账本',
  desc: '旧账本记着一批没有入库的柴油和零件，签收人那一栏写着老周的名字。',
};
NEW_EVID.ev_hidden_photo = {
  kind: 'photo',
  label: '夹层里的合影',
  desc: '照片背面写着日期 1987.03.14，程岚站在一台没有编号的设备前。',
};
NEW_EVID.ev_clinic_manifest = {
  kind: 'document',
  label: '医务室旧登记册',
  desc: '登记册夹页里有一张旧床位卡，年份只剩「19」，后两位被撕掉了；签名栏是许棠。',
};
NEW_EVID.ev_dorm_note = {
  kind: 'document',
  label: '宿管旧便条',
  desc: '便条上只有一行字：1987，旧衣柜后。',
};
NEW_EVID.ev_hidden_letter = {
  kind: 'document',
  label: '夹层里的旧信',
  desc: '一封没有寄出的旧信，提到北岭站建成时曾留过一间不上图纸的夹层。',
};
NEW_EVID.ev_vault_manifest = {
  kind: 'document',
  label: '保险柜暗格清单',
  desc: '一张折得很小的清单，列着没有入账的备件和一只旧表盒。',
};
NEW_EVID.ev_secret_manifest = {
  kind: 'document',
  label: '旧货运清单',
  desc: '清单上有一批没有入库记录的设备，签收栏被撕掉了。',
};

export const EVID = { ...B.EVID, ...NEW_EVID };
export const TOOLS = NEW_TOOLS;
export const SUSPECTS = { ...B.SUSPECTS, laozhao: LAOZHOU, xutang: XUTANG, bailu: BAILU, cheng: CHENG, chenmo: CHENMO };
export const SECRETS = {
  secret_zhou: { label: '老周的柴油账本', owner: '老周', text: '夹层账本上，老周把一批柴油记成了损耗。' },
  secret_cheng: { label: '程岚的旧照片', owner: '程岚', text: '照片背面是 1987.03.14，她比档案里早一年到站。' },
  secret_xu: { label: '许棠的旧床位', owner: '许棠', text: '1987 年的旧床位卡上，许棠的名字被划掉又写了回去。' },
};

export const SIDE_ENDINGS = {
  zhou: {
    title: '账本之外',
    text: '老周最后承认，柴油不是损耗，是他一点点运出去换了钱。他把责任推给死去的顾长明，但账本上每一页都有他的签名。',
  },
  cheng: {
    title: '早到一年',
    text: '程岚承认自己改过入职年份。1987 年那场事故她就在站里，只是档案里没有她的名字。',
  },
  xu: {
    title: '被划掉的名字',
    text: '许棠承认旧床位卡是她的。她被从值班表上划掉过一次，后来又被人写了回去。',
  },
  pair: {
    title: '两本旧账',
    text: '老周和程岚的秘密互相咬住。一个在账本上做了手脚，一个把自己的过去从档案里剪掉。',
  },
  all: {
    title: '夹层里的三个人',
    text: '三份秘密拼在一起，旧管井、柴油和 1987 年的床位卡指向同一个被藏起来的夜晚。北岭站不是没有过去，只是把过去锁进了墙里。',
  },
};

export const ACHIEVEMENTS = [
  { id: 'locks', group: '撬锁', name: '锁匠的手', stat: 'locks', tiers: [1, 10, 20], desc: '累计撬开旧锁' },
  { id: 'secrets', group: '秘密', name: '知道太多的人', stat: 'secrets', tiers: [1, 2, 3], desc: '收集他人的秘密' },
  { id: 'threats', group: '威胁', name: '把话说到点上', stat: 'threats', tiers: [1, 2, 3], desc: '用秘密逼人开口' },
  { id: 'hidden', group: '暗门', name: '墙后有人', stat: 'hidden', tiers: [1, 2, 4], desc: '进入隐藏房间' },
  { id: 'visited', group: '地图', name: '把车站走穿', stat: 'visited', tiers: [4, 8, 12], desc: '去过不同的房间' },
  { id: 'puzzles', group: '暗门', name: '旧锁收藏家', stat: 'puzzles', tiers: [1, 2, 4], desc: '解开暗门旧锁' },
  { id: 'optional', group: '支线', name: '边角料', stat: 'optional', tiers: [5, 12, 20], desc: '收集支线线索' },
  { id: 'side', group: '结局', name: '另一种收尾', stat: 'side', tiers: [1], desc: '在结案时带出支线' },
];

SUSPECTS.laozhao.threat = {
  need: 'ev_hidden_ledger',
  secret: 'secret_zhou',
  label: '把柴油账本拍在他面前',
  text: '老周盯着账本看了很久，最后把声音压得很低：「那批油……是我转出去的。别告诉别人。」',
};
SUSPECTS.cheng.threat = {
  need: 'ev_hidden_photo',
  secret: 'secret_cheng',
  label: '把 1987 年的照片放在桌上',
  text: '程岚把照片翻过去，指尖停在背面的日期上：「我比档案里早一年到站。那年的事，我不想再提。」',
};
SUSPECTS.xutang.threat = {
  need: 'ev_clinic_manifest',
  secret: 'secret_xu',
  label: '问她 1987 年的床位卡',
  text: '许棠沉默了一会儿：「那张床位卡是我的。后来有人把我的名字划掉了。」',
};

const HIDDEN_ROOM = {
  name: '北岭站 · 夹层暗室',
  scene: 'archive',
  spots: { A: { x: 36, y: 91 }, B: { x: 54, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj hr-wall"></div>
    <div class="obj hr-cache hot" data-h="cache"><div class="hrc-body"></div><span class="tag">旧铁箱</span></div>
    <div class="obj hr-radio hot" data-h="oldradio"><div class="hrr-body"></div><div class="hrr-dial"></div><span class="tag">废弃电台</span></div>
    <div class="obj hr-door hot" data-h="back"><span class="tag">回档案室</span></div>
  `,
  hotspots: {
    cache: {
      label: '旧铁箱',
      spot: { x: 48, y: 90 },
      look: () => ({ title: '旧铁箱', text: '铁箱没有锁，里面是一叠没有归档的旧纸。' }),
      take: { id: ['ev_hidden_letter', 'ev_hidden_ledger'], role: 'A', msg: '旧信和旧账本已收进档案。' },
    },
    oldradio: {
      label: '废弃电台',
      spot: { x: 70, y: 90 },
      look: () => ({ title: '废弃电台', text: '一台被拆掉频段的旧电台，指示灯还亮着。' }),
    },
    back: {
      label: '回档案室',
      spot: { x: 12, y: 90 },
      goto: 'archive',
      look: () => ({ title: '门', text: '回档案室。' }),
    },
  },
};

const HIDDEN2_ROOM = {
  name: '北岭站 · 旧管井',
  scene: 'dorm',
  spots: { A: { x: 36, y: 91 }, B: { x: 56, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj h2-pipe"></div>
    <div class="obj h2-note hot" data-h="note"><div class="h2n-body"></div><span class="tag">铁皮盒</span></div>
    <div class="obj h2-photo hot" data-h="photo"><div class="h2p-body"></div><span class="tag">旧照片</span></div>
    <div class="obj h2-door hot" data-h="back"><span class="tag">回宿舍</span></div>
  `,
  hotspots: {
    note: {
      label: '铁皮盒',
      spot: { x: 42, y: 90 },
      look: () => ({ title: '铁皮盒', text: '铁皮盒里是几张旧值班表，纸边已经发脆。' }),
      take: { id: 'ev_dorm_note', role: 'A', msg: '宿管旧便条已收好。' },
    },
    photo: {
      label: '旧照片',
      spot: { x: 62, y: 90 },
      look: () => ({ title: '旧照片', text: '照片上是年轻时的程岚，背后写着一个日期。' }),
      take: { id: 'ev_hidden_photo', role: 'B', msg: '旧照片已收进档案。' },
    },
    back: {
      label: '回宿舍',
      spot: { x: 12, y: 90 },
      goto: 'dorm',
      look: () => ({ title: '门', text: '回宿舍。' }),
    },
  },
};

const RELAY_ROOM = {
  name: '北岭站 · 中继机房',
  scene: 'radio',
  spots: { A: { x: 36, y: 91 }, B: { x: 54, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj relay-rack hot" data-h="relayrack"><div class="rr-body"></div><span class="tag">中继机柜</span></div>
    <div class="obj relay-note hot" data-h="relaynote"><div class="rn-body"></div><span class="tag">值班条</span></div>
    <div class="obj relay-door hot" data-h="back"><span class="tag">回通讯室</span></div>
  `,
  hotspots: {
    relayrack: {
      label: '中继机柜',
      spot: { x: 70, y: 90 },
      look: () => ({ title: '中继机柜', text: '机柜侧门的锁被撬过，里面塞着一叠校准记录。' }),
      use: { tool: 'lockpick', ev: 'ev_relay_calibration', text: '撬锁片打开机柜侧门，校准记录上的频率被改到了 17.4。' },
    },
    relaynote: {
      label: '泡水的值班条',
      spot: { x: 52, y: 90 },
      look: () => ({ title: '值班条', text: '纸上的频率被水泡开了，只剩 17.4 还能认出来。' }),
      take: { id: 'ev_relay_note', role: 'A', msg: '中继机房值班条已收好。' },
    },
    back: {
      label: '回通讯室',
      spot: { x: 12, y: 90 },
      goto: 'radio',
      look: () => ({ title: '门', text: '回通讯室。' }),
    },
  },
};

const UNDERPASS_ROOM = {
  name: '北岭站 · 地下通道',
  scene: 'generator',
  spots: { A: { x: 36, y: 91 }, B: { x: 54, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj up-pipe"></div>
    <div class="obj up-hatch hot" data-h="hatch"><div class="uh-body"></div><span class="tag">泵房检修门</span></div>
    <div class="obj up-junction hot" data-h="junction"><div class="uj-body"></div><span class="tag">接线箱</span></div>
    <div class="obj up-mark hot" data-h="upmark"><div class="um-body"></div><span class="tag">粉笔字</span></div>
    <div class="obj up-door hot" data-h="back"><span class="tag">回发电机房</span></div>
  `,
  hotspots: {
    hatch: {
      label: '泵房检修门',
      spot: { x: 76, y: 90 },
      puzzle: true,
      code: '4702',
      requires: ['ev_generator_fuel', 'ev_underpass_junction'],
      flag: 'pump_open',
      door: '.up-hatch',
      goto: 'pump',
      look: () => ({ title: '泵房检修门', text: '检修门上有四位旧锁，锁边用粉笔写着两个不完整的数字。' }),
    },
    junction: {
      label: '接线箱',
      spot: { x: 32, y: 90 },
      look: () => ({ title: '接线箱', text: '接线箱没有上锁，但箱门被铁丝缠死了。' }),
      use: { tool: 'lockpick', ev: 'ev_underpass_junction', text: '撬锁片挑开铁丝，箱里是一张绕过总闸的临时接线图。' },
    },
    upmark: {
      label: '墙上的粉笔字',
      spot: { x: 50, y: 90 },
      look: () => ({ title: '粉笔字', text: '「不要走电梯」下面还有一行被擦掉的日期。' }),
      take: { id: 'ev_underpass_note', role: 'A', msg: '地下通道的粉笔字已拍下。' },
    },
    back: {
      label: '回发电机房',
      spot: { x: 12, y: 90 },
      goto: 'generator',
      look: () => ({ title: '门', text: '回发电机房。' }),
    },
  },
};

const STAIRWELL_ROOM = {
  name: '北岭站 · 旧楼梯间',
  scene: 'archive',
  spots: { A: { x: 36, y: 91 }, B: { x: 54, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj sw-rail"></div>
    <div class="obj sw-ticket hot" data-h="ticket"><div class="st-body"></div><span class="tag">旧车票</span></div>
    <div class="obj sw-door hot" data-h="back"><span class="tag">回档案室</span></div>
  `,
  hotspots: {
    ticket: {
      label: '旧车票',
      spot: { x: 50, y: 90 },
      look: () => ({ title: '旧车票', text: '1987 年的车票，终点站是北岭。' }),
      take: { id: 'ev_stairwell_note', role: 'A', msg: '旧楼梯间的车票已收好。' },
    },
    back: {
      label: '回档案室',
      spot: { x: 12, y: 90 },
      goto: 'archive',
      look: () => ({ title: '门', text: '回档案室。' }),
    },
  },
};

export const CHAPTER_UNLOCKS = {
  prologue: ['relay'],
  ch1: ['underpass'],
  ch2: ['stairwell'],
  ch3: [],
  ch4: [],
  ch5: [],
};

const PLATFORM_ROOM = {
  name: '北岭站 · 站外雪台',
  scene: 'platform',
  spots: { A: { x: 36, y: 91 }, B: { x: 54, y: 93 } },
  npcs: [],
  props: () => `
    <div class="snowfall"></div>
    <div class="snow-sky"></div>
    <div class="snow-station"></div>
    <div class="snow-ground"></div>
    <div class="snow-rail"></div>
    <div class="snow-signal hot" data-h="signal"><div class="ss-body"></div><span class="tag">信号箱</span></div>
    <div class="snow-prints hot" data-h="prints"><div class="sp-body"></div><span class="tag">雪地脚印</span></div>
    <div class="snow-carriage hot" data-h="carriage"><div class="sc-body"></div><span class="tag">停在雪里的车厢</span></div>
    <div class="snow-gap hot" data-h="gap"><div class="sg-body"></div><span class="tag">护栏缺口</span></div>
    <div class="snow-door hot" data-h="back"><span class="tag">回主控室</span></div>
  `,
  hotspots: {
    signal: {
      label: '信号箱',
      spot: { x: 52, y: 90 },
      look: () => ({ title: '信号箱', text: '信号箱门被雪冻住，里面有一张被雪水打湿的纸。' }),
      take: { id: 'ev_snow_note', role: 'A', msg: '雪台边的信号记录已收好。' },
    },
    prints: {
      label: '雪地脚印',
      spot: { x: 30, y: 90 },
      look: () => ({ title: '雪地脚印', text: '脚印从站台边一直延伸到护栏缺口，又被新雪盖了一半。' }),
    },
    carriage: {
      label: '停在雪里的车厢',
      spot: { x: 78, y: 90 },
      goto: 'carriage',
      look: () => ({ title: '车厢', text: '一列停在侧线上的旧车厢，车门被雪堵住一半。' }),
    },
    gap: {
      label: '护栏缺口',
      spot: { x: 82, y: 90 },
      unlockWith: 'ev_snow_note',
      unlockHint: '护栏缺口被雪压住了。得先找到这班车的信号记录。',
      goto: 'underpass',
      look: () => ({ title: '护栏缺口', text: '护栏有一处缺口，下面是一条被雪盖住的检修坡道。' }),
    },
    back: {
      label: '回主控室',
      spot: { x: 10, y: 90 },
      goto: 'office',
      look: () => ({ title: '门', text: '回主控室。' }),
    },
  },
};

const CARRIAGE_ROOM = {
  name: '北岭站 · 停摆车厢',
  scene: 'carriage',
  spots: { A: { x: 34, y: 91 }, B: { x: 54, y: 93 } },
  npcs: [],
  props: () => `
    <div class="car-snow"></div>
    <div class="car-body"></div>
    <div class="car-window"></div>
    <div class="car-seat car-seat-a"></div>
    <div class="car-seat car-seat-b"></div>
    <div class="car-log hot" data-h="log"><div class="cl-body"></div><span class="tag">行车记录</span></div>
    <div class="car-door hot" data-h="back"><span class="tag">回雪台</span></div>
  `,
  hotspots: {
    log: {
      label: '行车记录',
      spot: { x: 56, y: 90 },
      look: () => ({ title: '行车记录', text: '记录纸夹在座椅缝里，最后一页停在 02:38：手动制动。' }),
      take: { id: 'ev_carriage_log', role: 'A', msg: '停摆车厢行车记录已收好。' },
    },
    back: {
      label: '回雪台',
      spot: { x: 10, y: 90 },
      goto: 'platform',
      look: () => ({ title: '门', text: '回站外雪台。' }),
    },
  },
};

const PUMP_ROOM = {
  name: '北岭站 · 地下泵房',
  scene: 'pump',
  spots: { A: { x: 36, y: 91 }, B: { x: 54, y: 93 } },
  npcs: [],
  props: () => `
    <div class="pump-wall"></div>
    <div class="pump-pipe"></div>
    <div class="pump-wheel hot" data-h="valve"><div class="pw-body"></div><span class="tag">阀门锁盘</span></div>
    <div class="pump-log hot" data-h="log"><div class="pl-body"></div><span class="tag">泵房值班记录</span></div>
    <div class="pump-door hot" data-h="back"><span class="tag">回地下通道</span></div>
  `,
  hotspots: {
    log: {
      label: '泵房值班记录',
      spot: { x: 46, y: 90 },
      look: () => ({ title: '泵房值班记录', text: '记录纸被水泡过，最后一行还能认出「频率 17.4，阀门 0」。' }),
      take: { id: 'ev_pump_log', role: 'A', msg: '泵房值班记录已收好。' },
    },
    valve: {
      label: '阀门锁盘',
      spot: { x: 70, y: 90 },
      puzzle: true,
      code: '1740',
      requires: ['ev_pump_log', 'ev_relay_calibration'],
      flag: 'reservoir_open',
      door: '.pump-wheel',
      goto: 'reservoir',
      look: () => ({ title: '阀门锁盘', text: '阀门锁盘上有一圈四位数字孔，旁边用粉笔写着两个数字。' }),
    },
    back: {
      label: '回地下通道',
      spot: { x: 10, y: 90 },
      goto: 'underpass',
      look: () => ({ title: '门', text: '回地下通道。' }),
    },
  },
};

const RESERVOIR_ROOM = {
  name: '北岭站 · 废弃蓄水池',
  scene: 'pump',
  spots: { A: { x: 36, y: 91 }, B: { x: 54, y: 93 } },
  npcs: [],
  props: () => `
    <div class="res-water"></div>
    <div class="res-pipe"></div>
    <div class="res-cache hot" data-h="cache"><div class="rc-body"></div><span class="tag">防水铁盒</span></div>
    <div class="res-door hot" data-h="back"><span class="tag">回泵房</span></div>
  `,
  hotspots: {
    cache: {
      label: '防水铁盒',
      spot: { x: 54, y: 90 },
      look: () => ({ title: '防水铁盒', text: '铁盒用油布包着，里面是一封没有寄出的旧信。' }),
      take: { id: 'ev_reservoir_letter', role: 'B', msg: '蓄水池旧信已收好。' },
    },
    back: {
      label: '回泵房',
      spot: { x: 10, y: 90 },
      goto: 'pump',
      look: () => ({ title: '门', text: '回泵房。' }),
    },
  },
};

export const ROOMS = {
  ...B.ROOMS,
  office: OFFICE,
  lobby: LOBBY,
  radio: RADIO,
  mess: MESS,
  clinic: CLINIC,
  cold: COLD,
  lab: LAB,
  office2: OFFICE2,
  antenna: ANTENNA,
  generator: GENERATOR,
  archive: ARCHIVE,
  vault: VAULT,
  dorm: DORM,
  hidden: HIDDEN_ROOM,
  hidden2: HIDDEN2_ROOM,
  relay: RELAY_ROOM,
  underpass: UNDERPASS_ROOM,
  stairwell: STAIRWELL_ROOM,
  platform: PLATFORM_ROOM,
  carriage: CARRIAGE_ROOM,
  pump: PUMP_ROOM,
  reservoir: RESERVOIR_ROOM,
};
export const CHAPTER_ROOMS = {
  ...B.CHAPTER_ROOMS,
  prologue: ['office'],
  ch1: ['lobby', 'radio', 'mess'],
  ch2: ['clinic', 'cold', 'lab'],
  ch3: ['office2', 'antenna', 'generator'],
  ch4: ['archive', 'vault', 'dorm'],
  ch5: ['office'],
};
export const CHAPTERS = B.CHAPTERS.filter((c) => c.id !== 'finale').map((c) => {
  if (c.id === 'prologue') return PROLOGUE;
  if (c.id === 'ch1') return CH1;
  if (c.id === 'ch2') return CH2;
  if (c.id === 'ch3') return CH3;
  if (c.id === 'ch4') return CH4;
  if (c.id === 'ch5') return CH5;
  return c;
});
export const FINALE = SHELL_FINALE;
export const FINAL_REPORT = SHELL_FINAL_REPORT;
export const TIMELINE = SHELL_TIMELINE;
export const ENDINGS = SHELL_ENDINGS;
export function chapterOf(id) {
  return CHAPTERS.find((c) => c.id === id) || CHAPTERS[0];
}
