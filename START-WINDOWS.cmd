@echo off
cd /d "%~dp0"
if not exist node_modules call npm install
if errorlevel 1 (
  pause
  exit /b 1
)
echo Open http://localhost:3000 in your browser. Keep this window open.
call npm start
pause
