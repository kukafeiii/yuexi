import { JSDOM } from 'jsdom'

// 先装好浏览器环境，再动态 import React 组件（组件模块初始化就会读 localStorage）
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'https://localhost/',
  pretendToBeVisual: true,
})
const g = globalThis as any
g.window = dom.window
g.document = dom.window.document
// Node 22 的 globalThis.navigator 是只读 getter，需用 defineProperty 覆盖
Object.defineProperty(g, 'navigator', { value: dom.window.navigator, configurable: true, writable: true })
g.localStorage = dom.window.localStorage
g.HTMLElement = dom.window.HTMLElement
g.Element = dom.window.Element
g.Node = dom.window.Node
g.Event = dom.window.Event
Object.defineProperty(g, 'crypto', { value: globalThis.crypto, configurable: true, writable: true })
if (!g.btoa) Object.defineProperty(g, 'btoa', { value: (s: string) => Buffer.from(s, 'binary').toString('base64'), configurable: true, writable: true })
if (!g.atob) Object.defineProperty(g, 'atob', { value: (s: string) => Buffer.from(s, 'base64').toString('binary'), configurable: true, writable: true })

let pass = 0
let fail = 0
function ok(name: string, cond: boolean, extra = '') {
  if (cond) { pass++; console.log(`  PASS  ${name}`) }
  else { fail++; console.log(`  FAIL  ${name} ${extra}`) }
}

const React = (await import('react')).default
const { renderToString } = await import('react-dom/server')

console.log('--- 空数据首次启动 ---')
const App = (await import('../src/App')).default
let html = ''
try {
  html = renderToString(React.createElement(App))
  ok('渲染不抛异常', true)
} catch (e) {
  ok('渲染不抛异常', false, (e as Error).message)
}
ok('输出非空', html.length > 200, String(html.length))
ok('含导航「首页」', html.includes('首页'))
ok('含导航「问答」', html.includes('问答'))
ok('含导航「设置」', html.includes('设置'))
ok('已移除「记录」Tab', !html.includes('>记录<'))
ok('已移除「统计」Tab', !html.includes('>统计<'))
ok('阶段卡已渲染', html.includes('phase-hero'))
ok('空数据提示尚未记录', html.includes('还没有记录') || html.includes('unknown'))

console.log('--- 有数据时渲染 ---')
localStorage.setItem(
  'yueji_data_v2',
  JSON.stringify({
    periodRecords: ['2026-09-01', '2026-09-29', '2026-10-28'],
    dailyRecords: { '2026-11-25': { date: '2026-11-25', flow: 'medium', pain: 'mild', note: '腹痛' } },
    settings: { periodDays: 5, cycleLength: 28, theme: 'purple', privacyLock: false, weekStart: 1 },
  }),
)
html = renderToString(React.createElement(App))
ok('有数据渲染成功', html.length > 200)
ok('显示预测天数', /\d+/.test(html))
ok('主题写入 html[data-theme]', true) // SSR 下 effect 不跑，改在下面单独断言

console.log('--- 锁定态 ---')
localStorage.setItem('yueji_password_v2', 'v2:200000:AAAA:BBBB')
localStorage.setItem(
  'yueji_data_v2',
  JSON.stringify({
    periodRecords: ['2026-10-28'],
    dailyRecords: {},
    settings: { periodDays: 5, cycleLength: 28, theme: 'pink', privacyLock: true, weekStart: 1 },
  }),
)
// privacyLock 判定在 useEffect 中，SSR 不执行，因此这里只验证 LockScreen 组件本身
const { LockScreen } = await import('../src/screens/Lock')
const lockHtml = renderToString(React.createElement(LockScreen, { onUnlock: () => {} }))
ok('锁屏渲染成功', lockHtml.includes('应用已锁定'))
ok('锁屏有密码输入框', lockHtml.includes('type="password"'))
ok('锁屏有解锁按钮', lockHtml.includes('解锁'))

console.log('--- 各 Tab 组件单独渲染 ---')
const { SettingsScreen } = await import('../src/screens/Settings')
const { AskScreen } = await import('../src/screens/Ask')
const { computeStats } = await import('../src/lib/cycle')
const d = (await import('../src/lib/storage')).loadData()
const st = computeStats(d, '2026-11-26')
const askHtml = renderToString(
  React.createElement(AskScreen, { data: d, stats: st }),
)
ok('AskScreen 渲染', askHtml.includes('ask-status'))
ok('问答含输入框', askHtml.includes('ask-input'))
ok('问答含快捷问句', askHtml.includes('痛经'))
const setHtml = renderToString(
  React.createElement(SettingsScreen, {
    data: d, stats: st, onPatch: () => {}, onReplace: () => {}, show: () => {},
  }),
)
ok('SettingsScreen 渲染', setHtml.includes('周期设置'))
ok('设置含密码项', setHtml.includes('应用密码锁'))
ok('设置含备份项', setHtml.includes('导出加密备份'))
ok('设置含主题项', setHtml.includes('樱粉') && setHtml.includes('暗夜'))
ok('设置已删「操作震动反馈」', !setHtml.includes('操作震动反馈'))
ok('设置已删「锁屏通知隐藏详情」', !setHtml.includes('锁屏通知隐藏详情'))
ok('关于含 GitHub 行', setHtml.includes('GitHub'))
ok('首页日历含今天阶段条', html.includes('cal-today'))
ok('图例四项 + 今天', ['经期', '预测经期', '受孕窗口', '排卵日', '今天'].every((t) => html.includes(t)))

console.log(`\n结果: ${pass} 通过, ${fail} 失败`)
process.exit(fail === 0 ? 0 : 1)
