import puppeteer from 'puppeteer-core'
import { mkdirSync, writeFileSync } from 'node:fs'

// 浏览器可执行文件：默认 Windows Edge，可用 CHROME_PATH 覆盖（Chrome / Chromium 都行）
const EDGE = process.env.CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8788/'
const OUT = process.env.SHOTS_DIR || 'shots'
mkdirSync(OUT, { recursive: true })

const consoleErrors = []
const pageErrors = []
const failedReqs = []

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'],
  defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2 },
})

const page = await browser.newPage()
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text())
})
page.on('pageerror', (e) => pageErrors.push(e.message))
page.on('requestfailed', (r) => failedReqs.push(`${r.url()} :: ${r.failure()?.errorText}`))

async function shot(name) {
  await new Promise((r) => setTimeout(r, 400))
  await page.screenshot({ path: `${OUT}/${name}.png` })
  console.log(`  shot ${name}`)
}

async function clickTab(label) {
  const ok = await page.evaluate((lb) => {
    const btns = Array.from(document.querySelectorAll('.tabbar button'))
    const b = btns.find((x) => x.textContent?.includes(lb))
    if (b) { b.click(); return true }
    return false
  }, label)
  if (!ok) console.log(`  !! 找不到 tab ${label}`)
  await new Promise((r) => setTimeout(r, 300))
  return ok
}

// 预置数据：三次月经，今天落在卵泡期后面一段
await page.goto(BASE, { waitUntil: 'networkidle0' })
await page.evaluate(() => {
  const d = new Date()
  const iso = (x) =>
    `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
  const back = (n) => {
    const x = new Date(d)
    x.setDate(x.getDate() - n)
    return iso(x)
  }
  localStorage.setItem(
    'yueji_data_v2',
    JSON.stringify({
      periodRecords: [back(85), back(57), back(28)],
      dailyRecords: {},
      settings: {
        periodDays: 5,
        cycleLength: 28,
        theme: 'pink',
        privacyLock: false,
        weekStart: 1,
      },
    }),
  )
})
await page.reload({ waitUntil: 'networkidle0' })
await shot('01-home-follicular')

// 阶段文字核对
const phaseText = await page.evaluate(() => ({
  name: document.querySelector('.phase-name')?.textContent?.trim(),
  day: document.querySelector('.phase-day')?.textContent?.trim(),
  symCount: document.querySelectorAll('.sym-list li').length,
  calTodayPhase: document.querySelector('.cal-today-phase')?.textContent?.trim(),
  calTodayDate: document.querySelector('.cal-today-date')?.textContent?.trim(),
}))
console.log('  phase:', JSON.stringify(phaseText))

// 图例与日历格子配色一致性（用户明确要求）
const legendCheck = await page.evaluate(() => {
  const targets = [
    ['period', '经期'],
    ['predicted', '预测经期'],
    ['fertile', '受孕窗口'],
    ['ovulation', '排卵日'],
  ]
  const cells = Array.from(document.querySelectorAll('.cal-cell'))
  const out = []
  for (const [cls, label] of targets) {
    const cell = cells.find((c) => c.classList.contains(cls))
    const legend = Array.from(document.querySelectorAll('.legend-item')).find((s) =>
      s.textContent?.includes(label),
    )
    const swatch = legend?.querySelector('i')
    const cs = cell ? getComputedStyle(cell) : null
    const ss = swatch ? getComputedStyle(swatch) : null
    out.push({
      cls,
      present: !!cell,
      cellBg: cs?.backgroundColor,
      cellColor: cs?.color,
      swatchBg: ss?.backgroundColor,
      swatchBorder: ss?.borderColor,
      sameBg: cs && ss ? cs.backgroundColor === ss.backgroundColor : null,
    })
  }
  return out
})
console.log('  legend-vs-cell:', JSON.stringify(legendCheck, null, 0))

// 横向溢出
const overflow = await page.evaluate(() => ({
  scrollW: document.documentElement.scrollWidth,
  clientW: document.documentElement.clientWidth,
}))
console.log('  overflow:', JSON.stringify(overflow))

// 切换到排卵期（把最后一次经期推后到 14 天前 → 今天应在受孕窗口）
await page.evaluate(() => {
  const d = new Date()
  const iso = (x) =>
    `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
  const back = (n) => {
    const x = new Date(d)
    x.setDate(x.getDate() - n)
    return iso(x)
  }
  const raw = JSON.parse(localStorage.getItem('yueji_data_v2'))
  raw.periodRecords = [back(71), back(43), back(14)]
  localStorage.setItem('yueji_data_v2', JSON.stringify(raw))
})
await page.reload({ waitUntil: 'networkidle0' })
await shot('02-home-ovulation')
console.log('  ovulation phase:', await page.evaluate(() => document.querySelector('.phase-name')?.textContent?.trim()))

