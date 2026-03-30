#!/usr/bin/env pwsh
# Tech E-Learn - Full Stack Startup Script
# Запускає Backend + Teacher Web + Student Mobile в окремих вікнах терміналу

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  Tech E-Learn - Full Stack Startup" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# 1. Kill existing Node processes
Write-Host "[1/4] Зупиняю попередні процеси..." -ForegroundColor Yellow
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1

# 2. Get script directory
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

# 3. Start Backend in new window
Write-Host "[2/4] Запускаю Backend на порту 4000..." -ForegroundColor Yellow
$backendScript = @"
cd '$scriptDir\server'
`$env:TEACHER_REGISTRATION_CODE='TUKE+'
`$env:STUDENT_REGISTRATION_CODE='student+'
node src/index.js
pause
"@

$backendScript | Out-File -FilePath "$env:TEMP\run_backend.ps1" -Encoding UTF8 -Force
Start-Process pwsh -ArgumentList "-NoExit -File `"$env:TEMP\run_backend.ps1`"" -WindowStyle Normal

Start-Sleep -Seconds 3

# 4. Start Teacher Web in new window
Write-Host "[3/4] Запускаю Teacher Web на порту 8082..." -ForegroundColor Yellow
$teacherWebScript = @"
`$env:PORT='8082'
cd '$scriptDir\teacher-web'
npm start
pause
"@

$teacherWebScript | Out-File -FilePath "$env:TEMP\run_teacher_web.ps1" -Encoding UTF8 -Force
Start-Process pwsh -ArgumentList "-NoExit -File `"$env:TEMP\run_teacher_web.ps1`"" -WindowStyle Normal

Start-Sleep -Seconds 2

# 5. Start Student Mobile in new window
Write-Host "[4/4] Запускаю Student Mobile на порту 8083..." -ForegroundColor Yellow
$mobileScript = @"
`$env:EXPO_PUBLIC_API_URL=`"http://localhost:4000`"
`$env:EXPO_NO_DOCTOR='1'
cd '$scriptDir\student-mobile'
npx expo start --port 8083 --web --clear
pause
"@

$mobileScript | Out-File -FilePath "$env:TEMP\run_mobile.ps1" -Encoding UTF8 -Force
Start-Process pwsh -ArgumentList "-NoExit -File `"$env:TEMP\run_mobile.ps1`"" -WindowStyle Normal

Write-Host ""
Write-Host "============================================" -ForegroundColor Yellow
Write-Host "  ✅ ВСЕ ЗАПУЩЕНО!" -ForegroundColor Yellow
Write-Host "============================================" -ForegroundColor Yellow
Write-Host ""
Write-Host "Backend:         http://localhost:4000" -ForegroundColor Cyan
Write-Host "Teacher Web:     http://localhost:8082" -ForegroundColor Cyan
Write-Host "Student Mobile:  http://localhost:8083" -ForegroundColor Cyan
Write-Host ""
Write-Host "Браузери повинні автоматично відкритися" -ForegroundColor White
Write-Host "Якщо ні - відкрийте вручну за посиланнями вище" -ForegroundColor Yellow
Write-Host ""
Write-Host "Для зупинки: закрийте вікна терміналів" -ForegroundColor White
Write-Host ""

# Open browsers
Start-Process "http://localhost:8082"
Start-Sleep -Seconds 2
Start-Process "http://localhost:8083"

Write-Host "Натисніть Enter щоб закрити це вікно..." -ForegroundColor Gray
Read-Host
