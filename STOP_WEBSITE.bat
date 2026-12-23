@echo off
setlocal
echo ========================================================
echo  CivicPulse - Stopping Local Development Server
echo ========================================================

taskkill /FI "WINDOWTITLE eq CivicPulse Server*" /T /F >nul 2>nul
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173 " ^| findstr "LISTENING"') do (
  echo [INFO] Terminating process PID %%a on port 5173...
  taskkill /PID %%a /F >nul 2>nul
)

echo [DONE] CivicPulse server stopped (if running).
endlocal
