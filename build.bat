@echo off
rem ============================================================
rem  YueXi / ?? - one-step build
rem  usage:  build.bat          (release)
rem          build.bat debug    (debug)
rem  output: android\app\build\outputs\apk\release\app-release.apk
rem ============================================================
setlocal

set "APPDIR=%~dp0"

rem --- optional local overrides: copy env.local.bat.example to env.local.bat ---
if exist "%APPDIR%env.local.bat" call "%APPDIR%env.local.bat"

rem --- fall back to PATH if NODE_HOME / JAVA_HOME are not preset ---
if defined NODE_HOME (
  set "PATH=%NODE_HOME%;%PATH%"
  set "NPM=%NODE_HOME%\npm.cmd"
  set "NPX=%NODE_HOME%\npx.cmd"
) else (
  set "NPM=npm"
  set "NPX=npx"
)
if defined JAVA_HOME set "PATH=%JAVA_HOME%\bin;%PATH%"

if not defined ANDROID_HOME if defined ANDROID_SDK_ROOT set "ANDROID_HOME=%ANDROID_SDK_ROOT%"

set "TASK=assembleRelease"
set "OUT=release"
if /i "%~1"=="debug" (
  set "TASK=assembleDebug"
  set "OUT=debug"
)

echo [1/3] building web assets...
call "%NPM%" run build
if errorlevel 1 goto :fail

echo [2/3] syncing to android project...
call "%NPX%" cap sync android
if errorlevel 1 goto :fail

echo [3/3] gradle %TASK% ...
cd /d "%APPDIR%android"
call gradlew.bat %TASK% --no-daemon
if errorlevel 1 goto :fail

echo.
echo [OK] output:
dir /b "%APPDIR%android\app\build\outputs\apk\%OUT%\*.apk"
exit /b 0

:fail
echo.
echo [FAIL] build aborted, see the errors above.
exit /b 1
