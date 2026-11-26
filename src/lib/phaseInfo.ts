import type { CycleStats } from './cycle'

export type PhaseKey = CycleStats['phase']

export interface PhaseInfo {
  key: PhaseKey
  name: string
  emoji: string
  /** 主色（用于高亮卡片） */
  color: string
  /** 渐变色（卡片背景） */
  grad: [string, string]
  /** 一句话概括 */
  summary: string
  /** 这个阶段身体常见的表现 */
  symptoms: string[]
  /** 这个阶段适合做的事 */
  advice: string[]
  /** 与同阶段常见的情绪/体感变化 */
  mood: string
}

export const PHASE_INFO: Record<PhaseKey, PhaseInfo> = {
  period: {
    key: 'period',
    name: '经期',
    emoji: '🩸',
    color: '#e91e63',
    grad: ['#ffe1ea', '#ffc9d9'],
    summary: '子宫内膜脱落出血，身体在排出这次的旧内膜，激素水平处于全周期最低点。',
    symptoms: [
      '下腹坠胀或一阵阵绞痛，通常第 1–2 天最明显',
      '腰骶部酸沉，久站或久坐后加重',
      '全身乏力、容易犯困，爬楼就喘',
      '乳房胀痛在出血开始后减轻',
      '情绪低落、易哭、耐心变差',
      '部分人伴随头痛、恶心、腹泻或便秘',
      '畏寒、手脚发凉',
      '经量先多后少，第 2–3 天最多，可能出现小血块',
    ],
    advice: [
      '热敷下腹 15–20 分钟能明显缓解绞痛',
      '经量多时勤换卫生用品，2–3 小时一次',
      '避免生冷和剧烈运动，散步这类轻度活动反而有助缓解',
      '疼痛影响生活时可以按说明书用止痛药，不必硬扛',
      '保证睡眠，这个阶段身体修复需求比平时高',
    ],
    mood: '激素骤降带来的低落和烦躁是生理性的，不是矫情',
  },
  follicular: {
    key: 'follicular',
    name: '卵泡期',
    emoji: '🌱',
    color: '#2e9e6b',
    grad: ['#e3f7ec', '#c6efd9'],
    summary: '经期结束后卵泡开始发育，雌激素稳步上升，身体进入全周期状态最好的一段。',
    symptoms: [
      '精力和体力明显回升，做事的动力变强',
      '情绪平稳，抗压能力比经前好很多',
      '皮肤状态通常是全周期最好的，出油和痘减少',
      '分泌物少、偏稠、不透明',
      '食欲趋于正常，对甜食的渴望下降',
      '基础体温处于低温相（约 36.2–36.5℃）',
      '性欲从低位逐渐回升',
    ],
    advice: [
      '适合安排高强度运动、减脂或增肌计划',
      '适合处理需要专注和体力的工作',
      '可以开始记录基础体温，帮助确认排卵',
      '蛋白质和铁摄入补上经期的消耗',
    ],
    mood: '状态最好的一段，适合把事情排在前面做',
  },
  ovulation: {
    key: 'ovulation',
    name: '排卵期',
    emoji: '🥚',
    color: '#00acc1',
    grad: ['#e0f7fa', '#b8ecf4'],
    summary: '卵子排出，雌激素达峰后短暂回落，是最容易受孕的窗口，也是身体信号最明显的一段。',
    symptoms: [
      '分泌物明显增多，透明、稀薄、能拉丝，像生蛋清',
      '单侧下腹短暂刺痛或酸胀（排卵痛），持续几分钟到几小时',
      '乳房触痛、乳头敏感',
      '性欲达到全周期高峰',
      '基础体温在排卵后升高 0.3–0.5℃，并维持到下次月经',
      '部分人有 1–2 天的点滴出血',
      '下腹轻微胀气，裤子变紧',
      '嗅觉变敏感',
    ],
    advice: [
      '备孕的话这几天是黄金窗口，隔天一次比每天更合适',
      '不打算怀孕的话这几天务必做好避孕',
      '拉丝分泌物是正常生理现象，注意清洁即可，不需要用护垫闷着',
      '基础体温连续测才能看出升温，单天数据没意义',
    ],
    mood: '精力旺盛、表达欲强，社交意愿通常也在这几天最高',
  },
  luteal: {
    key: 'luteal',
    name: '黄体期',
    emoji: '🌙',
    color: '#7c4dff',
    grad: ['#efe8ff', '#ddd0ff'],
    summary: '排卵后黄体分泌孕激素，体温维持高位。如果没有受孕，黄体会萎缩，激素再次下降，进入经前阶段。',
    symptoms: [
      '乳房胀痛、变大、碰一下就疼',
      '腹胀、水肿，体重可能浮动 1–2 公斤',
      '食欲增加，特别是对甜食和碳水的渴望',
      '情绪烦躁、易怒、焦虑，或突然低落想哭（PMS）',
      '容易疲劳，睡眠质量下降或嗜睡',
      '下巴和额头冒痘，皮肤出油变多',
      '头痛、偏头痛',
      '便秘、痔疮加重',
      '注意力涣散，做事容易分神',
    ],
    advice: [
      '这段的体重浮动是水分，不是长胖，不用焦虑',
      '控制精制糖和高盐，能明显减轻水肿和情绪波动',
      '补充镁（坚果、深绿叶菜）和维生素 B6 有助缓解 PMS',
      '保证睡眠，这段对睡眠不足特别敏感',
      '症状在经前 3–7 天最重，月经一来就会缓解',
    ],
    mood: '经前情绪起伏是孕激素撤退的正常反应，记录下规律就能提前预判',
  },
  unknown: {
    key: 'unknown',
    name: '未记录',
    emoji: '❔',
    color: '#8a8189',
    grad: ['#f4f2f3', '#e9e6e8'],
    summary: '还没有经期记录，无法推算当前阶段。在日历上点一下这次月经开始的日期即可开始。',
    symptoms: [
      '标记「经期开始」后，会自动推算周期长度、排卵日和易孕窗口',
      '至少记录两次才能算出你自己的平均周期',
    ],
    advice: [
      '在日历上点这次月经第一天，选「标记为经期开始」',
      '如果记不清，先记最近一次，后面会越算越准',
    ],
    mood: '',
  },
}

/** 日历配色：四种状态必须互相一眼能分开 */
/**
 * 日历图例。每一项都必须与 styles.css 里 .cal-cell.* 的实际渲染严格一致：
 * key       → 日历格子的 class
 * swatch    → 该格子的背景色（透明时写 transparent）
 * border    → 该格子的描边色（无描边写 transparent）
 * textColor → 该格子上文字的颜色
 */
export const LEGEND = [
  { key: 'period', label: '经期', color: '#e91e63', swatch: '#e91e63', border: 'transparent', textColor: '#ffffff' },
  { key: 'predicted', label: '预测经期', color: '#ff9800', swatch: '#ffe0b2', border: '#ff9800', textColor: '#b26a00' },
  { key: 'fertile', label: '受孕窗口', color: '#00acc1', swatch: '#b2ebf2', border: 'transparent', textColor: '#00697a' },
  { key: 'ovulation', label: '排卵日', color: '#00838f', swatch: '#00838f', border: 'transparent', textColor: '#ffffff' },
] as const
