// 全局类型定义。新增字段时，只需在这里加，其它地方自动获得类型提示。
export type Flow = 'none' | 'light' | 'medium' | 'heavy'
export type PainLevel = 'none' | 'mild' | 'moderate' | 'severe'
export type Mood = 'happy' | 'calm' | 'irritable' | 'low'

/** 单日记录。索引签名允许后续任意扩展字段，不需要改类型。 */
export interface DailyRecord {
  date: string // YYYY-MM-DD
  flow?: Flow
  color?: string
  pain?: PainLevel
  symptoms?: string[]
  abdomen?: string
  vagina?: string
  discharge?: string
  medicine?: string[]
  intercourse?: boolean
  mood?: Mood
  note?: string
  [key: string]: unknown
}

export type ThemeKey = 'pink' | 'purple' | 'blue' | 'green' | 'dark'

export interface AiConfig {
  enabled: boolean
  endpoint: string
  apiKey: string
  model: string
}

export interface Settings {
  periodDays: number // 经期天数 2-10
  cycleLength: number // 周期长度 20-40
  theme: ThemeKey
  privacyLock: boolean // 是否启用应用密码
  weekStart: 0 | 1 // 0=周日 1=周一
  ai: AiConfig
}

export interface AppData {
  periodRecords: string[] // 经期起始日
  dailyRecords: Record<string, DailyRecord>
  settings: Settings
}

export const DEFAULT_AI: AiConfig = {
  enabled: false,
  endpoint: 'https://api.openai.com/v1/chat/completions',
  apiKey: '',
  model: 'gpt-4o-mini',
}

export const DEFAULT_SETTINGS: Settings = {
  periodDays: 5,
  cycleLength: 28,
  theme: 'pink',
  privacyLock: false,
  weekStart: 1,
  ai: DEFAULT_AI,
}

export const FLOW_LABEL: Record<Flow, string> = {
  none: '无',
  light: '少量',
  medium: '中量',
  heavy: '大量',
}

export const PAIN_LABEL: Record<PainLevel, string> = {
  none: '无',
  mild: '轻微',
  moderate: '中等',
  severe: '严重',
}

export const MOOD_LABEL: Record<Mood, string> = {
  happy: '开心',
  calm: '平静',
  irritable: '烦躁',
  low: '低落',
}
