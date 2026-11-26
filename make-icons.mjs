/**
 * 生成应用图标与启动图（SVG → PNG，全部矢量自制，无第三方素材）
 *
 *   node make-icons.mjs
 *
 * 产出：
 *   android/app/src/main/res/mipmap-{mdpi..xxxhdpi}/ic_launcher.png        全幅方形（可被系统裁成任意形状）
 *   android/app/src/main/res/mipmap-{mdpi..xxxhdpi}/ic_launcher_round.png  圆形
 *   android/app/src/main/res/mipmap-{mdpi..xxxhdpi}/ic_launcher_foreground.png  adaptive icon 前景（透明底）
 *   android/app/src/main/res/drawable-.../splash.png                      启动图
 *   public/logo.png                                                        应用内 logo
 */
import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'

const RES = 'android/app/src/main/res'
const PINK_TOP = '#f2457e'
const PINK_BOTTOM = '#c2185b'

/** 月牙 + 周期点：纯几何构造，cover = 图形直径占画布的比例 */
function crescent(size, cover) {
  const c = size / 2
  const r = (size * cover) / 2 // 外接半径
  const moonR = r * 0.86
  const cutR = r * 0.75
  const cutDx = r * 0.40
  const dotR = r * 0.15
  return {
    defs: `<mask id="m">
      <rect width="${size}" height="${size}" fill="#000"/>
      <circle cx="${c}" cy="${c}" r="${moonR}" fill="#fff"/>
      <circle cx="${c + cutDx}" cy="${c - cutDx * 0.30}" r="${cutR}" fill="#000"/>
    </mask>`,
    body: `<g mask="url(#m)"><circle cx="${c}" cy="${c}" r="${size}" fill="#ffffff"/></g>
      <circle cx="${c + r * 0.62}" cy="${c - r * 0.46}" r="${dotR}" fill="#ffffff" opacity="0.9"/>`,
  }
}

/** 全幅方形图标：品牌渐变圆角方块 + 白色月牙（Android 8.0 以下直接用这张） */
function squareIcon(size) {
  const g = crescent(size, 0.62)
  const r = size * 0.22
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0%" stop-color="${PINK_TOP}"/>
      <stop offset="100%" stop-color="${PINK_BOTTOM}"/>
    </linearGradient>
    ${g.defs}
  </defs>
  <rect width="${size}" height="${size}" rx="${r}" ry="${r}" fill="url(#bg)"/>
  ${g.body}
</svg>`
}

/** 圆形图标 */
function roundIcon(size) {
  const g = crescent(size, 0.62)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0%" stop-color="${PINK_TOP}"/>
      <stop offset="100%" stop-color="${PINK_BOTTOM}"/>
    </linearGradient>
    ${g.defs}
  </defs>
  <circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="url(#bg)"/>
  ${g.body}
</svg>`
}

/** adaptive icon 前景：透明底，图形控制在安全区（108dp 画布的中间 72dp ≈ 66%） */
function foregroundIcon(size) {
  const g = crescent(size, 0.60)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>${g.defs}</defs>
  ${g.body}
</svg>`
}

/** 启动图：品牌渐变背景 + 居中图标 */
async function splash(w, h, dir) {
  mkdirSync(`${RES}/${dir}`, { recursive: true })
  const side = Math.round(Math.min(w, h) * 0.3)
  const logo = await sharp(Buffer.from(roundIcon(side))).png().toBuffer()
  const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff5f8"/><stop offset="100%" stop-color="#ffe4ec"/>
    </linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#bg)"/></svg>`
  await sharp(Buffer.from(bg))
    .composite([{ input: logo, left: Math.round((w - side) / 2), top: Math.round((h - side) / 2) }])
    .png()
    .toFile(`${RES}/${dir}/splash.png`)
}

const launcher = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 }
const fgSize = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 }

let n = 0
for (const [d, s] of Object.entries(launcher)) {
  const dir = `${RES}/mipmap-${d}`
  mkdirSync(dir, { recursive: true })
  writeFileSync(
    `${dir}/ic_launcher.png`,
    await sharp(Buffer.from(squareIcon(s))).png().toBuffer(),
  )
  writeFileSync(
    `${dir}/ic_launcher_round.png`,
    await sharp(Buffer.from(roundIcon(s))).png().toBuffer(),
  )
  writeFileSync(
    `${dir}/ic_launcher_foreground.png`,
    await sharp(Buffer.from(foregroundIcon(fgSize[d]))).png().toBuffer(),
  )
  n += 3
  console.log(`  mipmap-${d}: launcher ${s}px / foreground ${fgSize[d]}px`)
}

const splashes = {
  drawable: [480, 320],
  'drawable-land-mdpi': [480, 320],
  'drawable-land-hdpi': [800, 480],
  'drawable-land-xhdpi': [1280, 720],
  'drawable-land-xxhdpi': [1600, 960],
  'drawable-land-xxxhdpi': [1920, 1280],
  'drawable-port-mdpi': [320, 480],
  'drawable-port-hdpi': [480, 800],
  'drawable-port-xhdpi': [720, 1280],
  'drawable-port-xxhdpi': [960, 1600],
  'drawable-port-xxxhdpi': [1280, 1920],
}
for (const [dir, [w, h]] of Object.entries(splashes)) {
  await splash(w, h, dir)
  n += 1
}
console.log(`  splash: ${Object.keys(splashes).length} 档`)

mkdirSync('public', { recursive: true })
await sharp(Buffer.from(roundIcon(512))).png().toFile('public/logo.png')
n += 1
console.log('  public/logo.png 512x512')
console.log(`共生成 ${n} 个文件`)
