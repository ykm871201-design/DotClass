@echo off
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
 echo Please install Node.js 24 or later.
 pause
 exit /b 1
)
node start.ts --open
if errorlevel 1 pause
