import { useEffect, useMemo, useState } from 'react'
import type { AppData } from './lib/types'
import { computeStats, monthGrid, expandPeriodDays } from './lib/cycle'
import { addDays, loadData, saveData, todayStr } from './lib/storage'
import { Card, Modal, Toast, useToast } from './components/ui'
import { SettingsScreen } from './screens/Settings'
import { LockScreen } from './screens/Lock'
import { AskScreen } from './screens/Ask'
import { useNotifications } from './lib/notify'
import { PHASE_INFO, LEGEND } from './lib/phaseInfo'

type Tab = 'home' | 'ask' | 'settings'

const TABS: { key: Tab; icon: string; label: string }[] = [
  { key: 'home', icon: '🌸', label: '首页' },
  { key: 'ask', icon: '💬', label: '问答' },
  { key: 'settings', icon: '⚙️', label: '设置' },
]

export default function App() {
  const [data, setData] = useState<AppData>(() => loadData())
  const [tab, setTab] = useState<Tab>('home')
  const [locked, setLocked] = useState(() => {
    try {
      return !!localStorage.getItem('yueji_password_v2') && loadData().settings.privacyLock
    } catch {
      return false
    }
  })
  const [daySheet, setDaySheet] = useState<string | null>(null)
  const { msg, show } = useToast()
  const today = todayStr()

  const stats = useMemo(() => computeStats(data, today), [data, today])
  const periodSet = useMemo(
    () => expandPeriodDays(data.periodRecords, data.settings.periodDays),
    [data.periodRecords, data.settings.periodDays],
  )

  useNotifications(stats, show)

  useEffect(() => {
    document.documentElement.dataset.theme = data.settings.theme
  }, [data.settings.theme])

  function commit(next: AppData) {
    setData(next)
    if (!saveData(next)) show('保存失败：本地存储空间可能已满')
  }

  function togglePeriod(date: string) {
    const has = data.periodRecords.includes(date)
    const next = has
      ? data.periodRecords.filter((d) => d !== date)
      : [...data.periodRecords, date].sort()
    commit({ ...data, periodRecords: next })
    show(has ? '已取消该日经期标记' : '已标记为经期开始')
    setDaySheet(null)
  }

  if (locked) {
    return <LockScreen onUnlock={() => setLocked(false)} />
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>{TABS.find((t) => t.key === tab)?.label ?? '月汐'}</h1>
        <button className="icon-btn" onClick={() => setTab('settings')} aria-label="设置">
          ⚙️
        </button>
      </header>

      {tab === 'home' && (
        <HomeScreen
          data={data}
          stats={stats}
          today={today}
          periodSet={periodSet}
          onPickDay={setDaySheet}
          onTogglePeriod={togglePeriod}
          onGotoAsk={() => setTab('ask')}
        />
      )}
      {tab === 'ask' && <AskScreen data={data} stats={stats} />}
      {tab === 'settings' && (
        <SettingsScreen
          data={data}
          stats={stats}
          onPatch={(p) => commit({ ...data, settings: { ...data.settings, ...p } })}
          onReplace={commit}
          show={show}
        />
      )}

      <nav className="tabbar">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={tab === t.key ? 'active' : ''}
            onClick={() => setTab(t.key)}
          >
            <span className="tab-icon">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
      <Toast message={msg} />

      <Modal
        open={!!daySheet}
        title={daySheet ? `${daySheet} 这一天` : ''}
        onClose={() => setDaySheet(null)}
      >
        {daySheet && (
          <DaySheet
            date={daySheet}
            isPeriodStart={data.periodRecords.includes(daySheet)}
            isPeriodDay={periodSet.has(daySheet)}
            onTogglePeriod={() => togglePeriod(daySheet)}
            onClose={() => setDaySheet(null)}
          />
        )}
      </Modal>
    </div>
  )
}

// ─────────────────────────────── 首页 ───────────────────────────────

