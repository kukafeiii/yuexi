# 发布到 GitHub

工程已经按开源仓库的标准整理好：敏感信息全部外置，图标和启动图都是本项目自绘，无第三方素材。

## 一、本地已经做完的事

| 项目 | 状态 |
| --- | --- |
| 签名口令 | 移到 `android/keystore.properties`（已 git-ignore），仓库里只有 `.example` |
| 密钥库文件 | `*.jks / *.keystore / *.p12` 全部 git-ignore |
| 本机 SDK 路径 | `android/local.properties` 已 git-ignore |
| 绝对路径硬编码 | `build.bat`、`test/e2e.mjs`、`test/stitch.mjs`、`rename-app.ps1` 全部改为环境变量 / `$PSScriptRoot` |
| 图标 & 启动图 | `make-icons.mjs` 用 SVG 现画现渲染，无外部素材 |
| 第三方品牌痕迹 | 全量扫描 `redbai / yuejing / 月记安 / baijie / AppStudio / AndroidKit`，工程内为 0 |
| `.gitignore` | 覆盖 node_modules、dist、build、.gradle、Capacitor 生成物、APK、密钥、测试产物 |
| 许可证 | MIT（`LICENSE`） |
| git 跟踪实测 | 98 个文件 / 4.91 MB，无一个是敏感文件 |

## 二、建仓库并推送

仓库已经初始化好，`main` 分支上有 3 个提交：

```
e3d52c2 chore: 添加一键推送脚本 push-to-github.ps1
a27f0d1 chore: 添加 CI 与 .gitattributes
60be198 feat: 月汐 v0.3.1 - 完全离线的经期记录 App
```

### 用脚本推（推荐）

```powershell
# 方式一：Personal Access Token，顺便让脚本建仓库
powershell -NoProfile -ExecutionPolicy Bypass -File .\push-to-github.ps1 `
  -User 你的账号 -Repo yuexi -Token ghp_xxxxxxxx -CreateRepo

# 方式二：仓库已在网页上建好，只用 token 推
powershell -NoProfile -ExecutionPolicy Bypass -File .\push-to-github.ps1 `
  -User 你的账号 -Repo yuexi -Token ghp_xxxxxxxx

# 方式三：已把公钥加到 https://github.com/settings/keys
powershell -NoProfile -ExecutionPolicy Bypass -File .\push-to-github.ps1 `
  -User 你的账号 -Repo yuexi -UseSsh
```

脚本会依次做：工作区干净检查 → 敏感文件复查 → 切到 `main` → 设 remote →
推送 → 把 token 从 `.git/config` 里抹掉。加 `-Public` 则建公开仓库（默认私有）。

### 手动推

```bash
git remote add origin https://github.com/<你的账号>/yuexi.git
git push -u origin main
```

推送前再自查一遍：

```bash
git ls-files | grep -Ei 'keystore\.properties$|local\.properties$|\.jks$|\.keystore$|node_modules'
```

有输出就说明 `.gitignore` 被绕过，先 `git rm --cached <文件>` 再提交。

## 三、让别人 clone 下来能直接构建

已在干净目录实测通过：

```bash
npm install
npm run build
npx cap sync android
cd android && ./gradlew assembleRelease
```

没有 `keystore.properties` 时，Gradle 日志会打印：

```
[月汐] 未找到签名配置，将使用 debug 签名。要出正式包请复制 android/keystore.properties.example 为 android/keystore.properties 并填好。
```

产物仍然是 `app-release.apk`（用 Android 自动生成的 debug 证书签），装得上、跑得起来，只是不能用于上架更新。

## 四、建议补的东西

1. **GitHub Actions**（可选）：`.github/workflows/build.yml` 里跑 `npm ci && npm run build && ./gradlew assembleDebug`，产出 artifact。注意 release 构建需要签名，密钥放 Secrets，不要写进 workflow 明文。
2. **仓库 About**：一句话描述 + topics：`android` `capacitor` `react` `period-tracker` `offline` `privacy` `typescript`。
3. **Release 附件**：把 `YueXi-v0.3.1.apk` 挂到 Release，正文里写 SHA256，方便别人校验。
4. **截图**：`docs/screenshots/` 里的 13 张会随仓库一起发布，README 已经引用。
5. **应用信息里的项目地址**：改 `src/lib/appInfo.ts` 的 `GITHUB_URL`，设置页「关于」就会从「未配置」变成可点击的仓库链接。

## 五、Do Not Commit 清单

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
