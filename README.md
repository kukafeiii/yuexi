# 月汐 · YueXi

[![build](https://github.com/kukafeiii/yuexi/actions/workflows/build.yml/badge.svg)](https://github.com/kukafeiii/yuexi/actions/workflows/build.yml)
[![release](https://img.shields.io/github/v/release/kukafeiii/yuexi?color=e91e63&label=release)](https://github.com/kukafeiii/yuexi/releases/latest)
[![license](https://img.shields.io/github/license/kukafeiii/yuexi?color=e91e63)](LICENSE)
[![platform](https://img.shields.io/badge/platform-Android%207.0%2B-e91e63)](https://github.com/kukafeiii/yuexi/releases/latest)
[![APK](https://img.shields.io/badge/APK-3.0%20MB-e91e63)](https://github.com/kukafeiii/yuexi/releases/latest)

一款**完全离线**的经期记录与周期预测 App。React 18 + TypeScript + Vite 写界面，
Capacitor 6 打包成 Android 原生应用。

所有数据只存在手机本机，**刻意不申请 `android.permission.INTERNET`** —— 应用没有任何联网能力。

![全部页面总览](docs/screenshots/overview.png)

| 黄体期首页 | 排卵期首页 | 经期首页 |
|---|---|---|
| ![](docs/screenshots/01-home-follicular.png) | ![](docs/screenshots/02-home-ovulation.png) | ![](docs/screenshots/03-home-period.png) |

| 日历 + 今日阶段 | 点日期弹出层 | 问答命中 |
|---|---|---|
| ![](docs/screenshots/04-calendar.png) | ![](docs/screenshots/05-daysheet.png) | ![](docs/screenshots/07-ask-answer.png) |

---

## 功能

### 首页

1. **阶段高亮卡** —— 大号阶段名（经期 🩸 / 卵泡期 🌱 / 排卵期 🥚 / 黄体期 🌙），配色随阶段变；
   显示「周期第 N 天 · 距下次经期 N 天」+ 一句话解释当前阶段在内分泌上发生了什么；
   底部三列小统计：平均周期 / 预测经期 / 受孕窗口；右上角一键「标记经期」。
2. **日历卡**（紧贴阶段卡，第一屏就能看见）
   - 顶部「今天」条：`今天 11/26` + 阶段胶囊 + 「周期第 N 天」，胶囊底/边/字三色随阶段
   - 今天格子里额外画一个阶段色小圆点，与顶部条同色
   - 月视图 42 格，周起始可切（周一 / 周日）
   - **四态配色刻意拉开区分度，且图例与格子严格同色**：
     - 经期 = 实心玫红 `#e91e63` + 白字
     - 预测经期 = 浅橙底 `#ffe0b2` + 橙边 `#ff9800` + 深橙字 `#b26a00`
     - 受孕窗口 = 浅青底 `#b2ebf2` + 深青字 `#00697a`
     - 排卵日 = 实心深青 `#00838f` + 白字（覆盖受孕窗口）
   - 点任意日期弹出底部弹层：显示这天处于什么状态，可标记为「经期开始」（未来日期禁止）
3. **阶段症状详述** —— 当前阶段的 7–9 条具体身体表现（全量展示，不折叠）
4. **可以这样应对** —— 4–5 条可执行建议 + 一句情绪说明
5. **本周期预测** —— 预测经期 / 受孕窗口 / 排卵日三个日期区间；历史波动 ≥8 天时给偏差警告

### 问答（健康助手）

- **本地知识库 30 条**，无需联网，装到手机上也能用：
  痛经 / 经量过多 / 周期不规律 / 排卵期信号 / 备孕 / 避孕 / PMS / 分泌物 / 月经推迟 /
  血块 / 经期卫生 / 补铁 / 运动 / 基础体温 / 验孕 / 同房疼痛 / 子宫内膜异位 / 多囊 /
  体检项目 / 围绝经 / 睡眠 / 痤疮 / 体重 / 头痛 / 乳房胀痛 / 初潮 / 考试期调经 /
  止痛药 / 饮食 / 备孕时机 / 用法帮助
- 检索打分：关键词命中 +3、强关键词 +8、汉字字面重合 ×0.6，阈值 3 分
- 命中后自动附 2 条相关追问，可点击继续；未命中时返回「你现在的阶段 + 5 条建议问法」
- **可选在线模式**：填任意 OpenAI 兼容接口（DeepSeek / Moonshot / 通义 / 自建 one-api），
  失败自动回落本地知识库并在气泡里显示失败原因

### 设置

- 周期天数手动输入：`−` / `+` 步进 + 数字键盘 + 失焦校验（经期 2–10 天、周期 20–40 天）
- 五套主题：樱粉 / 紫罗兰 / 晴蓝 / 青竹 / 暗夜
- 应用密码锁（PBKDF2-SHA256 200,000 轮）
- 导出 AES-GCM-256 加密备份 / 从备份恢复 / 清空数据
- 关于页显示版本号与项目地址

---

## 数据与安全

- **完全离线**：`AndroidManifest.xml` 不申请 `INTERNET`，应用没有联网能力
- **存储**：全部在 WebView 的 `localStorage`（键名 `yueji_data_v2`、`yueji_password_v2`）
- **口令**：PBKDF2-SHA256，200,000 轮，16 字节随机盐，输出 256 bit，
  存储格式 `v2:<iter>:<saltB64>:<hashB64>`，无法从存储值还原明文
- **备份**：AES-GCM-256，PBKDF2 派生密钥（20 万轮），16 字节盐 + 12 字节 IV，
  格式 `{format:"yja2",version:1,createdAt,kdf:{salt,iterations},iv,data}`；
  密码错误或文件被篡改时解密失败并明确提示
- **权限**：只用 `POST_NOTIFICATIONS`、`SCHEDULE_EXACT_ALARM`、`VIBRATE`

> 在线 AI 模式在 Android 上不可用（没有 INTERNET 权限）。
> 想用需要在 `android/app/src/main/AndroidManifest.xml` 加回
> `<uses-permission android:name="android.permission.INTERNET" />` 重新构建。
> 浏览器 `npm run dev` 环境下可以直接用。

---

## 快速开始

```bash
# 1. 装依赖
npm install

# 2. 浏览器里开发调试
npm run dev

# 3. 构建 Web 产物
npm run build

# 4. 同步到 Android 工程并打包
npx cap sync android
cd android && ./gradlew assembleRelease
```

产物在 `android/app/build/outputs/apk/release/`。

### 环境要求

| 组件 | 版本 |
|---|---|
| Node.js | ≥ 20（开发时用 22.14.0） |
| JDK | 17 |
| Android SDK | platform 34、build-tools 34.0.0 |
| Gradle | 8.2.1（wrapper 自带） |

`android/local.properties` 里写 `sdk.dir=/your/android/sdk`（这个文件不入库）。

### 签名

签名口令不入库。按优先级取：

1. `android/keystore.properties`（本地文件，已在 `.gitignore` 里）—— 从
   `android/keystore.properties.example` 复制后填写
2. 环境变量 `YUEJI_STORE_FILE` / `YUEJI_STORE_PASSWORD` / `YUEJI_KEY_ALIAS` / `YUEJI_KEY_PASSWORD`
3. 都没有 → 用 Android 自动生成的 debug 证书签名（产物仍是 `app-release.apk`，装得上、跑得起来，但不能用于上架更新）

生成自己的 keystore：

```bash
keytool -genkeypair -v -keystore my-release.jks -alias mykey \
  -keyalg RSA -keysize 2048 -validity 10950
```

---

## 测试

```bash
# 逻辑测试（37 项：周期推算 / 日期跨月跨年 / 加密往返 / 错误口令拒绝）
npx esbuild test/logic.test.ts --bundle --platform=node --format=esm --outfile=test/logic.test.mjs
node test/logic.test.mjs

# UI 渲染测试（27 项：jsdom + renderToString）
npx esbuild test/ui.test.ts --bundle --platform=node --format=esm --packages=external --outfile=test/ui.test.mjs
node test/ui.test.mjs

# 端到端 + 截图（需先起 vite preview -p 8788）
npx vite preview --port 8788 --host 127.0.0.1
node test/e2e.mjs
node test/stitch.mjs
```

`test/e2e.mjs` 会额外校验**图例与格子同色** —— 逐项比对 `getComputedStyle().backgroundColor`，
任何一边改了颜色而另一边没跟上，测试就打印 `sameBg: false`。

环境变量：`CHROME_PATH`（浏览器路径）、`BASE_URL`（预览地址）、`SHOTS_DIR`（截图目录）。

---

## 项目结构

```
├─ src/
│  ├─ App.tsx              主界面 + 三个 Tab（首页 / 问答 / 设置）
│  ├─ main.tsx             React 入口
│  ├─ styles.css           全部样式（CSS 变量做主题）
│  ├─ lib/
│  │  ├─ types.ts          数据模型与默认值、AI 配置
│  │  ├─ storage.ts        localStorage 读写、日期工具、PBKDF2 口令哈希
│  │  ├─ cycle.ts          周期推算（平均周期 / 排卵日 / 易孕窗口 / 阶段判定）
│  │  ├─ phaseInfo.ts      五个阶段的症状 / 应对 / 情绪文案 + 日历图例
│  │  ├─ appInfo.ts        版本号、项目地址
│  │  ├─ ai.ts             本地知识库（30 条）+ 在线大模型调用
│  │  ├─ backup.ts         AES-GCM-256 加密备份与还原
│  │  └─ notify.ts         本地通知
│  ├─ components/ui.tsx    Card / Switch / Chip / Modal / Toast
│  └─ screens/
│     ├─ Lock.tsx          密码锁屏
│     ├─ Ask.tsx           健康问答
│     └─ Settings.tsx      设置页
├─ test/                   逻辑测试 / UI 测试 / e2e / 截图拼接
├─ public/logo.png         应用内 logo
├─ make-icons.mjs          图标与启动图生成脚本（SVG → PNG）
├─ android/                Capacitor 生成的原生工程
└─ docs/screenshots/       页面截图
```

---

## 自定义指引

| 想改什么 | 改哪里 |
|---|---|
| 应用名 | `android/app/src/main/res/values/strings.xml` 的 `app_name` + `title_activity_main`，另加 `capacitor.config.json` 的 `appName` 和 `index.html` 的 `<title>` |
| 包名 | `android/app/build.gradle` 的 `applicationId` + `namespace`，以及 `capacitor.config.json` 的 `appId` |
| 版本号 | `src/lib/appInfo.ts` 的 `APP_VERSION`（界面显示）+ `android/app/build.gradle` 的 `versionCode`/`versionName`（安装包） |
| 项目地址 | `src/lib/appInfo.ts` 的 `GITHUB_URL`（留空时「关于」显示「未配置」且不可点） |
| 图标 / 启动图 | 改 `make-icons.mjs` 里的 SVG 后 `node make-icons.mjs`，或直接替换 `android/app/src/main/res/mipmap-*` 与 `public/logo.png` |
| 主题色 | `src/styles.css` 顶部 `:root` 的 `--c-primary` / `--c-surface-2` 等变量 |
| 日历四种颜色 | **同时改两处**：`src/styles.css` 的 `.cal-cell.period` / `.predicted` / `.fertile` / `.ovulation`，以及 `src/lib/phaseInfo.ts` 的 `LEGEND` |
| 阶段文案 / 症状 / 建议 | `src/lib/phaseInfo.ts` 的 `PHASE_INFO` |
| 日历「今天」条 | `src/App.tsx` 的 `.cal-today` 区块 + `src/styles.css` 的 `.cal-today*` |
| 知识库内容 | `src/lib/ai.ts` 的 `KB` 数组（加一条就是加一个可回答的问题） |
| 在线 AI 系统提示词 | `src/lib/ai.ts` 的 `SYSTEM_PROMPT` |
| 快捷问句 | `src/lib/ai.ts` 的 `QUICK_ASKS` |
| 新增一个 Tab | `src/App.tsx` 的 `TABS` 数组 + 渲染分支 |
| 周期算法 | `src/lib/cycle.ts` 的 `computeStats` |
| 通知文案 | `src/lib/notify.ts` |
| 备份格式 | `src/lib/backup.ts` |
| 加联网功能 | 先在 `AndroidManifest.xml` 加 `INTERNET` 权限 |

---

## 已知的坑

- **任何 `.gradle` 文件都不能带 UTF-8 BOM**，否则 Gradle 报 `Unexpected character: '?' @ line 1, column 1`。
- **`.ps1` 脚本反过来必须带 BOM**（若你在 Windows 上写辅助脚本），否则中文乱码导致 ParseFile 失败。
- **e2e 给 React 受控输入框赋值必须用真实键盘**（`page.keyboard.type`）。
  用 `dispatchEvent(new Event('input'))` 会与 React 状态更新时序打架，看起来像「输入无效」，其实组件没问题。
- **Gradle wrapper 下载走官方源在国内可能 SSL 失败**，可改
  `android/gradle/wrapper/gradle-wrapper.properties` 的 `distributionUrl` 到镜像并设 `validateDistributionUrl=false`。

---

## 参与贡献

详见 [CONTRIBUTING.md](CONTRIBUTING.md)。三条底线先摆在这儿：

1. 不引入网络请求（`fetch` / `XMLHttpRequest` / `WebSocket` / `axios`）
2. 不新增 Android 权限，尤其不申请 `INTERNET`
3. 不引入第三方统计 / 崩溃上报 / 广告 SDK

提 Issue 有两个表单可选：[报告问题](https://github.com/kukafeiii/yuexi/issues/new?template=bug_report.yml) ·
[功能建议](https://github.com/kukafeiii/yuexi/issues/new?template=feature_request.yml)。空 Issue 已关闭。

## 持续集成

`.github/workflows/build.yml` 在每次 push 到 main 和每个 PR 上跑两个 job：

| job | 内容 |
|---|---|
| 前端构建与单元测试 | `npm ci` → `tsc -b` → 逻辑测试 37 项 → 组件测试 27 项 → `npm run build` → 上传 `web-dist` |
| Android 调试包 | 依赖上一个 job，装 JDK 17 → `cap sync` → `gradlew assembleDebug` → 上传 `yuexi-debug-apk` |

两个 job 都过才会出绿勾，产物在 Actions 页面的 Artifacts 里能直接下。
e2e 不进 CI —— 截图比对在无头环境里容易假红，本地跑更靠谱。

## 许可

MIT
