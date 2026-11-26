# 参与贡献

感谢你愿意花时间。这个项目的原则很简单：**先离线，再功能**。

## 底线

提交进这个仓库的代码必须满足：

1. **不引入网络请求。** `src/` 下不要出现 `fetch(` / `XMLHttpRequest` / `WebSocket` / `axios`
   这类主动联网调用。唯一的例外是 AI 问答里那条用户自己填 API 地址的可选路径，
   它由 `settings.ai.enabled` 控制，默认关闭，且要保证 Android 端不申请 INTERNET 权限。
2. **不引入新的 Android 权限**，尤其是 `android.permission.INTERNET`、
   `READ_CONTACTS`、`ACCESS_FINE_LOCATION`、`READ_PHONE_STATE`。
   确实需要时，在 PR 描述里单独说明理由，并同步更新 README 的「数据与安全」一节。
3. **不引入第三方统计 / 崩溃上报 / 广告 SDK。**
4. **不引入来源不明的图片素材。** 图标和启动图全部由 `make-icons.mjs` 用 SVG 现画现渲染；
   需要新图形就往那个脚本里加，不要直接丢 PNG 进 `res/`。

## 开发

```bash
npm install
npm run dev            # 浏览器里跑，http://127.0.0.1:5173
npm run build          # 产出 dist/
npx cap sync android   # 把 dist 同步进 Android 工程
```

Android 侧需要 JDK 17 + Android SDK（platform 34 / build-tools 34.0.0）。
环境变量怎么配见 `env.local.bat.example`，一键出包用 `build.bat`。

## 提交前自检

```bash
npx tsc -b                                        # 类型检查必须过
npx esbuild test/logic.test.ts --bundle --platform=node --format=esm --outfile=test/logic.test.mjs
node test/logic.test.mjs                          # 37 项
npx esbuild test/ui.test.ts --bundle --platform=node --format=esm --packages=external --outfile=test/ui.test.mjs
node test/ui.test.mjs                             # 27 项
```

改了界面的话，再跑一遍 e2e（需要本机有 Edge）：

```bash
npx vite preview --port 8788
node test/e2e.mjs        # 截图落在 shots/，逐页检查 console 错误与横向溢出
```

三样都过了再提 PR。CI 会跑前两样，e2e 只在本地跑（截图对不上 CI 环境，容易假红）。

## 改 UI 时的硬约束

- **日历四种状态的配色必须同时改两处**：`src/styles.css` 的 `.cal-cell.period / .predicted /
  .fertile / .ovulation`，以及 `src/lib/phaseInfo.ts` 的 `LEGEND`。两处不一致，图例就会骗人。
  e2e 里有一段 `legend-vs-cell` 逐色比对，改漏了它会红。
- **阶段文案写具体，不写「注意身体」这种空话。** 症状要能对上真实感受，
  建议要能落地（剂量、时长、什么情况下该去医院）。
- **测试里给 React 受控输入框赋值必须用真实键盘事件**（`page.keyboard.type()`），
  不能用 `input.value = ...` 或 `dispatchEvent(new Event('input'))` —— React 的
  合成事件会让你以为组件坏了。

## 提交信息

用中文或英文都行，说清楚「改了什么 + 为什么」：

```
fix: 图例与排卵日格子不同色

LEGEND 里 ovulation 的 swatch 还是白色描边，但 .cal-cell.ovulation 已经是实心深青，
图例和日历对不上。改成实心后 e2e 的 legend-vs-cell 通过。
```

## 范围之外

这个项目不做账号、不做云同步、不做社交、不做付费。想加这些请自己 fork，
这里不会合并 —— 它们和「数据只存在本机」的前提冲突。
