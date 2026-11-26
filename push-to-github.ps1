# 推送到 GitHub
#
# 用法（三选一）：
#   1. 有 Personal Access Token：
#        powershell -NoProfile -ExecutionPolicy Bypass -File .\push-to-github.ps1 `
#          -User 你的账号 -Repo yuexi -Token ghp_xxxxxxxx
#   2. 已配置 SSH 密钥：
#        powershell -NoProfile -ExecutionPolicy Bypass -File .\push-to-github.ps1 `
#          -User 你的账号 -Repo yuexi -UseSsh
#   3. 已在 GitHub 网页上建好空仓库并配好凭据：
#        powershell -NoProfile -ExecutionPolicy Bypass -File .\push-to-github.ps1 `
#          -User 你的账号 -Repo yuexi

param(
    [Parameter(Mandatory = $true)][string]$User,
    [string]$Repo = 'yuexi',
    [string]$Token,
    [switch]$UseSsh,
    [switch]$CreateRepo,
    [string]$Description = '月汐 - 完全离线的经期记录 App，Capacitor + React + TypeScript',
    [switch]$Public
)

$ErrorActionPreference = 'Continue'
$root = $PSScriptRoot
Set-Location $root

function Step($msg) { Write-Host "==> $msg" -ForegroundColor Cyan }
function Fail($msg) { Write-Host "[失败] $msg" -ForegroundColor Red; exit 1 }

# ── 1. 前置检查 ──────────────────────────────────────────────
Step '检查工作区'
if (-not (Test-Path (Join-Path $root '.git'))) { Fail '这里不是 git 仓库，先在工程根目录跑 git init' }

$dirty = git status --porcelain
if ($dirty) {
    Write-Host '工作区有未提交改动：' -ForegroundColor Yellow
    $dirty | ForEach-Object { Write-Host "  $_" }
    Fail '请先提交或还原，避免推送出不一致的内容'
}

$branch = (git rev-parse --abbrev-ref HEAD).Trim()
if ($branch -ne 'main') {
    Step "当前分支是 $branch，重命名为 main"
    git branch -M main
}

# ── 2. 敏感文件二次自查 ──────────────────────────────────────
Step '敏感文件自查'
$bad = git ls-files | Where-Object {
    $_ -match 'keystore\.properties$|local\.properties$|\.jks$|\.keystore$|\.p12$|node_modules|^dist/|/build/|\.gradle/|assets/public/|cordova-android-plugins/'
}
if ($bad) {
    Write-Host '以下文件不该入库：' -ForegroundColor Red
    $bad | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
    Fail '先 git rm --cached 把它们移除'
}
Write-Host "  干净，共 $((git ls-files).Count) 个文件"

# ── 3. 确定远端地址 ──────────────────────────────────────────
if ($UseSsh) {
    $remoteUrl = "git@github.com:$User/$Repo.git"
} elseif ($Token) {
    $remoteUrl = "https://$User`:$Token@github.com/$User/$Repo.git"
} else {
    $remoteUrl = "https://github.com/$User/$Repo.git"
}
$publicUrl = "https://github.com/$User/$Repo"

# ── 4. 可选：用 API 建空仓库 ─────────────────────────────────
if ($CreateRepo) {
    if (-not $Token) { Fail '-CreateRepo 需要同时给 -Token' }
    Step "创建仓库 $User/$Repo"
    $body = @{
        name        = $Repo
        description = $Description
        private     = (-not $Public)
        has_issues  = $true
        has_wiki    = $false
    } | ConvertTo-Json
    $headers = @{
        Authorization          = "Bearer $Token"
        Accept                 = 'application/vnd.github+json'
        'X-GitHub-Api-Version' = '2022-11-28'
        'User-Agent'           = 'yuexi-push-script'
    }
    try {
        $resp = Invoke-RestMethod -Uri 'https://api.github.com/user/repos' -Method Post `
            -Headers $headers -Body $body -ContentType 'application/json'
        Write-Host "  已创建：$($resp.html_url)" -ForegroundColor Green
    } catch {
        $code = $_.Exception.Response.StatusCode.value__
        if ($code -eq 422) {
            Write-Host '  仓库已存在，继续推送' -ForegroundColor Yellow
        } else {
            Fail "创建仓库失败（HTTP $code）：$($_.ErrorDetails.Message)"
        }
    }
}

# ── 5. 配置远端并推送 ────────────────────────────────────────
Step '配置 remote'
$existing = git remote 2>$null
if ($existing -contains 'origin') { git remote remove origin }
git remote add origin $remoteUrl
# 推送日志里不要把 token 打出来
Write-Host "  origin -> $(if ($Token) { 'https://github.com/' + $User + '/' + $Repo + '.git (token 已隐藏)' } else { $remoteUrl })"

Step "推送到 $publicUrl"
$env:GIT_TERMINAL_PROMPT = '0'
git push -u origin main 2>&1 | ForEach-Object {
    ($_ -replace [regex]::Escape($Token), '***') | Write-Host
}
$pushCode = $LASTEXITCODE

# 推完把 token 从 remote URL 里抹掉，避免留在 .git/config
if ($Token) {
    git remote set-url origin "https://github.com/$User/$Repo.git"
    Write-Host '  已把 token 从 .git/config 中移除' -ForegroundColor Green
}

if ($pushCode -ne 0) {
    Write-Host ''
    Write-Host '推送失败。常见原因：' -ForegroundColor Yellow
    Write-Host '  1. 仓库还没建  → 去 https://github.com/new 建一个空仓库（不要勾 README/.gitignore/LICENSE）'
    Write-Host '  2. token 权限不够 → 需要 repo 范围（classic）或 Contents: Read and write（fine-grained）'
    Write-Host '  3. token 过期   → 重新生成'
    Write-Host '  4. SSH 公钥没加 → https://github.com/settings/keys'
    exit 1
}

# ── 6. 收尾信息 ──────────────────────────────────────────────
Write-Host ''
Write-Host "推送成功：$publicUrl" -ForegroundColor Green
Write-Host ''
Write-Host '建议接着做：'
Write-Host "  1. 打开 $publicUrl/settings 填 Description 与 Topics："
Write-Host '     android capacitor react period-tracker offline privacy typescript'
Write-Host "  2. 打开 $publicUrl/releases/new 建 v0.3.1，附件挂 YueXi-v0.3.1.apk"
Write-Host '  3. 回填仓库地址到 src/lib/appInfo.ts 的 GITHUB_URL，重新出包'
