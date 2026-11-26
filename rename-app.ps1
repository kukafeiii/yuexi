# 一键改应用名 / 包名
# 用法：
#   powershell -NoProfile -ExecutionPolicy Bypass -File rename-app.ps1 -Name "潮汐"
#   powershell -NoProfile -ExecutionPolicy Bypass -File rename-app.ps1 -Name "潮汐" -Package "top.chaoxi.app"
#   powershell -NoProfile -ExecutionPolicy Bypass -File rename-app.ps1 -Name "潮汐" -Build
#
# 只改 -Name 时：包名保持不变（老用户可覆盖升级，数据不丢）
# 同时给 -Package 时：相当于换成一个全新 App（包名变了，签名不变但属于另一个应用）

param(
  [Parameter(Mandatory = $true)][string]$Name,
  [string]$Package = '',
  [switch]$Build
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
Set-Location $root

if ([string]::IsNullOrWhiteSpace($Name)) { throw '应用名不能为空' }
if ($Name.Length -gt 12) { Write-Host "[警告] 名称 $($Name.Length) 个字，桌面图标下会被截断，建议 2-6 字" -ForegroundColor Yellow }

$utf8NoBom = New-Object System.Text.UTF8Encoding $false
function Write-Text($path, $text) {
  [System.IO.File]::WriteAllText((Resolve-Path -LiteralPath $path), $text, $utf8NoBom)
}
function Read-Text($path) {
  [System.IO.File]::ReadAllText((Resolve-Path -LiteralPath $path), [System.Text.Encoding]::UTF8)
}

# 改名前记下旧名，用于批量替换
$stringsPath = 'android\app\src\main\res\values\strings.xml'
$oldName = ([regex]::Match((Read-Text $stringsPath), '<string name="app_name">([^<]*)</string>')).Groups[1].Value
if (-not $oldName) { throw "在 $stringsPath 里找不到 app_name" }
Write-Host "旧名称: $oldName  ->  新名称: $Name" -ForegroundColor Cyan

# 1) Android 资源里的应用名
$s = Read-Text $stringsPath
$s = $s -replace '(<string name="app_name">)[^<]*(</string>)', "`${1}$Name`${2}"
$s = $s -replace '(<string name="title_activity_main">)[^<]*(</string>)', "`${1}$Name`${2}"
Write-Text $stringsPath $s
Write-Host '  [1/6] strings.xml 已更新'

# 2) capacitor.config.json 的 appName（源配置）
$capPath = 'capacitor.config.json'
$c = Read-Text $capPath
$c = $c -replace '("appName"\s*:\s*")[^"]*(")', "`${1}$Name`${2}"
Write-Text $capPath $c
Write-Host '  [2/6] capacitor.config.json 已更新'

# 3) index.html 的 <title>
$idxPath = 'index.html'
$h = Read-Text $idxPath
$h = $h -replace '(<title>)[^<]*(</title>)', "`${1}$Name`${2}"
Write-Text $idxPath $h
Write-Host '  [3/6] index.html 已更新'

# 4) 前端里写死旧名的地方（App.tsx 兜底文案、ai.ts 系统提示词）
foreach ($f in @('src\App.tsx', 'src\lib\ai.ts')) {
  if (Test-Path $f) {
    $t = Read-Text $f
    if ($t.Contains($oldName)) {
      Write-Text $f $t.Replace($oldName, $Name)
      Write-Host "  [4/6] $f 里的「$oldName」已替换"
    }
  }
}

# 5) 可选：换包名（applicationId / namespace / appId / url scheme）
$pkgChanged = $false
if ($Package) {
  if ($Package -notmatch '^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$') {
    throw "包名格式不对: $Package（要像 top.chaoxi.app 这样至少两段，只允许字母数字下划线）"
  }
  $bgPath = 'android\app\build.gradle'
  $g = Read-Text $bgPath
  $oldPkg = ([regex]::Match($g, 'applicationId\s+"([^"]+)"')).Groups[1].Value
  $g = $g -replace '(applicationId\s+")[^"]*(")', "`${1}$Package`${2}"
  $g = $g -replace '(namespace\s*=?\s*")[^"]*(")', "`${1}$Package`${2}"
  Write-Text $bgPath $g

  $c2 = Read-Text $capPath
  $c2 = $c2 -replace '("appId"\s*:\s*")[^"]*(")', "`${1}$Package`${2}"
  Write-Text $capPath $c2

  $s2 = Read-Text $stringsPath
  $s2 = $s2 -replace '(<string name="package_name">)[^<]*(</string>)', "`${1}$Package`${2}"
  $s2 = $s2 -replace '(<string name="custom_url_scheme">)[^<]*(</string>)', "`${1}$Package`${2}"
  Write-Text $stringsPath $s2
  Write-Host "  [5/6] 包名 $oldPkg -> $Package"
  $pkgChanged = $true
}

# 6) 提升 versionCode / versionName 小版本，方便区分
$bgPath = 'android\app\build.gradle'
$g = Read-Text $bgPath
$vc = [int]([regex]::Match($g, 'versionCode\s+(\d+)')).Groups[1].Value
$vn = [regex]::Match($g, 'versionName\s+"([^"]+)"').Groups[1].Value
$parts = $vn.Split('.')
if ($parts.Length -ge 2) { $parts[$parts.Length - 1] = [string]([int]$parts[$parts.Length - 1] + 1) }
$newVn = $parts -join '.'
$g = $g -replace 'versionCode\s+\d+', "versionCode $($vc + 1)"
$g = $g -replace 'versionName\s+"[^"]+"', "versionName `"$newVn`""
Write-Text $bgPath $g
Write-Host "  [6/6] versionCode $vc -> $($vc + 1) / versionName $vn -> $newVn"

Write-Host ''
Write-Host "完成：应用名 = $Name$(if ($pkgChanged) { "，包名 = $Package" })" -ForegroundColor Green

if ($Build) {
  Write-Host ''
  Write-Host '开始构建...' -ForegroundColor Cyan
  & "$root\build.bat"
} else {
  Write-Host ''
  Write-Host '还没重新打包。要出 APK 就运行 build.bat，或者本脚本加 -Build 参数。'
}
