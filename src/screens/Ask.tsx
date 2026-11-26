import { useEffect, useRef, useState } from 'react'
import type { AppData } from '../lib/types'
import type { CycleStats } from '../lib/cycle'
import {
  answerLocal,
  askRemote,
  cycleContext,
  QUICK_ASKS,
  searchKb,
  type AiHit,
} from '../lib/ai'
import { Card } from '../components/ui'
import { PHASE_INFO } from '../lib/phaseInfo'

interface Msg {
  role: 'user' | 'assistant'
  content: string
  /** 命中本地知识库时的相关条目，用于展示「相关」 */
  hits?: AiHit[]
  /** 在线回答时标记来源 */
  source?: 'local' | 'online'
  error?: boolean
}

export function AskScreen({ data, stats }: { data: AppData; stats: CycleStats }) {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const cfg = data.settings.ai
  const online = cfg.enabled && !!cfg.apiKey.trim()

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [msgs, busy])

  async function send(q: string) {
    const text = q.trim()
    if (!text || busy) return
    setInput('')
    const next: Msg[] = [...msgs, { role: 'user', content: text }]
    setMsgs(next)
    setBusy(true)

    try {
      if (online) {
        const history = next.map((m) => ({ role: m.role, content: m.content }))
        const reply = await askRemote(cfg, history, cycleContext(stats))
        setMsgs([...next, { role: 'assistant', content: reply, source: 'online' }])
      } else {
        const { text: reply, hits } = answerLocal(text, stats)
        // 模拟一点点思考延迟，避免闪烁
        await new Promise((r) => setTimeout(r, 120))
        setMsgs([...next, { role: 'assistant', content: reply, hits, source: 'local' }])
      }
    } catch (e) {
      setMsgs([
        ...next,
        {
          role: 'assistant',
          content: `在线回答失败：${(e as Error).message}\n\n已切换到本地知识库：\n\n${answerLocal(text, stats).text}`,
          error: true,
          source: 'local',
        },
      ])
    } finally {
      setBusy(false)
    }
  }

  const info = PHASE_INFO[stats.phase]

  return (
    <div className="screen ask-screen">
      {/* 当前状态条 */}
      <div className="ask-status" style={{ background: `linear-gradient(135deg, ${info.grad[0]}, ${info.grad[1]})` }}>
        <span style={{ color: info.color, fontWeight: 600 }}>
          {info.emoji} {info.name}
        </span>
        <span className="muted" style={{ fontSize: 12 }}>
          {online ? '在线大模型' : '本地知识库'} · 已带上你的周期状态
        </span>
      </div>

      <div className="chat-list" ref={listRef}>
        {msgs.length === 0 && (
          <Card>
            <p className="card-title" style={{ marginTop: 0 }}>可以问我这些</p>
            <div className="chip-group" style={{ marginBottom: 14 }}>
              {QUICK_ASKS.map((q) => (
                <button key={q} className="chip" onClick={() => send(q)}>
                  {q}
                </button>
              ))}
            </div>
            <p className="muted" style={{ margin: 0, fontSize: 12, lineHeight: 1.6 }}>
              {online
                ? '当前使用你配置的在线大模型，回答会结合你的周期状态。'
                : '当前为完全离线的本地知识库，覆盖痛经、周期、排卵、避孕、常见妇科问题等 30 个高频话题。在「设置 → AI 助手」里可以填入自己的 API Key 启用在线大模型。'}
            </p>
          </Card>
        )}

        {msgs.map((m, i) => (
          <div key={i} className={`bubble-row ${m.role}`}>
            <div className={`bubble ${m.role} ${m.error ? 'error' : ''}`}>
              <Markdownish text={m.content} />
              {m.hits && m.hits.length > 1 && (
                <div className="bubble-hits">
                  {m.hits.slice(1).map((h) => (
                    <button key={h.entry.id} className="hit-chip" onClick={() => send(h.entry.q)}>
                      {h.entry.q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {busy && (
          <div className="bubble-row assistant">
            <div className="bubble assistant typing">
              <span /><span /><span />
            </div>
          </div>
        )}
      </div>

      <div className="ask-input">
        <input
          className="input"
          value={input}
          placeholder="描述你的问题…"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') send(input)
          }}
        />
        <button className="btn" disabled={!input.trim() || busy} onClick={() => send(input)}>
          发送
        </button>
      </div>
    </div>
  )
}

/** 极简 markdown：只处理 **粗体**、换行、• 列表、标题行 */
function Markdownish({ text }: { text: string }) {
  const lines = text.split('\n')
  return (
    <>
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} style={{ height: 8 }} />
        const parts = line.split(/(\*\*[^*]+\*\*)/g)
        return (
          <p key={i} className="md-line">
            {parts.map((p, j) =>
              p.startsWith('**') && p.endsWith('**') ? (
                <strong key={j}>{p.slice(2, -2)}</strong>
              ) : (
                <span key={j}>{p}</span>
              ),
            )}
          </p>
        )
      })}
    </>
  )
}

export { searchKb }
