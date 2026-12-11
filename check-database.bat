@echo off
title Om Video - database check
cd /d "%~dp0"
echo ============================================================
echo   Om Video - checking that data is saved in MongoDB
echo ============================================================
echo.

where node >nul 2>nul
if errorlevel 1 goto nonode

echo Checking packages (installs anything new, takes a minute the first time)...
call npm install --no-audit --no-fund --loglevel=error
echo.

rem Creates .env if needed and asks for the MongoDB link if it is missing
node scripts\setupEnv.js --ask
if errorlevel 2 goto nolink
echo.

echo ---------- 1. Connecting to MongoDB ----------
node scripts\checkDb.js
if errorlevel 1 goto noconnect
echo.

echo ---------- 2. Starting the API in a new window ----------
start "Om Video API (keep open)" cmd /k "node src\server.js"
echo Waiting for the API to start...
timeout /t 12 /nobreak >nul

echo.
echo ---------- 3. Login + setup test (saves a test user) ----------
node scripts\testApi.js
echo.

echo ---------- 4. What is in MongoDB now ----------
node scripts\checkDb.js
echo.
echo ============================================================
echo   Done. Look for "Everything was saved" in step 3 above.
echo   Keep the "Om Video API" window open while you use the app.
echo ============================================================
goto end

:nonode
echo [X] Node.js is not installed. Install the LTS version from https://nodejs.org and run this again.
goto end

:nolink
echo.
echo [X] The MongoDB link was not saved. Run this file again and paste the link when asked.
goto end

:noconnect
echo.
echo [X] Could not connect to MongoDB. Read the message above, fix it, and run this file again.
goto end

:end
echo.
pause
