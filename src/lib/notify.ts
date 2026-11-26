import { useEffect } from 'react'
import type { CycleStats } from './cycle'

/**
 * 本地通知：使用 Web Notification API（Capacitor WebView 内需 LocalNotifications 插件，
 * 这里做能力探测式降级，无插件时静默跳过，不影响主流程）。
 */
export function useNotifications(stats: CycleStats, show: (m: string) => void) {
  useEffect(() => {
    if (!('Notification' in window)) return
    if (Notification.permission === 'default') {
      // 不主动弹权限，等用户第一次进来后静默请求
      const t = window.setTimeout(() => {
        Notification.requestPermission().catch(() => {})
      }, 3000)
      return () => window.clearTimeout(t)
    }
  }, [])

  // 每天只提醒一次
  useEffect(() => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return
    if (!stats.daysUntilNext && stats.daysUntilNext !== 0) return
    const today = new Date().toISOString().slice(0, 10)
    const lastKey = 'yueji_last_notified'
    try {
      if (localStorage.getItem(lastKey) === today) return
    } catch {
      return
    }

    let title = ''
    let body = ''
    if (stats.daysUntilNext === 1) {
      title = '明天预计来经'
      body = `按 ${stats.avgCycle} 天周期推算`
    } else if (stats.daysUntilNext === 0) {
      title = '今天预计来经'
      body = '记得标记实际情况'
    } else if (stats.phase === 'ovulation') {
      title = '处于易孕窗口'
      body = '注意避孕或备孕安排'
    }
    if (!title) return

    try {
      new Notification(title, { body, tag: 'yueji', silent: false })
      localStorage.setItem(lastKey, today)
    } catch {
      show('通知发送失败')
    }
  }, [stats.daysUntilNext, stats.phase, stats.avgCycle, show])
}
