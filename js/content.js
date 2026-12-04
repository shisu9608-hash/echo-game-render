// ============================================================
//  内容层：房间、人物、证据、问答、章节
//  数据只描述"有什么"，判断逻辑在 logic.js 里。
// ============================================================
import { bodyLayer } from './body.js';

// 工具（目前没有，留接口）
// ---------------- 装备（角色专用工具） ----------------
// 每个角色三件，装备后左键作用在目标上
export const TOOLS = {
  // 侦探 · 福尔摩棍
  lockpick: {
    role: 'A',
    label: '撬锁片',
    glyph: '匙',
    desc: '对付抽屉、保险箱这类简易锁。',
  },
  recorder: {
    role: 'A',
    label: '记录仪',
    glyph: '录',
    desc: '把监控画面固定下来，便于比对时间。',
  },
  glass: {
    role: 'A',
    label: '放大镜',
    glyph: '镜',
    desc: '看文书上的涂改、压痕、笔迹。',
  },
  // 法医 · 华授
  reagent: {
    role: 'B',
    label: '显影剂',
    glyph: '显',
    desc: '在硬质表面提取指纹。',
  },
  uv: {
    role: 'B',
    label: '紫外灯',
    glyph: '紫',
    desc: '照出纤维、血迹、残留痕迹。',
  },
  scalpel: {
    role: 'B',
    label: '解剖刀',
    glyph: '刀',
    desc: '对遗体做进一步检查。',
  },
};

export const EVID = {
  ev_wound: {
    kind: 'trace',
    label: '后脑创口',
    desc: '后脑偏右一处凹陷性创口，边缘整齐，一次成型。',
  },
  ev_tod: {
    kind: 'trace',
    label: '死亡时间',
    desc: '尸斑背侧固定，尸温 32.1℃。死亡窗口 22:30–23:00。',
  },
  ev_hands: {
    kind: 'trace',
    label: '指甲内纤维',
    desc: '右手指甲缝内的深色织物纤维，指尖有擦伤。',
  },
  ev_livor: {
    kind: 'negative',
    label: '尸斑固定',
    desc: '尸斑集中在背侧，指压不褪。尸体没被移动过。',
  },
  ev_paperweight: {
    kind: 'object',
    label: '黄铜镇纸',
    desc: '桌角的黄铜镇纸，一角有暗红痕迹，位置被人动过。',
  },
  ev_paperweight_b: {
    kind: 'trace',
    label: '镇纸底部的压痕',
    desc: '镇纸底部有一圈新蹭出的铜亮，像是刚被人翻过面。',
  },
  ev_cam_lens: {
    kind: 'trace',
    label: '镜头上的擦痕',
    desc: '摄像头镜头边缘有一道被擦过的灰痕，方向朝着门内。',
  },
  ev_monitor_note: {
    kind: 'keyword',
    label: '屏幕上的远程窗口',
    desc: '显示器右下角残留着一个没关掉的远程桌面窗口，连接记录指向物业办公室。',
  },
  ev_remote_log: {
    kind: 'trace',
    label: '远程连接记录',
    desc: '昨晚 22:36 和 23:12，物业办公室那台旧主机连进过周维的电脑。',
  },
  ev_temple: {
    kind: 'trace',
    label: '左侧颞部淤血',
    desc: '左侧太阳穴上方有一块被头发盖住的淤血，头皮完整；和现场后脑创口不是同一处。',
  },
  ev_epidural: {
    kind: 'trace',
    label: '硬膜外血肿',
    desc: '颅内有大量硬膜外血肿，脑干受压。这一处才是致命伤。',
  },
  ev_postmortem: {
    kind: 'negative',
    label: '无生活反应',
    desc: '后脑创口边缘没有出血、凝血和生活反应，是死亡之后才形成的。',
  },
  ev_lucid: {
    kind: 'keyword',
    label: '清醒间期',
    desc: '21:20 的通话里他说话变慢、重复，但还能完整说句子。受伤后不是立刻死亡。',
  },
  ev_call_slur: {
    kind: 'trace',
    label: '通话里的拖音',
    desc: '会议电话的录音里，周维把同一句话说了两遍，尾音拖得很长。这不是醉酒。',
  },
  ev_voice: {
    kind: 'keyword',
    label: '22:20 的语音',
    desc: '语音听起来正常，但只是提前录好、定时发送的。不能证明 22:20 他还活着。',
  },
  ev_voice_log: {
    kind: 'trace',
    label: '语音发送记录',
    desc: '发送记录：21:35 录制，22:20 定时发送。收到语音不代表他当时还活着。',
  },
  ev_blood_trace: {
    kind: 'trace',
    label: '镇纸底部的血',
    desc: '镇纸底部只有接触性血迹，没有挥击形成的甩溅；它更像被放在那里。',
  },
  ev_print_residue: {
    kind: 'trace',
    label: '打印机残粉',
    desc: '出纸道里残留双面打印的碳粉，最后一页却没有取走。',
  },
  ev_cctv: {
    kind: 'object',
    label: '走廊摄像头',
    desc: '正对办公室门口，红灯亮着，一直在录。',
  },
  ev_patrol: {
    kind: 'keyword',
    label: '巡楼签到',
    desc: '老赵说 22:40 巡到三楼，签到本上有他的字。',
  },
  ev_clock: {
    kind: 'conflict',
    label: '机器时间总跑',
    desc: '老赵嘟囔了一句：这破录像机，时间总跑，每个月都得对一次。',
  },
  ev_delivery: {
    kind: 'object',
    label: '外卖单',
    desc: '桌上压着一张外卖单，骑手联，时间栏印着 22:47。',
  },
  ev_schedule: {
    kind: 'keyword',
    label: '白板排期',
    desc: '白板上写着当晚排期：22:00 补录，23:00 交付。',
  },
  ev_cup: {
    kind: 'trace',
    label: '咖啡杯',
    desc: '两只杯子。其中一只杯口有唇印，杯壁还是温的。',
  },
  ev_print_log: {
    kind: 'object',
    label: '打印记录',
    desc: '22:15 打印过一份十一页的文件，没有取件人登记。',
  },
  ev_alibi_g: {
    kind: 'keyword',
    label: '郭平的说法',
    desc: '「22:20 进会议室打电话，22:50 出来，走廊拍得到。」',
  },
  ev_alibi_l: {
    kind: 'keyword',
    label: '林知夏的说法',
    desc: '「十点五十我就走了，监控拍到我出门。」',
  },
  ev_alibi_t: {
    kind: 'keyword',
    label: '田甜的说法',
    desc: '「一整晚都在前台。前台也有监控。」',
  },
  ev_corridor: {
    kind: 'object',
    label: '走廊画面',
    desc: '22:20 到 22:50，会议室门口的走廊没有第二个人经过；22:50 有人从办公区方向出画。',
  },
  ev_stomach: {
    kind: 'trace',
    label: '胃内容物',
    desc: '胃里是半份炒饭，消化程度约四十分钟。',
  },
  ev_temp: {
    kind: 'trace',
    label: '尸温读数',
    desc: '尸温 32.1℃，尸僵已过肩。结合环境温度，死亡时间在报警前六到七小时。',
  },
  ev_gate: {
    kind: 'object',
    label: '门禁导出',
    desc: '当晚门禁导出：21:12 周维进楼，之后没有出楼记录。',
  },
  ev_call_log: {
    kind: 'object',
    label: '会议电话记录',
    desc: '会议室的外线电话：22:20 拨出，22:48 挂断，拨打方是郭平的手机。',
  },
  ev_booking: {
    kind: 'object',
    label: '会议室预定',
    desc: '当晚预定：郭平，22:15 到 23:00。',
  },
  ev_projector: {
    kind: 'trace',
    label: '投影连接记录',
    desc: '投影仪在 22:18 接入过一台笔记本，22:52 断开。',
  },
  ev_phone: {
    kind: 'object',
    label: '死者手机',
    desc: '最后一次解锁是 23:12，之后屏幕再没亮过。',
  },
  ev_evidence_log: {
    kind: 'object',
    label: '证物登记',
    desc: '镇纸是 08:20 封存的，封条完好的时间早于第一次尸检。',
  },
  ev_cloth: {
    kind: 'trace',
    label: '袖口咖啡渍',
    desc: '死者右袖口有一块干涸的咖啡渍，位置在肘内侧。',
  },
  ev_temp_log: {
    kind: 'trace',
    label: '冷藏柜温度记录',
    desc: '遗体 09:40 入柜，此前一直停在 26℃ 的办公室。',
  },
  ev_wall_clock: {
    kind: 'object',
    label: '墙上的钟',
    desc: '物业办公室的挂钟对着手机校过，是准的。',
  },
  ev_contract: {
    kind: 'object',
    label: '维保合同',
    desc: '物业与公司的合同：录像机三年没做过时间校准。',
  },
  ev_log: {
    kind: 'object',
    label: '巡检日志',
    desc: '物业的巡检日志：当晚 23:00 有一次楼层巡检，签的是老赵。',
  },
  ev_old_report: {
    kind: 'object',
    label: '内部通报',
    desc: '三年前的内部通报：事故车辆的行车记录被格式化过。',
  },
  ev_borrow_log: {
    kind: 'object',
    label: '借阅记录',
    desc: '那份卷宗三年前被借出过一次，借阅人一栏被涂掉了。',
  },
  ev_model_log: {
    kind: 'object',
    label: '数据接入记录',
    desc: '训练数据的接入记录里，有一批标注为「纪念项目」的音频。',
  },
  ev_tape: {
    kind: 'object',
    label: '备份磁带',
    desc: '一段三年前的语音备份，标签上写着一个日期。',
  },
  ev_deleted: {
    kind: 'object',
    label: '没删干净的信',
    desc: '旧电脑回收站里的一封残信：事故当天，数据就已经被拷走了。',
  },
  ev_maintain: {
    kind: 'object',
    label: '机房进出登记',
    desc: '机房的门禁登记：三年前那周，没有人进过机房。',
  },
  ev_confession: {
    kind: 'conflict',
    label: '当面对质',
    desc: '三条都顶了回去。她最后没有再开口。',
  },
  ev_cam_pos: {
    kind: 'object',
    label: '摄像头位置',
    desc: '走廊这枚只照走廊，办公室门内是死角。',
  },
  ev_scuff: {
    kind: 'trace',
    label: '地垫擦痕',
    desc: '门口地垫上有一道擦痕，方向是从室里往走廊。',
  },
  ev_bruise: {
    kind: 'trace',
    label: '前臂指压痕',
    desc: '右前臂内侧有四处指压痕，是被人抓住留下的。',
  },
  ev_kit: {
    kind: 'object',
    label: '器械使用记录',
    desc: '解剖器械的领用登记：第一把刀被人提前领走了。',
  },
  ev_cleaner: {
    kind: 'object',
    label: '清洁记录',
    desc: '清洁记录：23:40 有人领过拖把，签的名字是林知夏。',
  },
  ev_mop: {
    kind: 'trace',
    label: '拖把',
    desc: '拖把还是湿的，桶里的水是浑的。',
  },
  ev_visitor: {
    kind: 'object',
    label: '访客登记',
    desc: '昨晚的访客登记是空白的，一个外来人都没有。',
  },
  ev_reception_cam: {
    kind: 'object',
    label: '前台监控',
    desc: '前台的屏幕只照大堂，电梯口刚好在边缘。',
  },
  ev_elevator: {
    kind: 'object',
    label: '电梯运行记录',
    desc: '电梯 23:38 从 12 楼下行到 1 楼。',
  },
  ev_elevator_maint: {
    kind: 'object',
    label: '检修单',
    desc: '检修单写着：电梯时钟每天自动校时，误差不超过十秒。',
  },
  ev_coffee_log: {
    kind: 'object',
    label: '咖啡机记录',
    desc: '咖啡机 22:40 出过一杯，之后到早上都没有再出。',
  },
  ev_cup3: {
    kind: 'object',
    label: '杯子架',
    desc: '架子上少了一只杯子，位置留着印子。',
  },
  ev_fiber: {
    kind: 'trace',
    label: '纤维比对',
    desc: '死者指甲里的纤维，与一款深灰外套的材质一致。',
  },
  ev_reagent: {
    kind: 'object',
    label: '试剂领用',
    desc: '试剂领用登记：昨晚有人领过一份显影剂，签的名字不对。',
  },
  ev_copy: {
    kind: 'object',
    label: '复印记录',
    desc: '三年前那份报告被复印过两次，登记人是周维。',
  },
  ev_vault: {
    kind: 'object',
    label: '封存记录',
    desc: '尽调资料最后一次封存是三年前，之后没人开过柜。',
  },
  ev_ambition: {
    kind: 'keyword',
    label: '陈屿的位子',
    desc: '周维一死，技术负责人的位置就空出来了。',
  },
  ev_rec: {
    kind: 'object',
    label: '录像文件',
    desc: '走廊这一路的录像，从 20:00 到 08:00，没断过。',
  },
  ev_offset: {
    kind: 'conflict',
    label: '慢四十分钟',
    desc: '录像机内嵌时间比标准时间慢四十分钟。整盘带子都慢了。',
  },
  ev_gate_host: {
    kind: 'object',
    label: '门禁主机',
    desc: '门禁和监控接在同一台旧主机上，用的是同一个时钟。',
  },
  ev_shift: {
    kind: 'keyword',
    label: '交接班记录',
    desc: '老赵的巡楼签到用的是他自己手机的时间，和主机不是一个时间源。',
  },
  ev_crash_file: {
    kind: 'object',
    label: '三年前的卷宗',
    desc: '一起车祸的旧卷宗，死者姓华，二十四岁。',
  },
  ev_shen_sign: {
    kind: 'conflict',
    label: '联署签名',
    desc: '联署人一栏签着「华授」，复核人一栏签着「福尔摩棍」。',
  },
  ev_report: {
    kind: 'object',
    label: '尽调报告',
    desc: '报告写明：核心模型的训练数据来自「纪念项目」捐出的家属录音，同意书是伪造的。',
  },
  ev_voice: {
    kind: 'object',
    label: '语音样本',
    desc: '硬盘里的一段样本，来源标注是一个已故女孩的名字。',
  },
  ev_print: {
    kind: 'trace',
    label: '半枚指纹',
    desc: '镇纸铜面上提出来的一枚残缺指纹，纹线清晰。',
  },
  ev_print_match: {
    kind: 'conflict',
    label: '指纹比对',
    desc: '比对结果：这枚指纹属于林知夏。',
  },
  ev_safe: {
    kind: 'object',
    label: '保险箱',
    desc: '保险箱里只有一份名单，和一张折起来的便条。',
  },
  ev_motive: {
    kind: 'keyword',
    label: '报告末页',
    desc: '末页写着：建议在尽调前公开，以争取更高报价。',
  },
};