function HomeScreen({
  data,
  stats,
  today,
  periodSet,
  onPickDay,
  onTogglePeriod,
  onGotoAsk,
}: {
  data: AppData
  stats: ReturnType<typeof computeStats>
  today: string
  periodSet: Set<string>
  onPickDay: (d: string) => void
  onTogglePeriod: (d: string) => void
  onGotoAsk: () => void
}) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date()
    return { y: d.getFullYear(), m: d.getMonth() }
  })

  const info = PHASE_INFO[stats.phase]
  const isPeriod = data.periodRecords.includes(today)

  const grid = useMemo(
    () => monthGrid(cursor.y, cursor.m, data.settings.weekStart),
    [cursor, data.settings.weekStart],
  )
  const weekNames =
    data.settings.weekStart === 1
      ? ['一', '二', '三', '四', '五', '六', '日']
      : ['日', '一', '二', '三', '四', '五', '六']

  const predicted = useMemo(() => {
    const s = new Set<string>()
    if (!stats.nextStart) return s
    for (let i = 0; i < stats.avgPeriod; i++) s.add(addDays(stats.nextStart, i))
    for (let i = 0; i < stats.avgPeriod; i++) {
      s.add(addDays(addDays(stats.nextStart, stats.avgCycle), i))
    }
    return s
  }, [stats])

  const fertile = useMemo(() => {
    const s = new Set<string>()
    if (!stats.fertileStart || !stats.fertileEnd) return s
    let d = stats.fertileStart
    while (d <= stats.fertileEnd) {
      s.add(d)
      d = addDays(d, 1)
    }
    return s
  }, [stats])

  const shift = (n: number) => {
    const d = new Date(cursor.y, cursor.m + n, 1)
    setCursor({ y: d.getFullYear(), m: d.getMonth() })
  }

  return (
    <div className="screen">
      {/* ── 阶段高亮（核心卡片） ── */}
      <section
        className="phase-hero"
        style={{
          background: `linear-gradient(135deg, ${info.grad[0]}, ${info.grad[1]})`,
          borderColor: info.color + '33',
        }}
      >
        <div className="phase-hero-top">
          <div>
            <div className="phase-eyebrow">
              {stats.phase === 'unknown' ? '还没有记录' : `今天处于`}
            </div>
            <div className="phase-name" style={{ color: info.color }}>
              <span aria-hidden>{info.emoji}</span> {info.name}
            </div>
            {stats.pregnantDays !== null && (
              <div className="phase-day" style={{ color: info.color }}>
                周期第 {stats.pregnantDays} 天
                {stats.daysUntilNext !== null && stats.daysUntilNext >= 0 && (
                  <> · 距下次经期 {stats.daysUntilNext} 天</>
                )}
              </div>
            )}
          </div>
          <button
            className={`btn ${isPeriod ? 'ghost' : ''}`}
            style={isPeriod ? undefined : { background: info.color }}
            onClick={() => onTogglePeriod(today)}
          >
            {isPeriod ? '取消经期' : '标记经期'}
          </button>
        </div>

        <p className="phase-summary">{info.summary}</p>

        <div className="phase-stat">
          <div>
            <span className="phase-stat-k">平均周期</span>
            <span className="phase-stat-v">{stats.avgCycle} 天</span>
          </div>
          <div>
            <span className="phase-stat-k">预测经期</span>
            <span className="phase-stat-v">
              {stats.nextStart ? stats.nextStart.slice(5) : '—'}
            </span>
          </div>
          <div>
            <span className="phase-stat-k">受孕窗口</span>
            <span className="phase-stat-v">
              {stats.fertileStart && stats.fertileEnd
                ? `${stats.fertileStart.slice(5)}~${stats.fertileEnd.slice(5)}`
                : '—'}
            </span>
          </div>
        </div>
      </section>

      {/* ── 日历（紧跟首页顶部，第一屏可见） ── */}
      <Card>
        <div className="cal-head">
          <button className="icon-btn" onClick={() => shift(-1)} aria-label="上一月">‹</button>
          <strong>
            {cursor.y} 年 {cursor.m + 1} 月
          </strong>
          <button className="icon-btn" onClick={() => shift(1)} aria-label="下一月">›</button>
        </div>

        <div className="cal-today">
          <span className="cal-today-date">今天 {today.slice(5).replace('-', '/')}</span>
          <span
            className="cal-today-phase"
            style={{ background: info.grad[0], borderColor: info.color, color: info.color }}
          >
            {info.emoji} {info.name}
          </span>
          {stats.pregnantDays !== null && stats.phase !== 'unknown' && (
            <span className="cal-today-day">周期第 {stats.pregnantDays} 天</span>
          )}
        </div>

        <div className="cal-grid">
          {weekNames.map((w) => (
            <div key={w} className="cal-weekday">{w}</div>
          ))}
          {grid.map((d) => {
            const out = Number(d.slice(0, 4)) !== cursor.y || Number(d.slice(5, 7)) - 1 !== cursor.m
            const cls = ['cal-cell']
            if (out) cls.push('out')
            if (d === today) cls.push('today')
            if (periodSet.has(d)) cls.push('period')
            else if (predicted.has(d)) cls.push('predicted')
            else if (fertile.has(d)) cls.push('fertile')
            if (stats.ovulation === d) cls.push('ovulation')
            return (
              <button
                key={d}
                className={cls.join(' ')}
                onClick={() => onPickDay(d)}
                title={d === today ? `今天 · ${info.name}` : d}
              >
                {Number(d.slice(8, 10))}
                {d === today && (
                  <i className="dot phase-dot" style={{ background: info.color }} />
                )}
              </button>
            )
          })}
        </div>

        <div className="legend-row">
          {LEGEND.map((l) => (
            <span key={l.key} className="legend-item">
              <i
                style={{
                  background: l.swatch,
                  borderColor: l.border === 'transparent' ? 'transparent' : l.border,
                }}
              />
              {l.label}
            </span>
          ))}
          <span className="legend-item">
            <i className="legend-today" />
            今天
          </span>
        </div>
      </Card>

      {/* ── 阶段症状详述 ── */}
      <Card title={`${info.emoji} ${info.name} · 身体会有什么`}>
        <ul className="sym-list">
          {info.symptoms.map((s) => (
            <li key={s}>
              <span className="sym-dot" style={{ background: info.color }} />
              {s}
            </li>
          ))}
        </ul>
      </Card>

      <Card title="可以这样应对">
        <ul className="sym-list advice">
          {info.advice.map((s) => (
            <li key={s}>
              <span className="sym-dot ok" />
              {s}
            </li>
          ))}
        </ul>
        {info.mood && (
          <p className="phase-mood" style={{ borderColor: info.color + '44', marginBottom: 0 }}>
            💭 {info.mood}
          </p>
        )}
      </Card>

      {/* ── 预测窗口 ── */}
      {stats.lastStart && (
        <Card title="本周期预测">
          <div className="pred-grid">
            <PredItem
              label="预测经期"
              value={stats.nextStart && stats.nextEnd ? `${stats.nextStart.slice(5)} ~ ${stats.nextEnd.slice(5)}` : '—'}
              color="#ff9800"
            />
            <PredItem
              label="受孕窗口"
              value={stats.fertileStart && stats.fertileEnd ? `${stats.fertileStart.slice(5)} ~ ${stats.fertileEnd.slice(5)}` : '—'}
              color="#00acc1"
            />
            <PredItem label="排卵日" value={stats.ovulation ? stats.ovulation.slice(5) : '—'} color="#00838f" />
          </div>
          {stats.irregular && (
            <p className="warn-text">历史周期波动 ≥8 天，预测日期可能偏差较大，建议以身体信号为准。</p>
          )}
        </Card>
      )}

      <button className="btn btn-block" onClick={onGotoAsk}>
        有疑问？问问 AI 健康助手 →
      </button>
    </div>
  )
}

