@echo off
title Om Video - add 4 priests
cd /d "%~dp0"
echo Adds 4 priests: registered on the priest portal (with photo) and approved by the admin.
echo Remove them later with: npm run seed:priests -- --remove
echo.
if "%~1"=="" (
  node scripts\seedSamplePriests.js
) else (
  node scripts\seedSamplePriests.js --phone=%~1
)
echo.
pause