export const SUSPECTS = {
  laozhao: {
    name: '老赵',
    title: '夜班保安',
    intro: '五十五岁，在这栋楼干了九年。说话慢，问一句答一句。',
    topics: [
      {
        id: 'q_patrol',
        text: '昨晚你几点巡的楼？',
        answer: '十点四十，三楼到五楼，一圈二十分钟。签到本上写着呢。',
        grant: ['ev_patrol'],
        hint: '他连分钟都记得，说明签到本对他很重要。',
      },
      {
        id: 'q_call',
        text: '昨晚他给你打过电话吗？',
        answer: '二十一点二十左右，打过一个。声音有点慢，一句话说了两遍。我以为他喝了酒。',
        grant: ['ev_lucid'],
        hint: '说话变慢，但没有立刻死。',
      },
      {
        id: 'q_camera',
        text: '监控是一直开着的吗？',
        answer: '开着，二十四小时。不过那破机器时间总跑，每个月我都得对一次。',
        grant: ['ev_clock'],
        hint: '……时间总跑？',
      },
      {
        id: 'q_who',
        text: '昨晚楼里还有谁？',
        answer: '郭总、小林、田甜，还有我。就四个。',
        hint: '四个人。',
      },
      {
        id: 'q_door',
        text: '他办公室的门锁了吗？',
        answer: '没锁。他从来不锁，说锁了自己都嫌麻烦。',
        hint: '门没锁，那进出就不需要钥匙。',
      },
      {
        id: 'q_remote',
        text: '昨晚有人远程连过他的电脑吗？',
        answer: '物业那台旧主机半夜连过两次。我看见了，没敢问。',
        grant: ['ev_remote_log'],
        requires: (w, p) => !!p.inv.ev_monitor_note,
        hint: '物业办公室。',
      },
      {
        id: 'q_grandson',
        text: '你孙子多大了？',
        answer: '七岁。耳朵不好，要换助听器，一副两万多。',
        hint: '两万多。',
      },
      {
        id: 'q_machine',
        ch: 'ch3',
        text: '这台机器为什么时间会跑？',
        answer: '年头长了。主板上的电池不行了，一断电就归零，我每个月手动对一次。',
        grant: ['ev_shift'],
        hint: '手动对一次——上次对是什么时候？',
      },
      {
        id: 'q_last_sync',
        ch: 'ch3',
        text: '上次对时间是哪天？',
        answer: '上周一。之后没人动过。',
        hint: '之后没人动过。',
      },
      {
        id: 'q_patrol2',
        ch: 'ch3',
        text: '23:00 那次巡检，你上到几楼？',
        requires: (w, p) => !!p.inv['ev_log'],
        locked: '你还没看过物业的巡检台账。',
        answer: '四楼。周维那层我没进去，门关着。',
        hint: '门关着。',
      },
      {
        id: 'q_saw',
        text: '走廊里你看见什么没有？',
        answer: '灯亮着。没人。',
        hint: '灯亮着。',
      },
      {
        id: 'q_offset',
        ch: 'ch3',
        text: '机器慢了四十分钟，你知道吗？',
        requires: (w, p) => !!p.inv['ev_offset'],
        locked: '你还没校验过那台机器。',
        answer: '……知道它慢，不知道慢这么多。我每个月对一次表，对了三年。',
        hint: '对了三年。',
      },
      {
        id: 'q_first',
        text: '第一个到现场的是谁？',
        answer: '保洁。她尖叫，我跟着上去的。',
        hint: '保洁先到。',
      },
      {
        id: 'q_door',
        text: '门是开着的吗？',
        answer: '虚掩着。我推开的。当时还有暖气，一开门一股热。',
        hint: '一股热。',
      },
    ],
  },
  guoping: {
    name: '郭平',
    title: 'CEO',
    intro: '四十四岁，说话快，习惯先给结论。',
    topics: [
      {
        id: 'q_where',
        text: '昨晚你在哪？',
        answer: '会议室。十点二十进去打电话，十点五十出来。走廊有监控，你去调。',
        grant: ['ev_alibi_g'],
        hint: '他主动让人去查监控，说明他不怕查。',
      },
      {
        id: 'q_call',
        text: '那通电话打给谁？',
        answer: '投资人。收购的事，周维一直拖着不签。',
        hint: '拖。',
      },
      {
        id: 'q_last',
        text: '最后一次见到周维是什么时候？',
        answer: '晚饭前。他说要补录一段东西，让我别去打扰。',
        hint: '补录。',
      },
      {
        id: 'q_daughter',
        text: '你女儿快回来了吧？',
        answer: '下个月。她说想进公司实习，我没让。这里现在这样，进来干什么。',
        hint: '他没说实话。',
      },
      {
        id: 'q_golf',
        text: '还打高尔夫？',
        answer: '一周一次。医生说我胆固醇高，让我多走走路。',
        hint: '他最近手很紧。',
      },
      {
        id: 'q_report',
        text: '公司最近有什么麻烦？',
        answer: '尽调要进场了，数据来源那块……有点旧账。周维说他自己处理。',
        hint: '数据来源。',
      },
      {
        id: 'q_after',
        ch: 'ch1',
        text: '预定到 23:00，为什么 22:50 就出来了？',
        requires: (w, p) => !!p.inv['ev_booking'],
        locked: '你还不知道他订到几点。',
        answer: '电话打完了。剩下的是他们两个人的事，跟我没关系。',
        hint: '他们两个人。',
      },
      {
        id: 'q_confront',
        ch: 'ch5',
        text: '报告，你早就知道吧。',
        answer: '……知道。他要拿它抬价，我拦不住。',
        hint: '他要拿它抬价。',
      },
      {
        id: 'q_deal',
        ch: 'ch5',
        text: '收购还签得成吗？',
        answer: '签不签得成，现在不是我说了算。',
        hint: '不是我说了算。',
      },
      {
        id: 'q_price',
        ch: 'ch1',
        text: '三十八分钟的电话，谈的是价格？',
        requires: (w, p) => !!p.inv['ev_call_log'],
        locked: '你还不知道那通电话打了多久。',
        answer: '他要百分之十的溢价。我说做不了主，他就把电话挂了。',
        hint: '他要溢价，程屿在压。',
      },
      {
        id: 'q_laptop',
        ch: 'ch1',
        text: '投影仪 22:18 连过一台笔记本，是你的吗？',
        requires: (w, p) => !!p.inv['ev_projector'],
        locked: '你还没查过投影仪。',
        answer: '是我的。我拿它过了一遍报表。',
        hint: '报表。',
      },
      {
        id: 'q_gave',
        ch: 'ch5',
        text: '报告是你交给她的？',
        requires: (w, p) => !!p.inv['ev_report'],
        locked: '你手上还没有那份报告。',
        answer: '……我只说了一句。说数据那块有点旧账，让她自己看着办。',
        hint: '让她自己看着办。',
      },
      {
        id: 'q_family',
        text: '他家里还有什么人？',
        answer: '没有。父母都走了，也没结婚。',
        hint: '没有。',
      },
      {
        id: 'q_call_police',
        text: '警是你报的？',
        answer: '不是我。保洁报的。我八点二十才到。',
        hint: '八点二十。',
      },
    ],
  },
  linzhixia: {
    name: '林知夏',
    title: '算法工程师',
    intro: '二十七岁，眼下有很重的青色，回答问题很短。',
    topics: [
      {
        id: 'q_leave',
        text: '你昨晚几点走的？',
        answer: '十点五十。监控拍到我出门。',
        grant: ['ev_alibi_l'],
        hint: '她把时间说得太准了。',
      },
      {
        id: 'q_work',
        text: '昨晚在做什么？',
        answer: '白板上写着。补录第七段，二十三点交付。',
        grant: ['ev_schedule'],
        hint: '排期是她自己写的。',
      },
      {
        id: 'q_coffee',
        text: '咖啡台上有两只杯子。',
        answer: '我喝了一杯。另一只……不知道是谁的。',
        hint: '她停顿了一下。',
      },
      {
        id: 'q_zhou',
        text: '你和周维关系怎么样？',
        answer: '他是我老板。没了。',
        hint: '没了。',
      },
      {
        id: 'q_plant',
        text: '你桌上那盆绿萝还活着吗？',
        answer: '黄了两片叶子。空调太干，我总忘了浇水。',
        hint: '她每天凌晨都会醒。',
      },
      {
        id: 'q_sleep',
        text: '你脸色很差。',
        answer: '老毛病。三点醒，醒了就睡不着，只能录点声音。',
        hint: '三点。',
      },
      {
        id: 'q_cup2',
        ch: 'ch1',
        text: '那只只喝了三分之一的杯子，是你的吗？',
        requires: (w, p) => !!p.inv['ev_cup'],
        locked: '你还没看过那两只杯子。',
        answer: '……不是。我喝完了。',
        hint: '她改口了。',
      },
      {
        id: 'q_start',
        text: '补录是从几点开始的？',
        answer: '八点。一直到我走。',
        hint: '八点到十点五十。',
      },
      {
        id: 'q_seventh',
        text: '第七段是什么内容？',
        requires: (w, p) => !!p.inv['ev_voice'],
        locked: '你还不知道那些样本是什么。',
        answer: '一段捐赠人录的话。家属签过字的。',
        hint: '家属签过字——可她没签。',
      },
      {
        id: 'q_1130',
        ch: 'ch5',
        text: '十一点半，你在哪？',
        answer: '电梯口。',
        hint: '电梯口。',
      },
      {
        id: 'q_report',
        ch: 'ch5',
        text: '报告一公开，你就完了。',
        requires: (w, p) => !!p.inv['ev_report'],
        locked: '你手上还没有那份报告。',
        answer: '……所以我先来找他了。',
        hint: '所以她先来找他了。',
      },
      {
        id: 'q_why_now',
        text: '为什么是昨天？',
        answer: '昨天尽调进场。再晚一天，报告就进他们的邮箱了。',
        hint: '再晚一天。',
      },
      {
        id: 'q_fear',
        text: '你怕什么？',
        answer: '怕我三年的东西白做。',
        hint: '白做。',
      },
    ],
  },
  sulin: {
    name: '苏琳',
    title: '法医助理',
    intro: '二十六岁，说话很快，手套一直没摘。',
    topics: [
      {
        id: 'q_log',
        text: '送检记录给我看一下。',
        answer: '遗体九点四十入柜。之前一直停在他办公室，空调开着。',
        grant: ['ev_temp_log'],
        hint: '空调开着——尸温不能按标准算。',
      },
      {
        id: 'q_who',
        text: '还有谁碰过遗体？',
        answer: '只有我。家属没来，公司那边也没人来。',
        hint: '没人来过。',
      },
      {
        id: 'q_coffee',
        text: '你平时喝这么多咖啡？',
        answer: '离婚以后就靠这个。一天四杯，省得晚上睡太早。',
        hint: '她一个人住。',
      },
      {
        id: 'q_run',
        text: '还跑步吗？',
        answer: '跑。膝盖不行了，现在只能跑三公里。',
        hint: '三公里。',
      },
      {
        id: 'q_wound',
        text: '创口你怎么看？',
        answer: '一次成型，没有试探伤。下手的人不犹豫。',
        hint: '不犹豫。',
      },
      {
        id: 'q_odd',
        text: '有什么不对劲的？',
        answer: '他的袖口有咖啡渍。可他桌上那只杯子，是干净的。',
        hint: '杯子是干净的。',
      },
      {
        id: 'q_2312',
        text: '23:12 手机还亮过，你信吗？',
        requires: (w, p) => !!p.inv['ev_phone'],
        locked: '你还没拿到他的手机。',
        answer: '信。那时候人可能还活着。',
        hint: '那时候可能还活着。',
      },
      {
        id: 'q_family',
        text: '家属真的一个都没来？',
        answer: '一个都没有。打了两通电话，都没人接。',
        hint: '没人接。',
      },
      {
        id: 'q_coffee2',
        text: '袖口那块咖啡渍，说明什么？',
        requires: (w, p) => !!p.inv['ev_cloth'],
        locked: '你还没看过死者的衣物。',
        answer: '说明有人在他旁边泼了东西，或者他自己撞翻了杯子。',
        hint: '旁边有人。',
      },
      {
        id: 'q_why26',
        text: '空调为什么开一夜？',
        answer: '周维怕冷。他一向开到 26℃。保洁说进屋一股热。',
        hint: '26℃。',
      },
    ],
  },
  tiantian: {
    name: '田甜',
    title: '行政主管',
    intro: '三十一岁，手里一直捏着一串钥匙。',
    topics: [
      {
        id: 'q_where',
        text: '昨晚你在哪？',
        answer: '前台。一整晚。前台也有监控，你可以自己看。',
        grant: ['ev_alibi_t'],
        hint: '她说得很顺，像是准备过。',
      },
      {
        id: 'q_gate',
        text: '门禁是谁在管？',
        answer: '行政发卡，记录存在物业那台老机器上。那机器时间一直是歪的。',
        hint: '时间一直是歪的。',
      },
      {
        id: 'q_odd',
        text: '昨晚有什么不对劲的？',
        answer: '十一点多，有人从茶水间那边绕过来，脚步很轻。我没看清脸。',
        hint: '十一点多。',
      },
      {
        id: 'q_zhou',
        text: '周维这个人怎么样？',
        answer: '记性好得吓人。谁欠他什么，他都记得。',
        hint: '谁欠他什么。',
      },
      {
        id: 'q_voice',
        text: '22:20 那条语音，你听出什么了吗？',
        answer: '声音挺正常的。他说第二天把合同带给我，让我别忘。',
        grant: ['ev_voice'],
        hint: '声音正常，但不代表当时还活着。',
      },
      {
        id: 'q_wedding',
        text: '婚礼准备得怎么样了？',
        answer: '酒店定了，请柬还没发。他答应过要来的。',
        hint: '她没说实话。',
      },
      {
        id: 'q_dir',
        ch: 'ch1',
        text: '走廊里那个人往哪边走？',
        requires: (w, p) => !!p.inv['ev_corridor'],
        locked: '你还没看过走廊的画面。',
        answer: '往电梯那边。穿深色的衣服，没回头。',
        hint: '电梯那边，不是大门。',
      },
      {
        id: 'q_keys',
        ch: 'ch1',
        text: '钥匙和门禁卡，谁都能借吗？',
        requires: (w, p) => !!p.inv['ev_gate_host'],
        locked: '你还没查过门禁是谁在管。',
        answer: '登记就行。昨晚没人来借。',
        hint: '没人来借。',
      },
      {
        id: 'q_eleven',
        text: '十一点之后，谁从电梯出来过？',
        requires: (w, p) => !!p.inv['ev_corridor'],
        locked: '你还没看过走廊的画面。',
        answer: '我没看见。我一直在前台，前台也有监控。',
        hint: '她重复了一遍这句话。',
      },
      {
        id: 'q_deal',
        text: '周维对你怎么样？',
        answer: '他答应年底给我调岗。',
        hint: '调岗。',
      },
      {
        id: 'q_visitor2',
        text: '昨晚真有外人来？',
        answer: '没有。登记本你也看过了。',
        hint: '登记本是空的。',
      },
      {
        id: 'q_boss',
        text: '郭平那晚几点到？',
        answer: '八点二十。我给他开的门。',
        hint: '八点二十。',
      },
    ],
  },
  chenyu: {
    name: '陈屿',
    title: '技术负责人',
    intro: '三十四岁，站得很直，眼睛一直看着你身后。',
    topics: [
      {
        id: 'q_role',
        text: '技术这块归你管？',
        answer: '归我。周维走了，位置空着。',
        hint: '位置空着。',
      },
      {
        id: 'q_where',
        text: '昨晚你在哪？',
        answer: '机房。改模型，改到凌晨。',
        hint: '机房。',
      },
      {
        id: 'q_rel',
        text: '你和周维关系怎么样？',
        answer: '他压了我三年。每一次评审，他都说再等等。',
        hint: '再等等。',
      },
      {
        id: 'q_train',
        text: '你桌上那列小火车？',
        answer: '模型。跑一圈十二分钟，比公司这些破机器准。',
        hint: '十二分钟。',
      },
      {
        id: 'q_brother',
        text: '三年前的事，你还记得吗？',
        answer: '记得。电池起火，我弟弟在里面。公司赔了钱，签了字。',
        hint: '他签了字。',
      },
      {
        id: 'q_report',
        text: '那份报告，你看过？',
        requires: (w, p) => !!p.inv['ev_report'],
        locked: '你手上还没有那份报告。',
        answer: '看过。我劝他别碰。他说这是最后一次抬价。',
        hint: '最后一次抬价。',
      },
      {
        id: 'q_name',
        ch: 'ch5',
        text: '名单上有你的名字。',
        requires: (w, p) => !!p.inv['ev_safe'],
        locked: '你还没看过保险箱里的名单。',
        answer: '……那是离职补偿的名单。我签过字。',
        hint: '他也签过。',
      },
    ],
  },
};