function PredItem({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="pred-item">
      <i style={{ background: color }} />
      <div>
        <div className="pred-label">{label}</div>
        <div className="pred-value">{value}</div>
      </div>
    </div>
  )
}

function DaySheet({
  date,
  isPeriodStart,
  isPeriodDay,
  onTogglePeriod,
  onClose,
}: {
  date: string
  isPeriodStart: boolean
  isPeriodDay: boolean
  onTogglePeriod: () => void
  onClose: () => void
}) {
  const isFuture = date > todayStr()
  return (
    <>
      <p className="muted" style={{ marginTop: 0 }}>
        {isPeriodStart
          ? '这一天已标记为「经期开始」，用于推算周期。'
          : isPeriodDay
            ? '这一天落在经期内（由起始日推算得出）。'
            : '还没有标记。如果这天是月经第一天，点下面的按钮。'}
      </p>
      {isFuture ? (
        <p className="error-text">未来的日期不能标记为经期开始。</p>
      ) : (
        <button
          className={`btn btn-block ${isPeriodStart ? 'secondary' : ''}`}
          onClick={onTogglePeriod}
        >
          {isPeriodStart ? '取消「经期开始」标记' : '标记为经期开始'}
        </button>
      )}
      <button className="btn ghost btn-block" style={{ marginTop: 10 }} onClick={onClose}>
        关闭
      </button>
    </>
  )
}
