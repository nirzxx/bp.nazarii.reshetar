@echo off
REM Simple, reliable log capture script for Tech E-Learn diagnostics
REM No complex PowerShell - just pure batch commands that always work

setlocal enabledelayedexpansion
cd /d "%~dp0"

echo.
echo ==========================================
echo   Tech E-Learn Gray Screen Diagnostics
echo ==========================================
echo.

REM Try to find ADB in PATH first
where adb >nul 2>&1
if errorlevel 1 (
    REM ADB not in PATH, try common locations
    if exist "C:\android-tools\platform-tools\adb.exe" (
        set "PATH=C:\android-tools\platform-tools;%PATH%"
    ) else if exist "C:\Program Files\Android\platform-tools\adb.exe" (
        set "PATH=C:\Program Files\Android\platform-tools;%PATH%"
    ) else (
        echo.
        echo ERROR: ADB not found!
        echo.
        echo You need to install Android SDK Platform Tools:
        echo   https://dl.google.com/android/repository/platform-tools-latest-windows.zip
        echo.
        echo After downloading and extracting to C:\android-tools\, run this script again.
        echo.
        pause
        exit /b 1
    )
)

echo [1/4] Checking for connected devices...
echo.
adb devices
echo.

set /p confirm="Do you see your device above? Type 'yes' and press Enter: "
if /i not "%confirm%"=="yes" (
    echo.
    echo ERROR: Device not found. Please:
    echo   1. Connect phone via USB cable
    echo   2. Enable USB Debugging on phone (Settings ^> Developer Options)
    echo   3. Run this script again
    echo.
    pause
    exit /b 1
)

echo.
echo [2/4] Preparing to capture logs...
echo.
echo IMPORTANT: On your phone, do these steps:
echo   1. Open Tech E-Learn app
echo   2. Navigate to a QUIZ WITH CONTENT (must have text/video/question tiles)
echo   3. Wait for GRAY SCREEN to appear
echo   4. Then come back here and press ENTER
echo.
pause

echo.
echo [3/4] Capturing logs (will run for 15 seconds)...
echo.

REM Clear old logs
adb logcat -c 2>nul

REM Capture logs for 15 seconds and save to file
REM Using a timeout trick to capture without hanging forever
timeout /t 1 /nobreak >nul
adb logcat | findstr /I "QuizPlayer API" > "%~dp0quiz-logs.txt" 2>&1 &
set "PID=!ERRORLEVEL!"
timeout /t 15 /nobreak >nul
taskkill /PID !PID! >nul 2>&1

echo Logs captured. Processing...
echo.
echo [4/4] Results:
echo.
echo ==========================================
echo CAPTURED LOGS:
echo ==========================================
echo.

if exist "%~dp0quiz-logs.txt" (
    type "%~dp0quiz-logs.txt"
    echo.
    echo ==========================================
    echo File saved to: quiz-logs.txt
    echo ==========================================
) else (
    echo No logs file created. This might mean:
    echo   - App didn't run
    echo   - You didn't navigate to a quiz with content
    echo   - No QuizPlayer logs were generated
    echo.
    echo Try again and make sure to open a quiz with TEXT/VIDEO/QUESTION tiles.
)

echo.
echo NEXT STEPS:
echo   1. Open quiz-logs.txt in this folder
echo   2. Copy ALL the text
echo   3. Send it to the developer
echo.
echo ALSO SEND:
echo   - Your phone model and Android version
echo   - What you saw on screen (gray, loading, error, etc)
echo.

pause
exit /b 0
