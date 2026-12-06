@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0"

if not exist "logs" mkdir "logs"

set "LOG_FILE=logs\ui-dev.log"
set "ERR_FILE=logs\ui-error.log"

echo [%date% %time%] Starting Quinox UI setup... > "%LOG_FILE%"

if not exist "node_modules" (
  where pnpm >nul 2>nul
  if !errorlevel! equ 0 (
    echo [Quinox UI] node_modules not found. Running pnpm install...
    echo [%date% %time%] Running pnpm install... >> "%LOG_FILE%"
    call pnpm install >> "%LOG_FILE%" 2>> "%ERR_FILE%"
  ) else (
    echo [Quinox UI] node_modules not found. Running npm install...
    echo [%date% %time%] Running npm install... >> "%LOG_FILE%"
    call npm install --no-audit --no-fund >> "%LOG_FILE%" 2>> "%ERR_FILE%"
  )
  if errorlevel 1 (
    echo [Quinox UI] Dependency install failed. Check %ERR_FILE% for details.
    pause
    exit /b 1
  )
)

echo [Quinox UI] Starting Next.js dev server at http://localhost:3000 ...
echo [%date% %time%] Starting npm run dev... >> "%LOG_FILE%"
call npm run dev >> "%LOG_FILE%" 2>> "%ERR_FILE%"

if errorlevel 1 (
  echo [Quinox UI] Server exited with an error. Check %ERR_FILE% for details.
  pause
  exit /b 1
)