// 经期当天
await page.evaluate(() => {
  const d = new Date()
  const iso = (x) =>
    `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
  const back = (n) => {
    const x = new Date(d)
    x.setDate(x.getDate() - n)
    return iso(x)
  }
  const raw = JSON.parse(localStorage.getItem('yueji_data_v2'))
  raw.periodRecords = [back(56), back(28), back(1)]
  localStorage.setItem('yueji_data_v2', JSON.stringify(raw))
})
await page.reload({ waitUntil: 'networkidle0' })
await shot('03-home-period')
console.log('  period phase:', await page.evaluate(() => document.querySelector('.phase-name')?.textContent?.trim()))

// 滚动到日历
await page.evaluate(() => {
  const sc = document.querySelector('.screen')
  sc.scrollTop = 0
})
await shot('04-calendar')

// 点日历格子 → 底部弹层
const picked = await page.evaluate(() => {
  const cells = Array.from(document.querySelectorAll('.cal-cell:not(.out)'))
  const c = cells[Math.floor(cells.length / 2)]
  if (!c) return false
  c.click()
  return true
})
console.log('  pick day cell:', picked)
await shot('05-daysheet')
await page.evaluate(() => {
  const b = Array.from(document.querySelectorAll('.modal button')).find((x) => x.textContent?.includes('关闭'))
  b?.click()
})

// 问答页
await clickTab('问答')
await shot('06-ask-empty')

// 点一个快捷问题
const asked = await page.evaluate(() => {
  const b = Array.from(document.querySelectorAll('.chip')).find((x) => x.textContent?.includes('痛经'))
  if (!b) return false
  b.click()
  return true
})
console.log('  ask quick question:', asked)
await new Promise((r) => setTimeout(r, 700))
await shot('07-ask-answer')

const bubble = await page.evaluate(() => {
  const b = Array.from(document.querySelectorAll('.bubble.assistant')).pop()
  return b ? b.textContent?.slice(0, 120) : null
})
console.log('  answer head:', bubble)

// React 受控组件的正确写值方式：走 native setter + 原生 input 事件
await page.evaluate(() => {
  const setNative = (el, value) => {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
    const desc = Object.getOwnPropertyDescriptor(proto, 'value')
    desc.set.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }
  window.__setNative = setNative
})

// 问一个知识库没有的问题
await page.evaluate(() => {
  const inp = document.querySelector('.ask-input .input')
  window.__setNative(inp, '今天适合洗头吗')
})
await page.evaluate(() => {
  const inp = document.querySelector('.ask-input .input')
  inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
})
await new Promise((r) => setTimeout(r, 700))
await shot('08-ask-miss')
console.log('  miss answer:', await page.evaluate(() => Array.from(document.querySelectorAll('.bubble.assistant')).pop()?.textContent?.slice(0, 90)))

// 设置页
await clickTab('设置')
await shot('09-settings')

// 测试数字输入（必须用真实键盘：合成事件改 value 会与 React 状态时序打架）
const focused = await page.evaluate(() => {
  const input = document.querySelector('.num-input')
  if (!input) return false
  input.focus()
  input.select()
  return document.activeElement === input
})
if (!focused) console.log('  !! 数字输入框无法获得焦点')
await page.keyboard.type('7')
await new Promise((r) => setTimeout(r, 200))
console.log('  input value:', await page.evaluate(() => document.querySelector('.num-input').value))
await page.evaluate(() => document.querySelector('.num-input').blur())
console.log('  number input: typed 7')
await new Promise((r) => setTimeout(r, 500))
console.log('  saved periodDays:', await page.evaluate(() => JSON.parse(localStorage.getItem('yueji_data_v2')).settings.periodDays))

// 越界校验
await page.click('.num-input')
await page.evaluate(() => document.querySelector('.num-input').select())
await page.keyboard.type('99')
await new Promise((r) => setTimeout(r, 150))
await page.evaluate(() => document.querySelector('.num-input').blur())
await new Promise((r) => setTimeout(r, 300))
await shot('10-num-invalid')
console.log('  invalid err:', await page.evaluate(() => document.querySelector('.error-text')?.textContent?.trim()))
console.log('  periodDays still:', await page.evaluate(() => JSON.parse(localStorage.getItem('yueji_data_v2')).settings.periodDays))

// AI 联网设置展开
await page.evaluate(() => {
  const items = Array.from(document.querySelectorAll('.list-item'))
  const it = items.find((x) => x.textContent?.includes('使用在线大模型'))
  const sw = it?.querySelector('.switch')
  sw?.click()
})
await new Promise((r) => setTimeout(r, 400))
await page.evaluate(() => {
  const sc = document.querySelector('.screen')
  sc.scrollTop = sc.scrollHeight * 0.62
})
await shot('11-settings-ai')

// 暗色
await page.evaluate(() => {
  const raw = JSON.parse(localStorage.getItem('yueji_data_v2'))
  raw.settings.theme = 'dark'
  raw.settings.periodDays = 5
  localStorage.setItem('yueji_data_v2', JSON.stringify(raw))
})
await page.reload({ waitUntil: 'networkidle0' })
await shot('12-dark-home')

// 逐 tab 溢出复查
const overflows = {}
for (const lb of ['首页', '问答', '设置']) {
  await clickTab(lb)
  overflows[lb] = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  }))
}
console.log('  per-tab overflow:', JSON.stringify(overflows))

await browser.close()

writeFileSync(`${OUT}/console.log.txt`, JSON.stringify({ consoleErrors, pageErrors, failedReqs }, null, 2))
console.log('\n--- console errors ---')
console.log(consoleErrors.length ? consoleErrors.join('\n') : '(none)')
console.log('--- page errors ---')
console.log(pageErrors.length ? pageErrors.join('\n') : '(none)')
console.log('--- failed requests ---')
console.log(failedReqs.length ? failedReqs.join('\n') : '(none)')
