import { addDays, diffDays, parseDate, todayStr } from './storage'
import type { AppData } from './types'

export interface CycleStats {
  avgCycle: number
  avgPeriod: number
  cycleCount: number
  lastStart: string | null
  nextStart: string | null
  nextEnd: string | null
  ovulation: string | null
  fertileStart: string | null
  fertileEnd: string | null
  pregnantDays: number | null // 当前处于周期第几天
  phase: 'period' | 'follicular' | 'ovulation' | 'luteal' | 'unknown'
  daysUntilNext: number | null
  history: { start: string; length: number; cycle: number | null }[]
  irregular: boolean
}

/**
 * 把「经期起始日」展开为逐日集合。每个起始日视为连续 periodDays 天。
 * 相邻起始日重叠时以先出现者为准。
 */
export function expandPeriodDays(periodRecords: string[], periodDays: number): Set<string> {
  const set = new Set<string>()
  for (const start of periodRecords) {
    for (let i = 0; i < periodDays; i++) set.add(addDays(start, i))
  }
  return set
}

export function computeStats(data: AppData, today = todayStr()): CycleStats {
  const recs = [...data.periodRecords].filter((d) => d <= today).sort()
  const { periodDays, cycleLength } = data.settings

  const history = recs.map((start, i) => ({
    start,
    length: periodDays,
    cycle: i === 0 ? null : diffDays(recs[i - 1], start),
  }))

  const cycles = history.map((h) => h.cycle).filter((c): c is number => !!c && c >= 15 && c <= 60)
  const avgCycle = cycles.length
    ? Math.round(cycles.reduce((a, b) => a + b, 0) / cycles.length)
    : cycleLength
  const avgPeriod = periodDays

  const lastStart = recs.length ? recs[recs.length - 1] : null
  let nextStart: string | null = null
  let nextEnd: string | null = null
  let ovulation: string | null = null
  let fertileStart: string | null = null
  let fertileEnd: string | null = null
  let daysUntilNext: number | null = null
  let phase: CycleStats['phase'] = 'unknown'
  let pregnantDays: number | null = null

  if (lastStart) {
    nextStart = addDays(lastStart, avgCycle)
    // 若预测日已过（用户漏记），顺延到下一个未过期周期
    while (nextStart <= today) nextStart = addDays(nextStart, avgCycle)
    nextEnd = addDays(nextStart, avgPeriod - 1)

    const cycleDay = diffDays(lastStart, today) + 1
    pregnantDays = cycleDay
    daysUntilNext = diffDays(today, nextStart)

    ovulation = addDays(nextStart, -14)
    fertileStart = addDays(ovulation, -5)
    fertileEnd = addDays(ovulation, 1)

    if (today >= lastStart && today <= addDays(lastStart, avgPeriod - 1)) phase = 'period'
    else if (today < fertileStart) phase = 'follicular'
    else if (today >= fertileStart && today <= fertileEnd) phase = 'ovulation'
    else phase = 'luteal'
  }

  const irregular =
    cycles.length >= 3 && Math.max(...cycles) - Math.min(...cycles) >= 8

  return {
    avgCycle,
    avgPeriod,
    cycleCount: recs.length,
    lastStart,
    nextStart,
    nextEnd,
    ovulation,
    fertileStart,
    fertileEnd,
    pregnantDays,
    phase,
    daysUntilNext,
    history,
    irregular,
  }
}

export const PHASE_LABEL: Record<CycleStats['phase'], string> = {
  period: '经期',
  follicular: '卵泡期',
  ovulation: '排卵期',
  luteal: '黄体期',
  unknown: '未记录',
}

/** 返回某月日历所需的 42 个日期格 */
export function monthGrid(year: number, month: number, weekStart: 0 | 1): string[] {
  const first = new Date(year, month, 1)
  const firstWeekday = first.getDay()
  const offset = (firstWeekday - weekStart + 7) % 7
  const start = new Date(year, month, 1 - offset)
  const out: string[] = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    out.push(todayStr(d))
  }
  return out
}

export { parseDate }
