@echo off
cd /d "%~dp0"
call npm ci --ignore-scripts --omit=optional
if errorlevel 1 goto done
node tools\build-portable.mjs
:done
pause
