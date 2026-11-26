import sharp from 'sharp'
import { readFileSync } from 'node:fs'

// 截图目录：默认 ./shots，可用 SHOTS_DIR 覆盖
const DIR = process.env.SHOTS_DIR || 'shots'

// 只拼当前版本真实存在的页面截图
const files = [
  '01-home-follicular',
  '02-home-ovulation',
  '03-home-period',
  '04-calendar',
  '05-daysheet',
  '06-ask-empty',
  '07-ask-answer',
  '09-settings',
  '11-settings-ai',
  '12-dark-home',
]
const GAP = 16
const BG = { r: 247, g: 240, b: 243, alpha: 1 }

const infos = await Promise.all(
  files.map((f) => sharp(`${DIR}/${f}.png`).metadata()),
)

const w = infos.reduce((a, i) => a + i.width, 0) + GAP * (files.length + 1)
const h = Math.max(...infos.map((i) => i.height)) + GAP * 2

const composites = []
let x = GAP
for (let i = 0; i < files.length; i++) {
  composites.push({
    input: readFileSync(`${DIR}/${files[i]}.png`),
    left: x,
    top: GAP,
  })
  x += infos[i].width + GAP
}

await sharp({ create: { width: w, height: h, channels: 4, background: BG } })
  .composite(composites)
  .png()
  .toFile(`${DIR}/overview.png`)

console.log(`overview ${w}x${h} -> ${DIR}/overview.png`)
