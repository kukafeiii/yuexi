import { useEffect, useRef, useState } from 'react'
import type { AppData, Settings, ThemeKey } from '../lib/types'
import type { CycleStats } from '../lib/cycle'
import { Card, Modal, Switch } from '../components/ui'
import {
  getStoredPassword,
  hashPassword,
  setStoredPassword,
  verifyPassword,
} from '../lib/storage'
import { backupFileName, decryptBackup, encryptBackup, type BackupEnvelope } from '../lib/backup'
import { APP_VERSION, githubLabel, openGithub } from '../lib/appInfo'

const THEMES: { key: ThemeKey; label: string }[] = [
  { key: 'pink', label: '樱粉' },
  { key: 'purple', label: '紫罗兰' },
  { key: 'blue', label: '晴蓝' },
  { key: 'green', label: '青竹' },
  { key: 'dark', label: '暗夜' },
]

export function SettingsScreen({
  data,
  stats,
  onPatch,
  onReplace,
  show,
}: {
  data: AppData
  stats: CycleStats
  onPatch: (p: Partial<Settings>) => void
  onReplace: (d: AppData) => void
  show: (m: string) => void
}) {
  const [modal, setModal] = useState<'password' | 'backup' | 'restore' | 'about' | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  return (
    <div className="screen">
      <Card title="周期设置">
        <NumberField
          label="经期天数"
          hint="每次月经持续的天数，用来在日历上展开经期范围"
          value={data.settings.periodDays}
          min={2}
          max={10}
          unit="天"
          onCommit={(n) => onPatch({ periodDays: n })}
        />
        <NumberField
          label="周期长度"
          hint={`两次月经第一天之间的天数。已记录 ${stats.cycleCount} 次，按历史推算实际用 ${stats.avgCycle} 天；此值用于记录不足时的默认值`}
          value={data.settings.cycleLength}
          min={20}
          max={40}
          unit="天"
          onCommit={(n) => onPatch({ cycleLength: n })}
        />
        <button
          className="btn ghost btn-block"
          style={{ marginTop: 4 }}
          onClick={() => {
            onPatch({ periodDays: 5, cycleLength: 28 })
            show('已恢复默认 5 天 / 28 天')
          }}
        >
          恢复默认（5 天 / 28 天）
        </button>
      </Card>

      <Card title="外观">
        <div className="chip-group">
          {THEMES.map((t) => (
            <button
              key={t.key}
              className={`chip${data.settings.theme === t.key ? ' on' : ''}`}
              onClick={() => onPatch({ theme: t.key })}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="list-item" style={{ marginTop: 12 }}>
          <span className="label">周一作为一周开始</span>
          <Switch
            on={data.settings.weekStart === 1}
            onChange={(v) => onPatch({ weekStart: v ? 1 : 0 })}
          />
        </div>
      </Card>

      <Card title="隐私与安全">
        <div className="list-item">
          <div>
            <div className="label">应用密码锁</div>
            <div className="muted" style={{ fontSize: 12 }}>
              {getStoredPassword() ? '已设置密码' : '未设置密码'}
            </div>
          </div>
          <Switch
            on={data.settings.privacyLock}
            onChange={(v) => {
              if (v && !getStoredPassword()) setModal('password')
              else onPatch({ privacyLock: v })
            }}
          />
        </div>
        <div className="list-item" onClick={() => setModal('password')}>
          <span className="label">{getStoredPassword() ? '修改密码' : '设置密码'}</span>
          <span className="value">›</span>
        </div>
      </Card>

      <Card title="数据">
        <div className="list-item" onClick={() => setModal('backup')}>
          <span className="label">导出加密备份</span>
          <span className="value">›</span>
        </div>
        <div className="list-item" onClick={() => setModal('restore')}>
          <span className="label">从备份恢复</span>
          <span className="value">›</span>
        </div>
        <div
          className="list-item"
          onClick={() => {
            if (!confirm('确定清空所有记录？此操作不可撤销。')) return
            localStorage.removeItem('yueji_data_v2')
            onReplace({ periodRecords: [], dailyRecords: {}, settings: data.settings })
            show('已清空')
          }}
        >
          <span className="label" style={{ color: 'var(--c-danger)' }}>清空所有数据</span>
          <span className="value">›</span>
        </div>
      </Card>

      <Card title="AI 助手">
        <div className="list-item">
          <div>
            <div className="label">使用在线大模型</div>
            <div className="muted" style={{ fontSize: 12 }}>
              {data.settings.ai.enabled
                ? data.settings.ai.apiKey.trim()
                  ? `${data.settings.ai.model}`
                  : '已开启，但还没填 API Key'
                : '关闭时使用内置离线知识库'}
            </div>
          </div>
          <Switch
            on={data.settings.ai.enabled}
            onChange={(v) =>
              onPatch({ ai: { ...data.settings.ai, enabled: v } })
            }
          />
        </div>
        {data.settings.ai.enabled && (
          <>
            <div className="field" style={{ marginTop: 12 }}>
              <label>API 地址</label>
              <input
                className="input"
                value={data.settings.ai.endpoint}
                placeholder="https://api.openai.com/v1/chat/completions"
                onChange={(e) =>
                  onPatch({ ai: { ...data.settings.ai, endpoint: e.target.value } })
                }
              />
            </div>
            <div className="field">
              <label>模型名</label>
              <input
                className="input"
                value={data.settings.ai.model}
                placeholder="gpt-4o-mini"
                onChange={(e) => onPatch({ ai: { ...data.settings.ai, model: e.target.value } })}
              />
            </div>
            <div className="field">
              <label>API Key</label>
              <input
                className="input"
                type="password"
                value={data.settings.ai.apiKey}
                placeholder="sk-…"
                onChange={(e) => onPatch({ ai: { ...data.settings.ai, apiKey: e.target.value } })}
              />
            </div>
            <p className="muted" style={{ fontSize: 12, lineHeight: 1.6, margin: 0 }}>
              Key 只保存在本机 localStorage，不上传到任何第三方。开启后需在 AndroidManifest
              里加回 INTERNET 权限——当前版本为了纯离线已经移除，所以在线模式只在浏览器/开发环境生效。
              兼容 OpenAI 格式的任意接口（DeepSeek、Moonshot、通义、自建 one-api 等）。
            </p>
          </>
        )}
      </Card>

      <Card title="关于">
        <div className="list-item" onClick={() => setModal('about')}>
          <span className="label">应用信息</span>
          <span className="value">v{APP_VERSION}</span>
        </div>
        <div className="list-item" onClick={githubLabel() ? openGithub : undefined}>
          <span className="label">GitHub</span>
          <span className="value">{githubLabel() || '未配置'}</span>
        </div>
      </Card>

      <Modal open={modal === 'password'} title="设置密码" onClose={() => setModal(null)}>
        <PasswordForm
          hasExisting={!!getStoredPassword()}
          onDone={(ok) => {
            setModal(null)
            if (ok) {
              onPatch({ privacyLock: true })
              show('密码已保存')
            }
          }}
        />
      </Modal>

      <Modal open={modal === 'backup'} title="导出加密备份" onClose={() => setModal(null)}>
        <BackupForm
          data={data}
          onDone={() => {
            setModal(null)
            show('备份已导出')
          }}
        />
      </Modal>

      <Modal open={modal === 'restore'} title="从备份恢复" onClose={() => setModal(null)}>
        <RestoreForm
          onDone={(restored) => {
            setModal(null)
            if (restored) {
              onReplace(restored)
              show('已恢复备份')
            }
          }}
        />
      </Modal>

      <Modal open={modal === 'about'} title="应用信息" onClose={() => setModal(null)}>
        <div className="list-item"><span className="label">版本</span><span className="value">v{APP_VERSION}</span></div>
        <div className="list-item"><span className="label">数据存储</span><span className="value">仅本机</span></div>
        <div className="list-item"><span className="label">联网</span><span className="value">不需要</span></div>
        <div className="list-item" onClick={githubLabel() ? openGithub : undefined}>
          <span className="label">GitHub</span>
          <span className="value">{githubLabel() || '未配置'}</span>
        </div>
        <p className="muted" style={{ fontSize: 12, marginTop: 12 }}>
          所有记录保存在设备本地存储中，不上传任何服务器。应用本身不申请网络权限。
        </p>
      </Modal>
    </div>
  )
}

function NumberField({
  label,
  hint,
  value,
  min,
  max,
  unit,
  onCommit,
}: {
  label: string
  hint?: string
  value: number
  min: number
  max: number
  unit: string
  onCommit: (n: number) => void
}) {
  // 本地保留字符串，允许用户边输边改；失焦/回车时才校验落库
  const [text, setText] = useState(String(value))
  const [err, setErr] = useState('')

  useEffect(() => {
    setText(String(value))
    setErr('')
  }, [value])

  function commit() {
    const n = Number(text)
    if (!Number.isInteger(n)) return setErr('请输入整数')
    if (n < min || n > max) return setErr(`范围 ${min}–${max}`)
    setErr('')
    onCommit(n)
  }

  const step = (d: number) => {
    const n = Math.min(max, Math.max(min, (Number(text) || value) + d))
    setText(String(n))
    setErr('')
    onCommit(n)
  }

  return (
    <div className="field">
      <label>{label}</label>
      <div className="num-row">
        <button className="num-step" onClick={() => step(-1)} aria-label="减一">−</button>
        <input
          className="input num-input"
          inputMode="numeric"
          value={text}
          onChange={(e) => setText(e.target.value.replace(/[^\d]/g, ''))}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
          }}
        />
        <span className="num-unit">{unit}</span>
        <button className="num-step" onClick={() => step(1)} aria-label="加一">+</button>
      </div>
      {err ? (
        <p className="error-text" style={{ marginTop: 6 }}>{err}</p>
      ) : (
        hint && <p className="hint-text">{hint}</p>
      )}
    </div>
  )
}

function PasswordForm({ hasExisting, onDone }: { hasExisting: boolean; onDone: (ok: boolean) => void }) {
  const [old, setOld] = useState('')
  const [p1, setP1] = useState('')
  const [p2, setP2] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function save() {
    setErr('')
    if (p1.length < 4) return setErr('密码至少 4 位')
    if (p1 !== p2) return setErr('两次输入不一致')
    setBusy(true)
    if (hasExisting) {
      const stored = getStoredPassword()
      if (stored && !(await verifyPassword(old, stored))) {
        setBusy(false)
        return setErr('当前密码不正确')
      }
    }
    setStoredPassword(await hashPassword(p1))
    setBusy(false)
    onDone(true)
  }

  return (
    <>
      {hasExisting && (
        <div className="field">
          <label>当前密码</label>
          <input className="input" type="password" value={old} onChange={(e) => setOld(e.target.value)} />
        </div>
      )}
      <div className="field">
        <label>新密码</label>
        <input className="input" type="password" value={p1} onChange={(e) => setP1(e.target.value)} />
      </div>
      <div className="field">
        <label>再输一次</label>
        <input className="input" type="password" value={p2} onChange={(e) => setP2(e.target.value)} />
      </div>
      {err && <div className="error-text">{err}</div>}
      <button className="btn btn-block" style={{ marginTop: 10 }} onClick={save} disabled={busy}>
        {busy ? '处理中…' : '保存'}
      </button>
      <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>
        密码经 PBKDF2-SHA256 20 万轮派生后本地存储，无法从存储值还原明文。
      </p>
    </>
  )
}

function BackupForm({ data, onDone }: { data: AppData; onDone: () => void }) {
  const [pwd, setPwd] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function go() {
    if (pwd.length < 4) return setErr('备份密码至少 4 位')
    setBusy(true)
    try {
      const env = await encryptBackup(data, pwd)
      const blob = new Blob([JSON.stringify(env, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = backupFileName()
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 3000)
      setBusy(false)
      onDone()
    } catch (e) {
      setBusy(false)
      setErr('导出失败：' + (e as Error).message)
    }
  }

  return (
    <>
      <p className="muted" style={{ marginTop: 0 }}>
        备份文件使用 AES-GCM-256 加密，导出后只有掌握此密码才能恢复。
      </p>
      <div className="field">
        <label>备份密码</label>
        <input className="input" type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} />
      </div>
      {err && <div className="error-text">{err}</div>}
      <button className="btn btn-block" style={{ marginTop: 10 }} onClick={go} disabled={busy}>
        {busy ? '加密中…' : '导出'}
      </button>
    </>
  )
}

function RestoreForm({ onDone }: { onDone: (d: AppData | null) => void }) {
  const [text, setText] = useState('')
  const [pwd, setPwd] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function go() {
    setErr('')
    let env: BackupEnvelope
    try {
      env = JSON.parse(text)
    } catch {
      return setErr('备份文件内容不是合法 JSON')
    }
    setBusy(true)
    try {
      const restored = await decryptBackup(env, pwd)
      setBusy(false)
      onDone(restored)
    } catch (e) {
      setBusy(false)
      setErr((e as Error).message)
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".yja,.json,application/json"
        style={{ display: 'none' }}
        onChange={async (e) => {
          const f = e.target.files?.[0]
          if (!f) return
          setText(await f.text())
        }}
      />
      <button className="btn secondary btn-block" onClick={() => inputRef.current?.click()}>
        选择备份文件
      </button>
      <div className="field" style={{ marginTop: 14 }}>
        <label>备份密码</label>
        <input className="input" type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} />
      </div>
      {err && <div className="error-text">{err}</div>}
      <button className="btn btn-block" style={{ marginTop: 10 }} onClick={go} disabled={busy || !text}>
        {busy ? '解密中…' : '恢复'}
      </button>
      <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>
        恢复会覆盖当前所有记录，请先自行备份。
      </p>
    </>
  )
}
