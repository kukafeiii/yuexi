# 发布记录

仓库地址：<https://github.com/kukafeiii/yuexi>
最新发布：<https://github.com/kukafeiii/yuexi/releases/latest>

## 一、开源前的处理（已全部完成）

| 项目 | 状态 |
| --- | --- |
| 签名口令 | 移到 `android/keystore.properties`（已 git-ignore），仓库里只有 `.example` |
| 密钥库文件 | `*.jks / *.keystore / *.p12` 全部 git-ignore |
| 本机 SDK 路径 | `android/local.properties` 已 git-ignore |
| 绝对路径硬编码 | `build.bat`、`test/e2e.mjs`、`test/stitch.mjs`、`rename-app.ps1` 全部改为环境变量 / `$PSScriptRoot` |
| 图标 & 启动图 | `make-icons.mjs` 用 SVG 现画现渲染，无外部素材 |
| 原始素材 | 原样本的 `logo.png`（SHA256 `E330CD02…95B37E`）已整体替换，仓库内不再含任何第三方图形 |
| 第三方品牌痕迹 | 全量扫描 `redbai / yuejing / 月记安 / baijie / AppStudio / AndroidKit`，工程内为 0 |
| `.gitignore` | 覆盖 node_modules、dist、build、.gradle、Capacitor 生成物、APK、密钥、测试产物 |
| 许可证 | MIT（`LICENSE`） |
| git 跟踪实测 | 98 个文件 / 4.91 MB，无一个是敏感文件 |

## 二、本地怎么推新提交

### 用脚本（推荐）

```powershell
# Personal Access Token，顺便让脚本建仓库
powershell -NoProfile -ExecutionPolicy Bypass -File .\push-to-github.ps1 `
  -User kukafeiii -Repo yuexi -Token ghp_xxxxxxxx -CreateRepo

# 仓库已存在，只用 token 推
powershell -NoProfile -ExecutionPolicy Bypass -File .\push-to-github.ps1 `
  -User kukafeiii -Repo yuexi -Token ghp_xxxxxxxx

# 已把公钥加到 https://github.com/settings/keys
powershell -NoProfile -ExecutionPolicy Bypass -File .\push-to-github.ps1 `
  -User kukafeiii -Repo yuexi -UseSsh
```

脚本会依次做：工作区干净检查 → 敏感文件复查 → 切到 `main` → 设 remote →
推送 → 把 token 从 `.git/config` 里抹掉。加 `-Public` 则建公开仓库（默认私有）。

### 手动推

```bash
git remote add origin https://github.com/kukafeiii/yuexi.git
git push -u origin main
```

推送前再自查一遍：

```bash
git ls-files | grep -Ei 'keystore\.properties$|local\.properties$|\.jks$|\.keystore$|node_modules'
```

有输出就说明 `.gitignore` 被绕过，先 `git rm --cached <文件>` 再提交。

## 三、克隆下来能直接构建

已在干净目录实测通过：

```bash
npm ci
npm run build
npx cap sync android
cd android && ./gradlew assembleRelease
```

没有 `keystore.properties` 时，Gradle 日志会打印：

```
[月汐] 未找到签名配置，将使用 debug 签名。要出正式包请复制 android/keystore.properties.example 为 android/keystore.properties 并填好。
```

产物仍然是 `app-release.apk`（用 Android 自动生成的 debug 证书签），装得上、跑得起来，只是不能用于上架更新。

## 四、CI 现状

`.github/workflows/build.yml` 两个 job，push 到 main、PR、以及手动 `workflow_dispatch` 都触发：

| job | 步骤 |
| --- | --- |
| 前端构建与单元测试 | checkout → node 22 → `npm ci` → `tsc -b` → logic 37 项 → ui 27 项 → `npm run build` → 上传 `web-dist` |
| Android 调试包 | 依赖上一个 job → JDK 17 → 确认 SDK 组件 → `npm ci && npm run build` → `cap sync` → 缓存 Gradle → `assembleDebug` → 上传 `yuexi-debug-apk` |

**踩过的坑：`android-actions/setup-android@v3` 在 2026-11 起必失败**，原因是它内部跑
`sdkmanager --licenses` 时退出码 1：

```
Error: The process '/usr/local/lib/android/sdk/cmdline-tools/16.0/bin/sdkmanager' failed with exit code 1
```

改法是不用那个 action，直接吃 `ubuntu-latest` 自带的 SDK（`ANDROID_HOME=/usr/local/lib/android/sdk`），
并用 `yes | sdkmanager --licenses >/dev/null 2>&1 || true` 自己吞掉许可证交互。改完两个 job 全绿。

## 五、发新版流程

1. 改 `src/lib/appInfo.ts` 的 `APP_VERSION`
2. 改 `android/app/build.gradle` 的 `versionCode` / `versionName`
3. `build.bat`（或手动 `npm run build` → `npx cap sync android` → `gradlew assembleRelease`）
4. 记下 APK 的 SHA256：`Get-FileHash .\YueXi-vX.Y.Z.apk -Algorithm SHA256`
5. 建 tag 与 Release，把 APK 挂上去，正文写 SHA256 与改动点

## 六、Do Not Commit 清单

```
android/keystore.properties
android/local.properties
*.jks  *.keystore  *.p12
env.local.bat
node_modules/  dist/  shots/
android/.gradle/  android/build/  android/app/build/
android/app/src/main/assets/public/
android/capacitor-cordova-android-plugins/
*.apk  *.aab
```