// ---------------- 房间 ----------------
export const ROOMS = {
  office: {
    name: '周维办公室',
    scene: 'office',
    spots: { A: { x: 60, y: 90 }, B: { x: 72, y: 92 }, npc: { x: 88, y: 89 } },
    npcs: [{ slot: 'S', id: 'laozhao', name: '老赵', spot: { x: 88, y: 89 } }],
    props: () => `
      <div class="obj o-door hot" data-h="door"><span class="tag">门</span></div>
      <div class="obj o-chair"><div class="ch-back"></div><div class="ch-seat"></div></div>
      <div class="obj o-desk"><div class="d-top"></div><div class="d-apron"></div><div class="d-leg l"></div><div class="d-leg r"></div><div class="d-kb"></div></div>
      <div class="obj o-body hot" data-h="body">${bodyLayer()}<span class="tag">尸体</span></div>
      <div class="obj o-monitor hot" data-h="monitor"><div class="m-screen"></div><div class="m-stand"></div><span class="tag">显示器</span></div>
      <div class="obj o-paper hot" data-h="paperweight"><div class="p-block"></div><span class="tag">镇纸</span></div>
      <div class="obj o-bin hot" data-h="bin"><div class="b-body"></div><span class="tag">垃圾桶</span></div>
      <div class="obj o-cam hot" data-h="camera"><div class="c-body"><div class="c-lens"></div><div class="c-led"></div></div><span class="tag">摄像头</span></div>
    `,
    hotspots: {
      body: {
        label: '尸体',
        spot: { x: 30, y: 90 },
        exam: 'body',
        look: (w, p) => ({
          title: '周维的尸体',
          text:
            p.role === 'B'
              ? '侧卧，头朝门口。后脑有创口，血已凝固，身下有一滩。'
              : '侧卧，头朝门口，后脑有血。现场未被移动。',
          tip: p.role === 'B' ? '可分区验尸。' : '需法医验尸。',
        }),
      },
      paperweight: {
        label: '镇纸',
        spot: { x: 66, y: 90 },
        look: () => ({
          title: '黄铜镇纸',
          text: '实心黄铜。一角有暗红痕迹，摆放位置与桌面其余物品的落灰不符——被挪动过。',
          tip: '可取。',
        }),
        take: { id: 'ev_paperweight', role: 'A', msg: '镇纸已装入证物袋。', deny: '超出你的处置权限。', alt: { id: 'ev_paperweight_b', role: 'B', msg: '镇纸底部的压痕已记录。' } },
        use: {
          tool: 'reagent',
          ev: 'ev_blood_trace',
          text: '显影剂喷在镇纸底部：只有接触性血迹，没有挥击甩溅。它更像是被人放在尸体旁边。',
        },
        vanish: false,
      },
      monitor: {
        label: '显示器',
        spot: { x: 60, y: 90 },
        look: () => ({
          title: '显示器',
          text: '屏幕亮着，停在一个文档界面。右下角压着一行小字：回声科技 · 内部资料。',
        }),
        use: {
          tool: 'glass',
          ev: 'ev_monitor_note',
          text: '放大镜照出屏幕右下角还有一个没关掉的远程桌面窗口，连接记录指向物业办公室。',
        },
      },
      bin: {
        label: '垃圾桶',
        spot: { x: 80, y: 91 },
        look: () => ({
          title: '垃圾桶',
          text: '空的。内壁干净，无异味。',
        }),
      },
      door: {
        label: '去走廊',
        spot: { x: 12, y: 90 },
        goto: 'corridor',
        look: () => ({
          title: '门',
          text: '普通的木门，没锁，从外面一拧就开。门框上没有任何撬痕。',
        }),
      },
      camera: {
        label: '摄像头',
        spot: { x: 84, y: 90 },
        look: () => ({
          title: '摄像头',
          text: '正对门口，红灯常亮。拍摄范围仅限走廊，不含室内。',
          tip: '需调阅监控。',
        }),
        take: { id: 'ev_cctv', role: 'A', msg: '已记录摄像头的位置与朝向。', deny: '需调阅权限。' },
        use: {
          tool: 'recorder',
          text: '记录仪对准机身标签：型号、序列号、出厂日期——这台机器不新了。',
        },
      },
    },
  },
};

