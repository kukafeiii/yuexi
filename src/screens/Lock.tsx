import { useState } from 'react'
import { getStoredPassword, verifyPassword } from '../lib/storage'

export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [pwd, setPwd] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    if (busy) return
    setBusy(true)
    setErr('')
    const stored = getStoredPassword()
    if (!stored) {
      onUnlock()
      return
    }
    const ok = await verifyPassword(pwd, stored)
    setBusy(false)
    if (ok) {
      setPwd('')
      onUnlock()
    } else {
      setErr('密码不正确')
    }
  }

  return (
    <div className="lock-screen">
      <img className="logo" src="./logo.png" alt="" />
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 6 }}>应用已锁定</div>
        <div className="muted">请输入密码继续</div>
      </div>
      <input
        className="input"
        type="password"
        inputMode="numeric"
        placeholder="请输入密码"
        value={pwd}
        autoFocus
        onChange={(e) => setPwd(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && submit()}
        style={{ maxWidth: 260, textAlign: 'center' }}
      />
      {err && <div className="error-text">{err}</div>}
      <button className="btn" style={{ minWidth: 160 }} onClick={submit} disabled={busy}>
        {busy ? '验证中…' : '解锁'}
      </button>
      <p className="muted" style={{ fontSize: 12, textAlign: 'center', maxWidth: 280 }}>
        数据仅保存在本机，忘记密码将无法恢复（可清除应用数据重置）。
      </p>
    </div>
  )
}
