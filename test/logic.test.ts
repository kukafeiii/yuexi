import { computeStats, expandPeriodDays, monthGrid } from '../src/lib/cycle.ts'
import { addDays, diffDays, todayStr } from '../src/lib/storage.ts'
import { DEFAULT_SETTINGS } from '../src/lib/types.ts'
import { encryptBackup, decryptBackup } from '../src/lib/backup.ts'

let pass = 0
let fail = 0
function ok(name: string, cond: boolean, extra = '') {
  if (cond) {
    pass++
    console.log(`  PASS  ${name}`)
  } else {
    fail++
    console.log(`  FAIL  ${name} ${extra}`)
  }
}

// WebCrypto 在 Node 22 里挂在 globalThis.crypto 上
console.log('--- 日期工具 ---')
ok('addDays 跨月', addDays('2026-01-30', 3) === '2026-02-02', addDays('2026-01-30', 3))
ok('addDays 跨年', addDays('2025-12-31', 1) === '2026-01-01')
ok('diffDays', diffDays('2026-01-01', '2026-01-29') === 28)
ok('diffDays 负值', diffDays('2026-03-01', '2026-02-25') === -4)

console.log('--- 日历格 ---')
const grid = monthGrid(2026, 1, 1) // 2026-02, 周一起
ok('42 格', grid.length === 42)
ok('首格是周一', new Date(grid[0] + 'T00:00:00').getDay() === 1, grid[0])
ok('包含 2/1', grid.includes('2026-02-01'))
ok('包含 2/28', grid.includes('2026-02-28'))

console.log('--- 周期统计 ---')
const base = {
  periodRecords: ['2026-09-01', '2026-09-29', '2026-10-28'],
  dailyRecords: {},
  settings: { ...DEFAULT_SETTINGS, periodDays: 5, cycleLength: 28 },
}
const s = computeStats(base, '2026-11-05')
ok('平均周期 28（(28+29)/2 四舍五入=29）', s.avgCycle === 29, String(s.avgCycle))
ok('lastStart', s.lastStart === '2026-10-28', String(s.lastStart))
ok('nextStart = last + 29', s.nextStart === '2026-11-26', String(s.nextStart))
ok('nextEnd', s.nextEnd === '2026-11-30', String(s.nextEnd))
ok('ovulation = next - 14', s.ovulation === '2026-11-12', String(s.ovulation))
ok('fertileStart = ovu - 5', s.fertileStart === '2026-11-07', String(s.fertileStart))
ok('fertileEnd = ovu + 1', s.fertileEnd === '2026-11-13', String(s.fertileEnd))
ok('daysUntilNext 21', s.daysUntilNext === 21, String(s.daysUntilNext))
ok('phase follicular（11-05 早于易孕起点 11-07）', s.phase === 'follicular', s.phase)
ok('不判定为不规则', s.irregular === false)
ok('history 长度 3', s.history.length === 3)
ok('第 2 次周期=28', s.history[1].cycle === 28, String(s.history[1].cycle))
ok('第 3 次周期=29', s.history[2].cycle === 29, String(s.history[2].cycle))

// 漏记场景：预测日已过，应顺延
const stale = {
  periodRecords: ['2026-01-01'],
  dailyRecords: {},
  settings: { ...DEFAULT_SETTINGS, cycleLength: 28 },
}
const s2 = computeStats(stale, '2026-06-15')
ok('漏记时 nextStart 仍在未来', !!s2.nextStart && s2.nextStart > '2026-06-15', String(s2.nextStart))

// 空数据
const s3 = computeStats({ periodRecords: [], dailyRecords: {}, settings: DEFAULT_SETTINGS }, '2026-06-15')
ok('无记录 phase unknown', s3.phase === 'unknown')
ok('无记录 nextStart null', s3.nextStart === null)
ok('无记录用默认周期 28', s3.avgCycle === 28, String(s3.avgCycle))

// 不规则检测
const irregular = {
  periodRecords: ['2026-01-01', '2026-01-22', '2026-03-01', '2026-04-10'],
  dailyRecords: {},
  settings: DEFAULT_SETTINGS,
}
const s4 = computeStats(irregular, '2026-05-01')
ok('波动≥8天判定不规则', s4.irregular === true, `cycles=${s4.history.map((h) => h.cycle).join(',')}`)

console.log('--- 经期展开 ---')
const set = expandPeriodDays(['2026-10-28'], 5)
ok('展开 5 天', set.size === 5, String(set.size))
ok('含起止', set.has('2026-10-28') && set.has('2026-11-01'))

console.log('--- 备份加密 ---')
const data = {
  periodRecords: ['2026-10-28'],
  dailyRecords: { '2026-10-28': { date: '2026-10-28', flow: 'medium' as const, note: '测试中文' } },
  settings: { ...DEFAULT_SETTINGS, theme: 'purple' as const },
}
const env = await encryptBackup(data, 'test1234')
ok('format = yja2', env.format === 'yja2')
ok('有 salt/iv/data', !!env.kdf.salt && !!env.iv && !!env.data)
ok('迭代 200000', env.kdf.iterations === 200000)
const back = await decryptBackup(env, 'test1234')
ok('还原 periodRecords', JSON.stringify(back.periodRecords) === JSON.stringify(data.periodRecords))
ok('还原中文备注', back.dailyRecords['2026-10-28'].note === '测试中文')
ok('还原主题', back.settings.theme === 'purple')

let wrongPwdRejected = false
try {
  await decryptBackup(env, 'wrongpass')
} catch (e) {
  wrongPwdRejected = (e as Error).message.includes('密码不正确')
}
ok('错误密码被拒', wrongPwdRejected)

let tamperedRejected = false
try {
  const t = { ...env, data: env.data.slice(0, -8) + 'AAAAAAAA' }
  await decryptBackup(t, 'test1234')
} catch {
  tamperedRejected = true
}
ok('篡改数据被拒', tamperedRejected)

let badFormatRejected = false
try {
  await decryptBackup({ ...env, format: 'other' }, 'test1234')
} catch (e) {
  badFormatRejected = (e as Error).message.includes('本应用')
}
ok('拒绝异种格式', badFormatRejected)

console.log(`\n结果: ${pass} 通过, ${fail} 失败`)
process.exit(fail === 0 ? 0 : 1)
