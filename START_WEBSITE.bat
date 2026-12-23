@echo off
setlocal
cd /d "%~dp0"

echo ========================================================
echo  CivicPulse - Starting Local Development Server
echo ========================================================

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not in PATH.
  echo Install Node.js 18+ from https://nodejs.org/ and try again.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [INFO] Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

echo [INFO] Starting Vite dev server on http://localhost:5173 ...
start "CivicPulse Server" cmd /k "cd /d ""%~dp0"" && npm run dev -- --host 127.0.0.1 --port 5173"
timeout /t 3 /nobreak >nul
start "" "http://localhost:5173/"

echo [DONE] CivicPulse launched. Close the server window or run STOP_WEBSITE.bat to stop.
endlocal
