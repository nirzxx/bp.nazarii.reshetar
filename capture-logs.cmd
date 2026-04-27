@REM PowerShell version of log capture script (more robust)
@echo off
PowerShell -NoProfile -ExecutionPolicy Bypass -Command "& {
    Write-Host '=====================================' -ForegroundColor Cyan
    Write-Host ' Tech E-Learn Gray Screen Diagnostics' -ForegroundColor Cyan
    Write-Host '=====================================' -ForegroundColor Cyan
    Write-Host ''
    
    Write-Host '[1/4] Checking for ADB...' -ForegroundColor Yellow
    try {
        $adbVersion = adb version 2>&1
        Write-Host 'ADB Found: OK' -ForegroundColor Green
    } catch {
        Write-Host 'ERROR: ADB not found!' -ForegroundColor Red
        Write-Host 'Download Android SDK Platform Tools: https://dl.google.com/android/repository/platform-tools-latest-windows.zip' -ForegroundColor White
        Write-Host 'Extract to C:\android-tools\ and try again' -ForegroundColor White
        Exit 1
    }
    
    Write-Host ''
    Write-Host '[2/4] Checking connected devices...' -ForegroundColor Yellow
    adb devices
    
    Write-Host ''
    Write-Host 'Do you see your device? Press ENTER to continue...' -ForegroundColor White
    $null = Read-Host
    
    Write-Host ''
    Write-Host '[3/4] Clearing old logs...' -ForegroundColor Yellow
    adb logcat -c
    
    Write-Host ''
    Write-Host '[4/4] Ready to capture logs!' -ForegroundColor Green
    Write-Host ''
    Write-Host 'NEXT STEPS:' -ForegroundColor Cyan
    Write-Host '1. On your phone, open Tech E-Learn' -ForegroundColor White
    Write-Host '2. Go to a QUIZ WITH CONTENT (must have text/video tiles)' -ForegroundColor White
    Write-Host '3. Wait for GRAY SCREEN' -ForegroundColor White
    Write-Host '4. Come back here and press ENTER' -ForegroundColor White
    Write-Host ''
    Write-Host 'Press ENTER when ready...' -ForegroundColor Yellow
    $null = Read-Host
    
    Write-Host ''
    Write-Host 'Capturing logs (this will run for 20 seconds)...' -ForegroundColor Green
    
    # Start capturing logs
    $logFile = 'quiz-logs.txt'
    $job = Start-Job -ScriptBlock {
        param($file)
        adb logcat | Where-Object { $_ -match 'QuizPlayer|API' } | Out-File -FilePath $file -Append
    } -ArgumentList $logFile
    
    # Wait 20 seconds
    Start-Sleep -Seconds 20
    
    # Stop the job
    Stop-Job $job
    Remove-Job $job
    
    Write-Host 'Done!' -ForegroundColor Green
    Write-Host ''
    Write-Host '=====================================' -ForegroundColor Cyan
    Write-Host 'Captured Logs:' -ForegroundColor Cyan
    Write-Host '=====================================' -ForegroundColor Cyan
    Write-Host ''
    
    if (Test-Path $logFile) {
        Get-Content $logFile
        Write-Host ''
        Write-Host "Logs saved to: $logFile" -ForegroundColor Green
    } else {
        Write-Host 'No logs captured. Make sure:' -ForegroundColor Yellow
        Write-Host '- App opened successfully' -ForegroundColor White
        Write-Host '- You navigated to quiz WITH content' -ForegroundColor White
        Write-Host '- Gray screen appeared' -ForegroundColor White
    }
    
    Write-Host ''
    Write-Host 'NEXT:' -ForegroundColor Cyan
    Write-Host '1. Copy the logs above' -ForegroundColor White
    Write-Host '2. Send them to the developer' -ForegroundColor White
    Write-Host '3. Include device info (model, Android version)' -ForegroundColor White
    Write-Host ''
    Read-Host 'Press ENTER to close'
}"
