## 这个 PR 改了什么

<!-- 一两句话。改的是哪一块、为什么要改。 -->

## 怎么验证的

- [ ] `npx tsc -b` 通过
- [ ] `node test/logic.test.mjs` 37 项通过
- [ ] `node test/ui.test.mjs` 27 项通过
- [ ] 改了界面的话，`node test/e2e.mjs` 零 console 错误、零横向溢出

## 底线自查

- [ ] 没有引入网络请求（`fetch(` / `XMLHttpRequest` / `WebSocket` / `axios`）
- [ ] 没有新增 Android 权限，尤其没有 `android.permission.INTERNET`
- [ ] 没有引入第三方统计 / 崩溃上报 / 广告 SDK
- [ ] 新图形是往 `make-icons.mjs` 里加 SVG，不是直接丢 PNG 进 `res/`

## 截图（改了界面就贴）

<!-- 前后对比最好，直接拖图片进来 -->

## 关联 Issue

<!-- closes #12 -->