// ---------------- 章节 ----------------
// ---------------- 序章 · 走廊 ----------------
ROOMS.corridor = {
  name: '走廊',
  scene: 'corridor',
  spots: { A: { x: 38, y: 91 }, B: { x: 52, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj g-cam hot" data-h="camera"><div class="gc-body"><div class="gc-lens"></div><div class="gc-led"></div></div><span class="tag">摄像头</span></div>
    <div class="obj g-pantry hot" data-h="pantry"><div class="gp-body"></div><span class="tag">茶水间</span></div>
    <div class="obj g-mat hot" data-h="mat"><div class="gm-body"></div><span class="tag">门口地垫</span></div>
    <div class="obj g-fire"><div class="gf-body"></div></div>
    <div class="obj g-door hot" data-h="back"><span class="tag">回办公室</span></div>
  `,
  hotspots: {
    camera: {
      label: '摄像头',
      spot: { x: 40, y: 88 },
      look: () => ({ title: '摄像头', text: '一枚半球机装在拐角，正对着走廊。' }),
      take: { id: 'ev_cam_pos', role: 'A', msg: '只照走廊，门内是死角。', deny: '需调阅权限。', alt: { id: 'ev_cam_lens', role: 'B', msg: '镜头上的擦痕已记录。' } },
    },
    mat: {
      label: '门口地垫',
      spot: { x: 30, y: 90 },
      look: () => ({ title: '门口地垫', text: '一块深色地垫，边角有摩擦的痕迹。' }),
      take: { id: 'ev_scuff', role: 'B', msg: '擦痕方向是从室里往走廊，不是往里。', deny: '需取证权限。' },
    },
    pantry: {
      label: '去茶水间',
      spot: { x: 70, y: 90 },
      goto: 'pantry',
      look: () => ({ title: '茶水间', text: '灯还亮着，台面上摆着两只没洗的杯子。' }),
    },
    back: {
      label: '回办公室',
      spot: { x: 10, y: 90 },
      goto: 'office',
      look: () => ({ title: '门', text: '回办公室。' }),
    },
  },
};

// ---------------- 第一章 ----------------
ROOMS.floor = {
  name: '办公区',
  scene: 'floor',
  spots: { A: { x: 40, y: 91 }, B: { x: 52, y: 93 } },
  npcs: [
    { slot: 'N1', id: 'guoping', name: '郭平', spot: { x: 32, y: 86 } },
    { slot: 'N2', id: 'linzhixia', name: '林知夏', spot: { x: 66, y: 88 } },
    { slot: 'N3', id: 'tiantian', name: '田甜', spot: { x: 12, y: 90 } },
    { slot: 'S', id: 'laozhao', name: '老赵', spot: { x: 90, y: 89 } },
  ],
  props: () => `
    <div class="obj f-window"><div class="fw-glass"></div></div>
    <div class="obj f-board hot" data-h="board"><div class="fb-face"></div><span class="tag">白板</span></div>
    <div class="obj f-row"><div class="fr-top"></div><div class="fr-leg l"></div><div class="fr-leg r"></div></div>
    <div class="obj f-mon"><div class="fm-screen"></div></div>
    <div class="obj f-coffee hot" data-h="coffee"><div class="fc-body"></div><span class="tag">咖啡台</span></div>
    <div class="obj f-printer hot" data-h="printer"><div class="fp-body"></div><span class="tag">打印机</span></div>
    <div class="obj f-cctv hot" data-h="cctv"><div class="fv-body"></div><span class="tag">监控屏</span></div>
    <div class="obj f-door hot" data-h="door"><span class="tag">去会议室</span></div>
    <div class="obj f-door2 hot" data-h="door2"><span class="tag">前台</span></div>
    <div class="obj f-door3 hot" data-h="pantry"><span class="tag">去茶水间</span></div>
  `,
  hotspots: {
    board: {
      label: '白板',
      spot: { x: 44, y: 88 },
      look: () => ({ title: '白板', text: '昨晚的排期写在上面：22:00 补录第七段，23:00 交付。字迹很赶。' }),
      take: { id: 'ev_schedule', role: 'B', msg: '已记录白板上的排期。', deny: '需要取证权限。' },
      use: {
        tool: 'glass',
        text: '放大看笔迹：「23:00 交付」那一行是后补的，墨色比上面深。',
      },
    },
    monitor: {
      label: '显示器',
      spot: { x: 58, y: 90 },
      look: () => ({ title: '显示器', text: '屏幕锁着。桌面上摆着两只咖啡杯。' }),
    },
    coffee: {
      label: '咖啡台',
      spot: { x: 74, y: 90 },
      look: () => ({ title: '咖啡台', text: '两只杯子。一只喝完了，另一只只喝了三分之一。' }),
      take: { id: 'ev_cup', role: 'B', msg: '两只杯子已取样。', deny: '需要取证权限。' },
    },
    printer: {
      label: '打印机',
      spot: { x: 82, y: 91 },
      look: () => ({ title: '打印机', text: '出纸口还是空的，机器却停在待机状态。' }),
      take: { id: 'ev_print_log', role: 'B', msg: '打印记录已导出：22:15，十一页。', deny: '需要取证权限。' },
      use: {
        tool: 'uv',
        ev: 'ev_print_residue',
        text: '紫外灯照出纸道里的残粉：最后一份是双面打印，有人印了正反两版。',
      },
    },
    cctv: {
      label: '监控屏',
      spot: { x: 46, y: 88 },
      look: () => ({ title: '监控屏', text: '走廊这一路的画面还留着，时间轴能拖。' }),
      take: { id: 'ev_corridor', role: 'A', msg: '已截取走廊画面。', deny: '需调阅权限。' },
    },
    pantry: {
      label: '去茶水间',
      spot: { x: 64, y: 90 },
      goto: 'pantry',
      look: () => ({ title: '茶水间', text: '茶水间在走廊尽头，灯一直亮着。' }),
    },
    door2: {
      label: '去前台',
      spot: { x: 94, y: 90 },
      goto: 'reception',
      look: () => ({ title: '门', text: '前台在大堂。' }),
    },
    door: {
      label: '去会议室',
      spot: { x: 8, y: 90 },
      goto: 'meeting',
      look: () => ({ title: '门', text: '通往走廊，会议室在斜对面。' }),
    },
  },
};

// ---------------- 第一章 · 会议室 ----------------
ROOMS.meeting = {
  name: '会议室',
  scene: 'meeting',
  spots: { A: { x: 40, y: 92 }, B: { x: 52, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj mt2-window"><div class="mw-frame"></div><div class="mw-glass"></div></div>
    <div class="obj mt2-screen hot" data-h="projector">
      <div class="ms-stand"></div><div class="ms-face"></div>
      <span class="tag">投影幕</span>
    </div>
    <div class="obj mt2-table">
      <div class="mtt-top"></div><div class="mtt-apron"></div>
      <div class="mtt-leg l"></div><div class="mtt-leg r"></div>
      <div class="mtt-paper"></div><div class="mtt-cup"></div>
    </div>
    <div class="obj mt2-chair l"><div class="mc-back"></div><div class="mc-seat"></div><div class="mc-post"></div></div>
    <div class="obj mt2-chair r"><div class="mc-back"></div><div class="mc-seat"></div><div class="mc-post"></div></div>
    <div class="obj mt2-phone hot" data-h="phone"><div class="mp-body"></div><div class="mp-handset"></div><span class="tag">会议电话</span></div>
    <div class="obj mt2-book hot" data-h="booking"><div class="mb2-face"></div><span class="tag">预定屏</span></div>
    <div class="obj mt2-door hot" data-h="back"><span class="tag">回办公区</span></div>
  `,
  hotspots: {
    projector: {
      label: '投影幕',
      spot: { x: 42, y: 90 },
      look: () => ({ title: '投影幕', text: '幕布降着，投影仪还在待机。机器里存着连接记录。' }),
      take: { id: 'ev_projector', role: 'B', msg: '投影仪 22:18 接入过一台笔记本，22:52 断开。', deny: '需技术提取。' },
    },
    phone: {
      label: '会议电话',
      spot: { x: 56, y: 90 },
      look: () => ({ title: '会议电话', text: '一台会议用的座机，通话记录还能翻。' }),
      take: { id: 'ev_call_log', role: 'A', msg: '22:20 拨出，22:48 挂断，拨打方是郭平的手机。', deny: '需调阅权限。' },
      use: {
        tool: 'recorder',
        ev: ['ev_call_slur', 'ev_voice_log'],
        text: '记录仪接上会议电话，回放 21:20 的通话，又翻到一条发送记录：21:35 录制，22:20 定时发送。',
      },
    },
    booking: {
      label: '预定屏',
      spot: { x: 84, y: 90 },
      look: () => ({ title: '预定屏', text: '门边的电子屏，还停在昨晚那一页。' }),
      take: { id: 'ev_booking', role: 'A', msg: '当晚预定：郭平，22:15 到 23:00。', deny: '需调阅权限。' },
    },
    back: {
      label: '回办公区',
      spot: { x: 10, y: 90 },
      goto: 'floor',
      look: () => ({ title: '门', text: '回办公区。' }),
    },
  },
};

// ---------------- 第一章 · 前台 ----------------
ROOMS.reception = {
  name: '前台',
  scene: 'reception',
  spots: { A: { x: 38, y: 91 }, B: { x: 52, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj fr-desk"><div class="fd-top"></div><div class="fd-front"></div></div>
    <div class="obj fr-book hot" data-h="visitor"><div class="fb2-body"></div><span class="tag">访客登记</span></div>
    <div class="obj fr-mon hot" data-h="cam"><div class="fm2-body"></div><span class="tag">前台监控</span></div>
    <div class="obj fr-lift"><div class="fl-body"></div></div>
    <div class="obj fr-door hot" data-h="back"><span class="tag">回办公区</span></div>
  `,
  hotspots: {
    visitor: {
      label: '访客登记',
      spot: { x: 40, y: 90 },
      look: () => ({ title: '访客登记', text: '一本登记簿，最后一页停在三天前。' }),
      take: { id: 'ev_visitor', role: 'A', msg: '昨晚没有一个外来访客。', deny: '需调阅权限。' },
    },
    cam: {
      label: '前台监控',
      spot: { x: 60, y: 90 },
      look: () => ({ title: '前台监控', text: '一台小显示器，画面是大堂的角落。' }),
      take: { id: 'ev_reception_cam', role: 'B', msg: '只照大堂，电梯口在画面边缘。', deny: '需技术提取。' },
    },
    back: {
      label: '回办公区',
      spot: { x: 10, y: 90 },
      goto: 'floor',
      look: () => ({ title: '门', text: '回办公区。' }),
    },
  },
};

// ---------------- 第一章 · 茶水间 ----------------
ROOMS.pantry = {
  name: '茶水间',
  scene: 'pantry',
  spots: { A: { x: 38, y: 91 }, B: { x: 52, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj pn-counter"><div class="pc-top"></div><div class="pc-front"></div></div>
    <div class="obj pn-machine hot" data-h="machine">
      <div class="pm-body"></div><div class="pm-head"></div><div class="pm-tray"></div><div class="pm-cup"></div>
      <span class="tag">咖啡机</span>
    </div>
    <div class="obj pn-shelf hot" data-h="cup">
      <div class="ps-frame"></div>
      <div class="ps-cups"><i></i><i></i><i></i><i></i></div>
      <span class="tag">杯子架</span>
    </div>
    <div class="obj pn-fridge"><div class="pf-body"></div><div class="pf-handle"></div><div class="pf-seam"></div></div>
    <div class="obj pn-door hot" data-h="back"><span class="tag">门</span></div>
  `,
  hotspots: {
    machine: {
      label: '咖啡机',
      spot: { x: 40, y: 90 },
      look: () => ({ title: '咖啡机', text: '一台按键式的旧机器，会记出杯数。' }),
      take: { id: 'ev_coffee_log', role: 'A', msg: '22:40 出过一杯，之后到早上都没有再出。', deny: '需调阅权限。' },
    },
    cup: {
      label: '杯子架',
      spot: { x: 62, y: 90 },
      look: () => ({ title: '杯子架', text: '一排一模一样的杯子，中间空了一个位。' }),
      take: { id: 'ev_cup3', role: 'B', msg: '少了一只杯子，位置还留着印子。', deny: '需取证权限。' },
    },
    back: {
      label: '门',
      spot: { x: 10, y: 90 },
      goto: (w) => (w.chapter === 'ch1' ? 'floor' : 'corridor'),
      look: (w) => ({ title: '门', text: w.chapter === 'ch1' ? '回办公区。' : '回走廊。' }),
    },
  },
};

// ---------------- 第二章 ----------------
ROOMS.morgue = {
  name: '法医室',
  scene: 'morgue',
  spots: { A: { x: 36, y: 90 }, B: { x: 50, y: 92 } },
  npcs: [{ slot: 'N3', id: 'sulin', name: '苏琳', spot: { x: 70, y: 89 } }],
  props: () => `
    <div class="obj m-table"><div class="mt-top"></div><div class="mt-base"></div></div>
    <div class="obj m-body hot" data-h="body">${bodyLayer()}<span class="tag">尸体</span></div>
    <div class="obj m-lamp"><div class="ml-arm"></div><div class="ml-head"></div></div>
    <div class="obj m-tray hot" data-h="tray"><div class="mtr-body"></div><span class="tag">器械台</span></div>
    <div class="obj m-notes hot" data-h="notes"><div class="mn-body"></div><span class="tag">记录板</span></div>
    <div class="obj m-bag hot" data-h="delivery"><div class="mb-body"></div><span class="tag">外卖袋</span></div>
    <div class="obj m-gate hot" data-h="gate"><div class="mg-body"></div><span class="tag">门禁记录</span></div>
    <div class="obj m-door hot" data-h="door"><span class="tag">去证物间</span></div>
    <div class="obj m-door2 hot" data-h="door2"><span class="tag">解剖间</span></div>
  `,
  hotspots: {
    body: {
      label: '尸体',
      spot: { x: 56, y: 88 },
      look: (w, p) => ({
        title: '周维的尸体',
        text: p.role === 'B' ? '已经开胸。胃还没取。' : '盖着布，只露出头和手。',
        tip: p.role === 'B' ? '可取胃内容物。' : '需法医操作。',
      }),
      take: {
        id: ['ev_stomach', 'ev_temp'],
        role: 'B',
        msg: '胃内容物：半份炒饭，消化约四十分钟。尸温 32.1℃。',
        deny: '需法医操作。',
      },
    },
    tray: {
      label: '器械台',
      spot: { x: 40, y: 90 },
      look: () => ({ title: '器械台', text: '器械按顺序摆好，用过的那把已经洗了。' }),
    },
    notes: {
      label: '记录板',
      spot: { x: 22, y: 89 },
      judge: 'tod',
      look: () => ({
        title: '记录板',
        text: '第一行写着：现场空调开了一夜，26℃。下面两行，是两个对不上的数。',
      }),
    },
    delivery: {
      label: '外卖袋',
      spot: { x: 80, y: 90 },
      look: () => ({ title: '外卖袋', text: '现场带回来的袋子，油渍还在。单据压在袋底。' }),
      take: { id: 'ev_delivery', role: 'A', msg: '外卖单已作为物证登记：22:47。', deny: '需登记权限。' },
      vanish: true,
    },
    gate: {
      label: '门禁记录',
      spot: { x: 84, y: 90 },
      look: () => ({ title: '门禁记录', text: '物业传过来的打印件，只印了当晚。' }),
      take: { id: 'ev_gate', role: 'A', msg: '门禁记录已调取。', deny: '需调阅权限。' },
    },
    door2: {
      label: '去解剖间',
      spot: { x: 90, y: 90 },
      goto: 'dissect',
      look: () => ({ title: '门', text: '里间是解剖间。' }),
    },
    door: {
      label: '去证物间',
      spot: { x: 8, y: 90 },
      goto: 'property',
      look: () => ({ title: '门', text: '隔壁是证物间。' }),
    },
  },
};

// ---------------- 第二章 · 证物间 ----------------
ROOMS.property = {
  name: '证物间',
  scene: 'property',
  spots: { A: { x: 34, y: 91 }, B: { x: 48, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj p2-fridge hot" data-h="fridge"><div class="pf-body"></div><span class="tag">冷藏柜</span></div>
    <div class="obj p2-shelf hot" data-h="shelf"><div class="ps-body"></div><span class="tag">证物架</span></div>
    <div class="obj p2-desk"><div class="pd-top"></div><div class="pd-leg l"></div><div class="pd-leg r"></div></div>
    <div class="obj p2-book hot" data-h="logbook"><div class="pb2-body"></div><span class="tag">登记本</span></div>
    <div class="obj p2-case hot" data-h="desk"><div class="pc2-body"></div><span class="tag">物证袋</span></div>
    <div class="obj p2-door hot" data-h="back"><span class="tag">回法医室</span></div>
  `,
  hotspots: {
    desk: {
      label: '物证袋',
      spot: { x: 38, y: 90 },
      look: () => ({ title: '物证袋', text: '死者的手机封在袋子里，还有电。' }),
      take: { id: 'ev_phone', role: 'A', msg: '最后一次解锁 23:12。', deny: '需登记权限。' },
      vanish: true,
    },
    logbook: {
      label: '登记本',
      spot: { x: 26, y: 90 },
      look: () => ({ title: '登记本', text: '证物进出都要签，一页一页按时间排。' }),
      take: { id: 'ev_evidence_log', role: 'A', msg: '镇纸 08:20 封存，封条时间早于第一次尸检。', deny: '需登记权限。' },
    },
    shelf: {
      label: '证物架',
      spot: { x: 62, y: 90 },
      look: () => ({ title: '证物架', text: '死者的衣物摊在架子上，还带着潮气。' }),
      take: { id: 'ev_cloth', role: 'B', msg: '右袖口有一块咖啡渍，位置在肘内侧。', deny: '需取证权限。' },
      use: {
        tool: 'uv',
        text: '紫外灯下，袖口内侧还有一道淡蓝色的荧光——和茶水间那只杯子的杯沿一致。',
      },
    },
    fridge: {
      label: '冷藏柜',
      spot: { x: 14, y: 90 },
      look: () => ({ title: '冷藏柜', text: '柜门上的温度表停在 4℃。' }),
    },
    back: {
      label: '回法医室',
      spot: { x: 88, y: 90 },
      goto: 'morgue',
      look: () => ({ title: '门', text: '回法医室。' }),
    },
  },
};

// ---------------- 第二章 · 解剖间 ----------------
ROOMS.dissect = {
  name: '解剖间',
  scene: 'dissect',
  spots: { A: { x: 34, y: 91 }, B: { x: 50, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj ds-table"><div class="dt-top"></div><div class="dt-base"></div></div>
    <div class="obj ds-lamp"><div class="dl-arm"></div><div class="dl-head"></div></div>
    <div class="obj ds-cab hot" data-h="cabinet"><div class="dc-body"></div><span class="tag">器械柜</span></div>
    <div class="obj ds-body hot" data-h="table"><div class="db-body"></div><span class="tag">解剖台</span></div>
    <div class="obj ds-sink"><div class="dk-body"></div></div>
    <div class="obj ds-door hot" data-h="back"><span class="tag">回法医室</span></div>
    <div class="obj ds-door2 hot" data-h="tolab"><span class="tag">化验室</span></div>
  `,
  hotspots: {
    table: {
      label: '解剖台',
      spot: { x: 52, y: 90 },
      look: (w, p) => ({
        title: '解剖台',
        text: p.role === 'B' ? '遗体已经复位，右前臂朝上。' : '隔着玻璃，看得到看不见细节。',
        tip: p.role === 'B' ? '可检查。' : '需法医操作。',
      }),
      take: { id: 'ev_bruise', role: 'B', msg: '右前臂内侧四处指压痕，是被人抓住留下的。', deny: '需法医操作。' },
    },
    cabinet: {
      label: '器械柜',
      spot: { x: 26, y: 90 },
      look: () => ({ title: '器械柜', text: '器械按编号挂好，有一个钩子是空的。' }),
      take: { id: 'ev_kit', role: 'A', msg: '领用登记：第一把刀被人提前领走了。', deny: '需调阅权限。' },
    },
    sink: {
      label: '水槽',
      spot: { x: 16, y: 90 },
      look: () => ({ title: '水槽', text: '水槽边缘有水渍，已经干了。' }),
    },
    tolab: {
      label: '去化验室',
      spot: { x: 92, y: 90 },
      goto: 'lab',
      look: () => ({ title: '门', text: '隔壁是化验室。' }),
    },
    back: {
      label: '回法医室',
      spot: { x: 82, y: 90 },
      goto: 'morgue',
      look: () => ({ title: '门', text: '回法医室。' }),
    },
  },
};

// ---------------- 第二章 · 化验室 ----------------
ROOMS.lab = {
  name: '化验室',
  scene: 'lab',
  spots: { A: { x: 36, y: 91 }, B: { x: 52, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj lb-micro hot" data-h="micro"><div class="lm-body"></div><span class="tag">显微镜</span></div>
    <div class="obj lb-rack hot" data-h="rack"><div class="lr-body"></div><span class="tag">试剂架</span></div>
    <div class="obj lb-bench"><div class="lbn-top"></div><div class="lbn-leg"></div></div>
    <div class="obj lb-door hot" data-h="back"><span class="tag">回解剖间</span></div>
  `,
  hotspots: {
    micro: {
      label: '显微镜',
      spot: { x: 44, y: 90 },
      look: (w, p) => ({
        title: '显微镜',
        text: p.role === 'B' ? '载物台上还压着一片纤维样本。' : '调焦轮你看不懂。',
        tip: p.role === 'B' ? '可比对。' : '需法医操作。',
      }),
      take: { id: 'ev_fiber', role: 'B', msg: '纤维与一款深灰外套的材质一致。', deny: '需法医操作。' },
    },
    rack: {
      label: '试剂架',
      spot: { x: 26, y: 90 },
      look: () => ({ title: '试剂架', text: '试剂按编号排着，领用要签字。' }),
      take: { id: 'ev_reagent', role: 'A', msg: '昨晚有人领过一份显影剂，签的名字不对。', deny: '需调阅权限。' },
    },
    back: {
      label: '回解剖间',
      spot: { x: 84, y: 90 },
      goto: 'dissect',
      look: () => ({ title: '门', text: '回解剖间。' }),
    },
  },
};

// ---------------- 第三章 ----------------
ROOMS.cctv = {
  name: '监控室',
  scene: 'cctv',
  spots: { A: { x: 38, y: 91 }, B: { x: 56, y: 93 } },
  npcs: [
    { slot: 'S', id: 'laozhao', name: '老赵', spot: { x: 16, y: 88 } },
    { slot: 'N4', id: 'chenyu', name: '陈屿', spot: { x: 30, y: 92 } },
  ],
  props: () => `
    <div class="obj c-clock hot" data-h="clock_hint"><div class="ck-face"></div><div class="ck-hand"></div><span class="tag">挂钟</span></div>
    <div class="obj c-wall hot" data-h="wall"><div class="cw-grid"></div><span class="tag">监控墙</span></div>
    <div class="obj c-chair"><div class="cc-back"></div><div class="cc-seat"></div></div>
    <div class="obj c-rec hot" data-h="rec"><div class="cr-body"></div><span class="tag">录像机</span></div>
    <div class="obj c-desk"><div class="cd-top"></div><div class="cd-leg l"></div><div class="cd-leg r"></div><div class="cd-cup"></div><div class="cd-paper"></div></div>
    <div class="obj c-book hot" data-h="shift"><div class="cb-body"></div><span class="tag">交接班记录</span></div>
    <div class="obj c-gate hot" data-h="gatebox"><div class="cg-body"></div><span class="tag">门禁主机</span></div>
    <div class="obj c-door hot" data-h="door"><span class="tag">去物业办公室</span></div>
    <div class="obj c-cable"></div>
    <div class="obj c-box2"></div>
    <div class="obj c-cupfloor"></div>
    <div class="obj c-door2 hot" data-h="door2"><span class="tag">电梯机房</span></div>
  `,
  hotspots: {
    wall: {
      label: '监控墙',
      spot: { x: 54, y: 70 },
      look: () => ({ title: '监控墙', text: '十二块屏，只剩四块还亮着。走廊那一路在右上角。' }),
      take: { id: 'ev_rec', role: 'A', msg: '整盘录像已导出，20:00 到 08:00 没断过。', deny: '需调阅权限。' },
    },
    clock_hint: {
      label: '挂钟',
      spot: { x: 84, y: 88 },
      look: () => ({
        title: '挂钟',
        text: '监控室的钟停在昨晚，没人校。物业办公室的挂钟才是准的。',
        tip: '去物业办公室看钟。',
      }),
    },
    rec: {
      label: '录像机',
      spot: { x: 62, y: 88 },
      look: (w, p) => ({
        title: '录像机',
        text: p.role === 'B' ? '机箱开着，主板电池的焊点发黑。' : '一台老式硬盘录像机，面板上跳着时间。',
        tip: p.role === 'B' ? '可校验时间。' : '需技术校验。',
      }),
      take: {
        id: 'ev_offset',
        role: 'B',
        msg: '校验结果：录像机内嵌时间比标准时间慢四十分钟。整盘都慢。',
        deny: '需技术校验。',
      },
    },
    shift: {
      label: '交接班记录',
      spot: { x: 48, y: 89 },
      look: () => ({ title: '交接班记录', text: '一本翻烂的登记簿，签到时间用的是保安自己的手机。' }),
    },
    gatebox: {
      label: '门禁主机',
      spot: { x: 76, y: 90 },
      look: () => ({ title: '门禁主机', text: '一台小机箱，和录像机之间连着一根网线。' }),
      take: { id: 'ev_gate_host', role: 'A', msg: '门禁和监控共用同一台主机的时间。', deny: '需调阅权限。' },
    },
    door2: {
      label: '去电梯机房',
      spot: { x: 94, y: 90 },
      goto: 'elevator',
      look: () => ({ title: '门', text: '电梯机房在走廊尽头。' }),
    },
    door: {
      label: '去物业办公室',
      spot: { x: 8, y: 90 },
      goto: 'property2',
      look: () => ({ title: '门', text: '物业办公室在隔壁。' }),
    },
  },
};

// ---------------- 第三章 · 物业办公室 ----------------
ROOMS.property2 = {
  name: '物业办公室',
  scene: 'property2',
  spots: { A: { x: 38, y: 91 }, B: { x: 50, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj q-clock hot" data-h="clock"><div class="qc-face"></div><span class="tag">挂钟</span></div>
    <div class="obj q-cab hot" data-h="cabinet"><div class="qk-body"></div><span class="tag">文件柜</span></div>
    <div class="obj q-desk"><div class="qd-top"></div><div class="qd-leg l"></div><div class="qd-leg r"></div></div>
    <div class="obj q-pc hot" data-h="pc"><div class="qp-body"></div><span class="tag">主机</span></div>
    <div class="obj q-door hot" data-h="back"><span class="tag">回监控室</span></div>
  `,
  hotspots: {
    clock: {
      label: '挂钟',
      spot: { x: 66, y: 88 },
      look: () => ({ title: '挂钟', text: '一只老式挂钟，走得很稳。' }),
      take: { id: 'ev_wall_clock', role: 'B', msg: '挂钟对着手机校过，是准的。', deny: '需记录权限。' },
    },
    cabinet: {
      label: '文件柜',
      spot: { x: 78, y: 90 },
      look: () => ({ title: '文件柜', text: '一柜子的维保合同，按年份排。' }),
      take: { id: 'ev_contract', role: 'A', msg: '合同写明：录像机三年没做过时间校准。', deny: '需调阅权限。' },
    },
    pc: {
      label: '主机',
      spot: { x: 46, y: 89 },
      look: () => ({ title: '主机', text: '物业的巡检台账存在这台机器里。' }),
      take: { id: 'ev_log', role: 'A', msg: '当晚 23:00 有一次楼层巡检，签的是老赵。', deny: '需调阅权限。' },
    },
    back: {
      label: '回监控室',
      spot: { x: 10, y: 90 },
      goto: 'cctv',
      look: () => ({ title: '门', text: '回监控室。' }),
    },
  },
};

// ---------------- 第三章 · 电梯机房 ----------------
ROOMS.elevator = {
  name: '电梯机房',
  scene: 'elevator',
  spots: { A: { x: 38, y: 91 }, B: { x: 52, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj ev-pipe h"></div>
    <div class="obj ev-pipe v"></div>
    <div class="obj ev-vent"></div>
    <div class="obj ev-sign"></div>
    <div class="obj ev-tray"></div>
    <div class="obj ev-motor"><div class="evm-base"></div><div class="evm-drum"></div><div class="evm-box"></div></div>
    <div class="obj ev-cab hot" data-h="cab"><div class="ec-body"><div class="ec-screen">RUN</div><div class="ec-keys"></div><div class="ec-warn">!</div></div><span class="tag">运行记录</span></div>
    <div class="obj ev-panel"><div class="ep-body"></div></div>
    <div class="obj ev-maint hot" data-h="maint"><div class="em-body"></div><span class="tag">检修单</span></div>
    <div class="obj ev-door hot" data-h="back"><span class="tag">回监控室</span></div>
  `,
  hotspots: {
    cab: {
      label: '运行记录',
      spot: { x: 18, y: 90 },
      look: () => ({ title: '运行记录', text: '电梯控制柜上挂着一块小屏，能翻运行日志。' }),
      take: { id: 'ev_elevator', role: 'A', msg: '23:38，从 12 楼下行到 1 楼。', deny: '需调阅权限。' },
    },
    maint: {
      label: '检修单',
      spot: { x: 66, y: 90 },
      look: () => ({ title: '检修单', text: '一张贴了三年的检修单，边角卷起来。' }),
      take: { id: 'ev_elevator_maint', role: 'B', msg: '电梯时钟每天自动校时，误差不超过十秒。', deny: '需技术提取。' },
    },
    back: {
      label: '回监控室',
      spot: { x: 88, y: 90 },
      goto: 'cctv',
      look: () => ({ title: '门', text: '回监控室。' }),
    },
  },
};

// ---------------- 第四章 ----------------
ROOMS.archive = {
  name: '档案室 / 音频实验室',
  scene: 'archive',
  spots: { A: { x: 30, y: 91 }, B: { x: 70, y: 91 } },
  npcs: [],
  props: () => `
    <div class="obj a-divider"></div>
    <div class="obj a-cab hot" data-h="cab"><div class="ac-body"></div><span class="tag">档案柜</span></div>
    <div class="obj a-box hot" data-h="box"><div class="ab-body"></div><span class="tag">纸箱</span></div>
    <div class="obj a-file hot" data-h="crashfile"><div class="af-body"></div><span class="tag">旧卷宗</span></div>
    <div class="obj a-desk"><div class="ad-top"></div><div class="ad-leg l"></div><div class="ad-leg r"></div><div class="ad-pile"></div></div>
    <div class="obj a-chair"><div class="ah-back"></div><div class="ah-seat"></div></div>
    <div class="obj b-audio hot" data-h="audio"><div class="ba-body"></div><div class="ba-monitor"></div><div class="ba-keys"></div><span class="tag">音频工作站</span></div>
    <div class="obj b-rack"><div class="br-body"></div></div>
    <div class="obj b-disk hot" data-h="disk"><div class="bd-body"></div><span class="tag">硬盘</span></div>
    <div class="obj a-door hot" data-h="door"><span class="tag">去旧档案库</span></div>
    <div class="obj a-door2 hot" data-h="door2"><span class="tag">拷贝室</span></div>
  `,
  hotspots: {
    cab: {
      label: '档案柜',
      spot: { x: 24, y: 90 },
      look: () => ({ title: '档案柜', text: '三年前的旧卷宗按年份码着，最里面一格落着灰。' }),
      take: { id: 'ev_crash_file', role: 'A', msg: '三年前那起车祸的卷宗找到了。', deny: '这一半不是你的地方。' },
    },
    box: {
      label: '纸箱',
      spot: { x: 44, y: 90 },
      look: () => ({ title: '纸箱', text: '几只没封口的纸箱，装着旧硬盘和打印纸。' }),
    },
    crashfile: {
      label: '旧卷宗',
      spot: { x: 30, y: 90 },
      look: () => ({ title: '旧卷宗', text: '卷宗最后一页是联署人一栏，签着两个字。' }),
      take: { id: 'ev_shen_sign', role: 'A', msg: '联署人：沈砚。', deny: '这一半不是你的地方。' },
    },
    audio: {
      label: '音频工作站',
      spot: { x: 64, y: 90 },
      look: (w, p) => ({
        title: '音频工作站',
        text: p.role === 'B' ? '加密盘还插在机器上，读取灯在闪。' : '隔着一道玻璃，你看得见，过不去。',
        tip: p.role === 'B' ? '可读取。' : '这是乙那边。',
      }),
      take: { id: 'ev_report', role: 'B', msg: '报告读出来了：训练数据来自「纪念项目」，同意书是伪造的。', deny: '这一半不是你的地方。' },
    },
    disk: {
      label: '硬盘',
      spot: { x: 84, y: 91 },
      look: () => ({ title: '硬盘', text: '一块外接硬盘，标签上写着一个编号。' }),
      take: { id: 'ev_voice', role: 'B', msg: '样本来源标注：一个已故女孩的名字。', deny: '这一半不是你的地方。' },
    },
    door2: {
      label: '去拷贝室',
      spot: { x: 92, y: 90 },
      goto: 'copy',
      look: () => ({ title: '门', text: '隔壁是拷贝室。' }),
    },
    door: {
      label: '去旧档案库',
      spot: { x: 8, y: 90 },
      goto: 'archive2',
      look: () => ({ title: '门', text: '里间是旧档案库。' }),
    },
  },
};

// ---------------- 第四章 · 旧档案库 ----------------
ROOMS.archive2 = {
  name: '旧档案库',
  scene: 'archive2',
  spots: { A: { x: 36, y: 91 }, B: { x: 52, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj r-cab hot" data-h="ironcab"><div class="rc-body"></div><span class="tag">铁皮柜</span></div>
    <div class="obj r-shelf"><div class="rs-body"></div></div>
    <div class="obj r-book hot" data-h="borrow"><div class="rb-body"></div><span class="tag">借阅登记</span></div>
    <div class="obj r-pc hot" data-h="oldpc"><div class="rp-body"></div><div class="rp-keyboard"></div><span class="tag">旧电脑</span></div>
    <div class="obj r-desk"><div class="rd-top"></div><div class="rd-leg l"></div><div class="rd-leg r"></div></div>
    <div class="obj r-door hot" data-h="back"><span class="tag">回档案室</span></div>
    <div class="obj r-door2 hot" data-h="toserver"><span class="tag">去机房</span></div>
  `,
  hotspots: {
    ironcab: {
      label: '铁皮柜',
      spot: { x: 24, y: 90 },
      look: () => ({ title: '铁皮柜', text: '柜门锁着，锁是新的。里面按年份码着旧文件。' }),
      take: { id: 'ev_old_report', role: 'A', msg: '三年前的内部通报：事故车辆的行车记录被格式化过。', deny: '这一半不是你的地方。' },
    },
    borrow: {
      label: '借阅登记',
      spot: { x: 40, y: 90 },
      look: () => ({ title: '借阅登记', text: '每一笔借阅都要签名。有一行的签名被涂掉了。' }),
      take: { id: 'ev_borrow_log', role: 'A', msg: '那份卷宗三年前被借出过一次，借阅人被涂掉。', deny: '这一半不是你的地方。' },
    },
    oldpc: {
      label: '旧电脑',
      spot: { x: 62, y: 90 },
      look: () => ({ title: '旧电脑', text: '一台没联网的旧机器，还开着机。' }),
      take: { id: 'ev_deleted', role: 'B', msg: '回收站里有一封没删干净的信。', deny: '这一半不是你的地方。' },
    },
    back: {
      label: '回档案室',
      spot: { x: 8, y: 90 },
      goto: 'archive',
      look: () => ({ title: '门', text: '回档案室。' }),
    },
    toserver: {
      label: '去机房',
      spot: { x: 88, y: 90 },
      goto: 'server2',
      look: () => ({ title: '门', text: '机房在走廊尽头。' }),
    },
  },
};

// ---------------- 第四章 · 机房 ----------------
ROOMS.server2 = {
  name: '机房',
  scene: 'server2',
  spots: { A: { x: 38, y: 91 }, B: { x: 52, y: 93 } },
  npcs: [{ slot: 'N4', id: 'chenyu', name: '陈屿', spot: { x: 80, y: 88 } }],
  props: () => `
    <div class="obj v-rack hot" data-h="rack"><div class="vr-body"></div><span class="tag">机柜</span></div>
    <div class="obj v-rack2"><div class="vr-body2"></div></div>
    <div class="obj v-console hot" data-h="console"><div class="vc-body"></div><div class="vc-monitor"></div><div class="vc-keys"></div><span class="tag">控制台</span></div>
    <div class="obj v-tape hot" data-h="tape"><div class="vt-body"></div><span class="tag">备份磁带</span></div>
    <div class="obj v-door hot" data-h="back"><span class="tag">回旧档案库</span></div>
  `,
  hotspots: {
    rack: {
      label: '机柜',
      spot: { x: 22, y: 90 },
      look: (w, p) => ({
        title: '机柜',
        text: p.role === 'B' ? '指示灯全绿。日志能拉。' : '隔着玻璃看，插不上手。',
        tip: p.role === 'B' ? '可拉日志。' : '这是乙那边。',
      }),
      take: { id: 'ev_model_log', role: 'B', msg: '训练数据接入记录：有一批标注为「纪念项目」的音频。', deny: '这一半不是你的地方。' },
    },
    console: {
      label: '控制台',
      spot: { x: 62, y: 90 },
      look: () => ({ title: '控制台', text: '一台跳着告警的控制台，进出登记挂在上面。' }),
      take: { id: 'ev_maintain', role: 'A', msg: '机房门禁：三年前那周，没有人进过机房。', deny: '这一半不是你的地方。' },
    },
    tape: {
      label: '备份磁带',
      spot: { x: 74, y: 90 },
      look: () => ({ title: '备份磁带', text: '一排磁带上落着灰，只有一盘是干净的。' }),
      take: { id: 'ev_tape', role: 'B', msg: '一盘三年前的语音备份，标签上写着一个日期。', deny: '这一半不是你的地方。' },
    },
    back: {
      label: '回旧档案库',
      spot: { x: 8, y: 90 },
      goto: 'archive2',
      look: () => ({ title: '门', text: '回旧档案库。' }),
    },
  },
};

// ---------------- 第四章 · 拷贝室 ----------------
ROOMS.copy = {
  name: '拷贝室',
  scene: 'copy',
  spots: { A: { x: 36, y: 91 }, B: { x: 52, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj cp-machine hot" data-h="copier"><div class="cm-body"><div class="cm-panel"></div></div><span class="tag">复印机</span></div>
    <div class="obj cp-bin hot" data-h="bin"><div class="cb3-body"></div><span class="tag">废纸篓</span></div>
    <div class="obj cp-desk"><div class="cd2-top"></div><div class="cd2-leg l"></div><div class="cd2-leg r"></div><div class="cd2-paper"></div></div>
    <div class="obj cp-door hot" data-h="back"><span class="tag">回档案室</span></div>
    <div class="obj cp-door2 hot" data-h="tovault"><span class="tag">保险库</span></div>
  `,
  hotspots: {
    copier: {
      label: '复印机',
      spot: { x: 40, y: 90 },
      look: () => ({ title: '复印机', text: '一台旧的复印机，计数器还跳着数。' }),
      take: { id: 'ev_copy', role: 'A', msg: '三年前那份报告被复印过两次，登记人是周维。', deny: '需调阅权限。' },
    },
    bin: {
      label: '废纸篓',
      spot: { x: 76, y: 90 },
      look: () => ({ title: '废纸篓', text: '废纸篓是空的，底下垫着一张旧报纸。' }),
    },
    back: {
      label: '回档案室',
      spot: { x: 8, y: 90 },
      goto: 'archive',
      look: () => ({ title: '门', text: '回档案室。' }),
    },
    tovault: {
      label: '去保险库',
      spot: { x: 88, y: 90 },
      goto: 'vault',
      look: () => ({ title: '门', text: '保险库在里头。' }),
    },
  },
};

// ---------------- 第四章 · 保险库 ----------------
ROOMS.vault = {
  name: '保险库',
  scene: 'vault',
  spots: { A: { x: 36, y: 91 }, B: { x: 52, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj vv-cab hot" data-h="safe"><div class="vc2-body"></div><span class="tag">保险柜</span></div>
    <div class="obj vv-counter"><div class="vvc-top"></div><div class="vvc-leg l"></div><div class="vvc-leg r"></div></div>
    <div class="obj vv-book hot" data-h="log"><div class="vb2-body"></div><span class="tag">封存登记</span></div>
    <div class="obj vv-wall"><div class="vw-body"></div></div>
    <div class="obj vv-door hot" data-h="back"><span class="tag">回拷贝室</span></div>
  `,
  hotspots: {
    safe: {
      label: '保险柜',
      spot: { x: 40, y: 90 },
      look: () => ({ title: '保险柜', text: '两排保险柜，编号磨得快看不清了。' }),
      take: { id: 'ev_vault', role: 'B', msg: '尽调资料最后一次封存是三年前，之后没人开过柜。', deny: '这一半不是你的地方。' },
    },
    log: {
      label: '封存登记',
      spot: { x: 62, y: 90 },
      look: () => ({ title: '封存登记', text: '一本登记簿，最后一页是三年前的日期。' }),
    },
    back: {
      label: '回拷贝室',
      spot: { x: 10, y: 90 },
      goto: 'copy',
      look: () => ({ title: '门', text: '回拷贝室。' }),
    },
  },
};

// ---------------- 第五章 ----------------
ROOMS.office2 = {
  name: '周维办公室',
  scene: 'office',
  spots: { A: { x: 34, y: 91 }, B: { x: 50, y: 93 } },
  npcs: [
    { slot: 'N1', id: 'guoping', name: '郭平', spot: { x: 18, y: 88 } },
    { slot: 'N2', id: 'linzhixia', name: '林知夏', spot: { x: 64, y: 90 } },
    { slot: 'N4', id: 'chenyu', name: '陈屿', spot: { x: 84, y: 89 } },
  ],
  props: () => `
    <div class="obj s-safe hot" data-h="safe"><div class="ss-body"></div><span class="tag">保险箱</span></div>    <div class="obj s-rack hot" data-h="server"><div class="sr-body"></div><span class="tag">服务器</span></div>
    <div class="obj o-desk"><div class="d-top"></div><div class="d-apron"></div><div class="d-leg l"></div><div class="d-leg r"></div></div>
    <div class="obj s-tray hot" data-h="bench"><div class="st-body"></div><span class="tag">证物台</span></div>
    <div class="obj s-drawer hot" data-h="drawer"><div class="sd-body"></div><span class="tag">抽屉</span></div>
    <div class="obj s-door hot" data-h="door"><span class="tag">门</span></div>
  `,
  hotspots: {
    safe: {
      label: '保险箱',
      spot: { x: 28, y: 90 },
      look: () => ({ title: '保险箱', text: '嵌在书架后的保险箱，门半开着。' }),
      take: { id: 'ev_safe', role: 'A', msg: '保险箱里是一份名单，和一张折起来的便条。', deny: '需开锁权限。' },
    },
    server: {
      label: '服务器',
      spot: { x: 70, y: 90 },
      look: () => ({ title: '服务器', text: '机柜还亮着，日志能拉。' }),
      take: { id: 'ev_motive', role: 'B', msg: '报告末页：建议在尽调前公开，以争取更高报价。', deny: '需数据权限。' },
    },
    bench: {
      label: '证物台',
      spot: { x: 44, y: 90 },
      look: (w, p) => ({
        title: '证物台',
        text: p.role === 'B' ? '镇纸还封在袋子里，铜面朝上。' : '封好的证物袋，你看不出门道。',
        tip: p.role === 'B' ? '装备显影剂后使用。' : '需法医提证。',
      }),
      use: {
        tool: 'reagent',
        ev: ['ev_print'],
        text: '显影剂喷上去，铜面上浮出半枚残缺指纹。',
      },
    },
    drawer: {
      label: '抽屉',
      spot: { x: 56, y: 91 },
      look: (w, p) => ({
        title: '抽屉',
        text: p.role === 'A' ? '人事档案的抽屉，锁已经撬开了，里面一叠指纹卡。' : '一叠档案卡，比对不是你的活。',
        tip: p.role === 'A' ? '装备放大镜后比对。' : '需侦探比对。',
      }),
      use: {
        tool: 'glass',
        ev: ['ev_print_match'],
        text: '对着卡上的纹线比对：和镇纸上的半枚吻合。是林知夏。',
      },
    },
    door: {
      label: '去储藏间',
      spot: { x: 8, y: 90 },
      goto: 'storage',
      look: () => ({ title: '门', text: '楼层的储藏间，堆着清洁用具。' }),
    },
  },
};

// ---------------- 第五章 · 储藏间 ----------------
ROOMS.storage = {
  name: '储藏间',
  scene: 'storage',
  spots: { A: { x: 36, y: 91 }, B: { x: 50, y: 93 } },
  npcs: [],
  props: () => `
    <div class="obj st-rack hot" data-h="rack"><div class="st-body"></div><span class="tag">货架</span></div>
    <div class="obj st-mop hot" data-h="mop"><div class="sm-body"></div><span class="tag">拖把桶</span></div>
    <div class="obj st-soap"><div class="ss2-body"></div></div>
    <div class="obj st-door hot" data-h="back"><span class="tag">回办公室</span></div>
  `,
  hotspots: {
    rack: {
      label: '货架',
      spot: { x: 30, y: 90 },
      look: () => ({ title: '货架', text: '清洁用具按编号挂着，领用要签字。' }),
      take: { id: 'ev_cleaner', role: 'A', msg: '清洁记录：23:40 有人领过拖把，签的是林知夏。', deny: '需调阅权限。' },
    },
    mop: {
      label: '拖把桶',
      spot: { x: 58, y: 90 },
      look: () => ({ title: '拖把桶', text: '桶里还有半桶水，水面浮着一层灰。' }),
      take: { id: 'ev_mop', role: 'B', msg: '拖把还是湿的，水是浑的。', deny: '需取证权限。' },
    },
    back: {
      label: '回办公室',
      spot: { x: 10, y: 90 },
      goto: 'office2',
      look: () => ({ title: '门', text: '回办公室。' }),
    },
  },
};

// 每一章允许出现的房间：换章时用来纠正上一章残留的房间坐标
export const CHAPTER_ROOMS = {
  prologue: ['office', 'corridor', 'pantry'],
  ch1: ['floor', 'meeting', 'reception', 'pantry'],
  ch2: ['morgue', 'property', 'dissect', 'lab'],
  ch3: ['cctv', 'property2', 'elevator'],
  ch4: ['archive', 'archive2', 'server2', 'copy', 'vault'],
  ch5: ['office2', 'storage'],
  finale: ['office2', 'storage'],
};

export const CHAPTERS = [
  {
    id: 'prologue',
    title: '序章 · 八点十分',
    conclusion: '致命伤在左侧颞部：硬膜外血肿。后脑的创口没有生活反应，是死亡之后才形成的。',
    rooms: ['office'],
    start: 'office',
    verdict: {
      question: '他是怎么死的？',
      A: ['ev_paperweight', 'ev_cctv', 'ev_clock', 'ev_cam_pos'],
      B: ['ev_wound', 'ev_hands', 'ev_livor', 'ev_scuff'],
      options: [
        { id: 'blunt', label: '后脑被镇纸重击，一击致命', bad: 'bad-blunt' },
        { id: 'choke', label: '被人从背后勒住脖子，窒息后伪装成击打', bad: 'bad-choke' },
        { id: 'epidural', label: '左侧颞部硬膜外血肿，伤后清醒了一段时间才死亡', correct: true },
        { id: 'poison', label: '急性中毒后被人用镇纸补击', bad: 'bad-poison' },
      ],
      badEnding: 'bad-verdict',
    },
  },
  {
    id: 'ch1',
    title: '第一章 · 四个人',
    conclusion: '死亡时间落在 23:00–23:40。22:20 的语音是提前录好、定时发送的，不能证明他那时还活着。',
    rooms: ['floor'],
    start: 'floor',
    verdict: {
      question: '死亡时间最可能落在哪一段？',
      A: ['ev_corridor', 'ev_alibi_g', 'ev_alibi_l', 'ev_call_log', 'ev_visitor', 'ev_coffee_log'],
      B: ['ev_schedule', 'ev_cup', 'ev_print_log', 'ev_projector', 'ev_reception_cam', 'ev_cup3'],
      options: [
        { id: 'early', label: '21:05–21:30，争吵结束后不久', bad: 'bad-early' },
        { id: 'message', label: '22:00–22:30，语音消息之前', bad: 'bad-early' },
        { id: 'late', label: '23:00–23:40，尸体被发现前', correct: true },
        { id: 'after', label: '00:10–08:10，林知夏离开之后', bad: 'bad-after' },
      ],
      badEnding: 'bad-verdict',
    },
  },
  {
    id: 'ch2',
    title: '第二章 · 胃',
    conclusion: '死亡时间 23:30，比所有人以为的都晚。这一个小时，得重新排。',
    rooms: ['morgue'],
    start: 'morgue',
    judge: {
      id: 'tod',
      role: 'B',
      need: ['ev_stomach', 'ev_temp'],
      question: '两个数对不上，你信哪个？',
      clue: '现场空调开了一夜，26℃。',
      options: [
        {
          id: 'temp',
          label: '信尸温',
          text: '按标准降温曲线推，死亡在 00:30 之后。可这个数没算室温——26℃ 的屋子里，尸体会凉得比公式慢。',
        },
        {
          id: 'stomach',
          label: '信胃内容物',
          text: '胃内容物不受室温影响：进食后四十分钟死亡。外卖 22:47 到，人死在 23:30 前后。',
          grant: ['ev_tod'],
        },
      ],
      correct: 'stomach',
    },
    verdict: {
      question: '他什么时候死的？',
      A: ['ev_delivery', 'ev_gate', 'ev_phone', 'ev_kit', 'ev_reagent'],
      B: ['ev_stomach', 'ev_tod', 'ev_temp_log', 'ev_bruise', 'ev_fiber'],
    },
  },
  {
    id: 'ch3',
    title: '第三章 · 四十分钟',
    conclusion: '录像机慢了四十分钟。她那句「十点五十」，其实是二十三点半。',
    rooms: ['cctv'],
    start: 'cctv',
    verdict: {
      question: '时间差在哪？',
      A: ['ev_rec', 'ev_gate_host', 'ev_contract', 'ev_elevator'],
      B: ['ev_offset', 'ev_shift', 'ev_wall_clock'],
    },
  },
  {
    id: 'ch4',
    title: '第四章 · 三年前',
    conclusion: '两个人的把柄，在同一天被翻了出来。卷宗上的两个签名，一个是他的，一个是你的。',
    rooms: ['archive'],
    start: 'archive',
    verdict: {
      question: '各自查到了什么？',
      A: ['ev_crash_file', 'ev_shen_sign', 'ev_old_report', 'ev_copy'],
      B: ['ev_report', 'ev_voice', 'ev_model_log', 'ev_vault'],
    },
  },
  {
    id: 'ch5',
    title: '第五章 · 报告',
    conclusion: '凶手是林知夏。镇纸上有她的指纹，时间线上有她那四十分钟。',
    rooms: ['office2'],
    start: 'office2',
    confront: {
      id: 'accuse',
      claims: [
        {
          id: 'c1',
          text: '「十点五十我就走了，监控拍得到。」',
          need: { A: 'ev_rec', B: 'ev_offset' },
          resolve: '「……那盘带子，慢了四十分钟。」',
        },
        {
          id: 'c2',
          text: '「我没碰过那个东西。」',
          need: { A: 'ev_print_match', B: 'ev_print' },
          resolve: '「铜面上的半枚指纹，是你的。」',
        },
        {
          id: 'c3',
          text: '「我跟他没仇。」',
          need: { A: 'ev_safe', B: 'ev_motive' },
          resolve: '「报告末页写着：建议在尽调前公开。他要抬价，你要拦。」',
        },
      ],
    },
    verdict: {
      question: '凶手是谁，怎么杀的？',
      A: ['ev_print_match', 'ev_safe', 'ev_confession', 'ev_cleaner'],
      B: ['ev_print', 'ev_motive', 'ev_confession'],
    },
  },
  {
    id: 'finale',
    title: '终章 · 结账',
    rooms: ['office2'],
    start: 'office2',
    finale: true,
  },
];

// ---------------- 终章：两个人的选择 ----------------
export const FINALE = {
  A: {
    question: '这案子，你交哪一份？',
    options: [
      { id: 'all', label: '全交', text: '连三年前那笔一起翻出来——包括你自己那个签名。' },
      { id: 'pick', label: '挑着交', text: '只交能让他伏法的那部分，旧账留着。' },
    ],
  },
  B: {
    question: '数据那条线，你捅不捅？',
    options: [
      { id: 'out', label: '捅出去', text: '把训练数据的来源公开。' },
      { id: 'keep', label: '只做命案', text: '命案结案，数据的事不提。' },
    ],
  },
};

export const TIMELINE = [
  {
    id: 't0810',
    time: '08:10',
    title: '发现尸体',
    events: [{ text: '周维在办公室被发现，后脑有创口，镇纸落在旁边。', always: true }],
  },
  {
    id: 't2120',
    time: '21:20',
    title: '一通电话',
    events: [
      { text: '老赵接到周维的电话，听见他说话变慢、重复。', ev: 'ev_lucid' },
      { text: '会议电话录音里，周维把同一句话说了两遍。', ev: 'ev_call_slur' },
      { text: '老赵承认那通电话是周维打来的。', topic: 'laozhao:q_call' },
    ],
  },
  {
    id: 't2135',
    time: '21:35',
    title: '语音录制',
    events: [{ text: '周维录下给田甜的语音，并设置稍后发送。', ev: 'ev_voice_log' }],
  },
  {
    id: 't2215',
    time: '22:15',
    title: '打印',
    events: [{ text: '打印机在 22:15 打印过十一页文件。', ev: 'ev_print_log' }],
  },
  {
    id: 't2220',
    time: '22:20',
    title: '语音送达',
    events: [
      { text: '田甜收到周维的语音，声音听起来正常。', ev: 'ev_voice' },
      { text: '发送记录显示，这条语音是 22:20 定时发送的。', ev: 'ev_voice_log' },
      { text: '田甜说，他在语音里让她别忘了合同。', topic: 'tiantian:q_voice' },
    ],
  },
  {
    id: 't2240',
    time: '22:40',
    title: '咖啡机',
    events: [
      { text: '咖啡机在 22:40 出过一杯。', ev: 'ev_coffee_log' },
      { text: '茶水间有一只只喝了三分之一的杯子。', ev: 'ev_cup3' },
    ],
  },
  {
    id: 't2312',
    time: '23:12',
    title: '手机',
    events: [{ text: '周维的手机最后一次解锁。', ev: 'ev_phone' }],
  },
];

export const ENDINGS = {
  'all-out': {
    title: '全部清算',
    text: '两条线一起翻。林知夏、郭平、陈屿全进去。\n甲丢了副队，乙丢了工作。\n三年前那起车祸被重查。',
  },
  'all-keep': {
    title: '命案',
    text: '只有命案结案。林知夏伏法。\n甲认了自己那笔旧账，调职没了。\n乙什么都没拿到。',
  },
  'pick-out': {
    title: '两条线',
    text: '甲升了副队，乙把数据捅了出去。\n公司垮，但凶手只判了过失。\n两个人从此没再联系。',
  },
  'pick-keep': {
    title: '都过去了',
    text: '林知夏判了。报告销毁，数据留在模型里。\n甲升职，乙闭嘴。\n这案子被写成了「加班猝死」。',
  },
  'bad-fall': {
    title: '意外',
    text: '你们采信了「摔倒撞桌角」。\n报告以意外结案，镇纸上的血迹被写成磕碰。\n真凶第二天照常上班。',
  },
  'bad-blunt': {
    title: '凶器',
    text: '你们把镇纸写成了凶器。\n真正的致命伤在左侧颞部，被头发盖着，报告里一个字都没提。\n辩方当庭推翻了整个现场重建。',
  },
  'bad-poison': {
    title: '毒理',
    text: '你们坚持「中毒后补击」。\n毒理报告是阴性，胃内容物里没有任何药物。\n案子被退回，关键时间线再也接不上。',
  },
  'bad-choke': {
    title: '勒痕',
    text: '你们坚持「被人勒死」。\n辩方当庭指出颈部没有勒痕，法医报告被推翻。\n案子撤了，两个人被调离专案组。',
  },
  'bad-scapegoat': {
    title: '替罪羊',
    text: '你们只抓了一个人。\n另外三个人的时间线立刻接上，所有证据都指向「抓错了」。\n真凶从你们指缝里走了。',
  },
  'bad-early': {
    title: '时间',
    text: '你们把死亡时间压到了语音消息之前。\n那杯 22:40 的咖啡、22:20 的语音，全部对不上。\n报告的时间线从第一页就塌了。',
  },
  'bad-after': {
    title: '天亮',
    text: '你们把死亡拖到了所有人离开之后。\n尸温、胃内容物、楼道门禁，三份记录同时否定了这个时间。\n没有人再相信你们的报告。',
  },
  'bad-verdict': {
    title: '驳回',
    text: '结论和证据对不上。\n报告被驳回，现场解封，关键证物被退回。\n没有人再给你们第二次机会。',
  },
};

export function chapterOf(id) {
  return CHAPTERS.find((c) => c.id === id) || CHAPTERS[0];
}
