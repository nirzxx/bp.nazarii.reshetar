@echo off
REM Automatic ADB Logcat Capture Script for Gray Screen Diagnostics
REM This script helps capture logs from Android device without needing to type commands manually

setlocal enabledelayedexpansion

echo.
echo ======================================
echo  Tech E-Learn Gray Screen Diagnostics
echo ======================================
echo.

REM Check if ADB is available
where adb >nul 2>nul
if errorlevel 1 (
    echo ERROR: ADB not found in PATH
    echo.
    echo You need to install Android SDK Platform Tools first:
    echo 1. Download: https://dl.google.com/android/repository/platform-tools-latest-windows.zip
    echo 2. Extract to C:\android-tools\
    echo 3. Run this script again
    echo.
    pause
    exit /b 1
)

echo [1/4] Checking for connected devices...
adb devices

set /p device_check="Do you see your device in the list above? (yes/no): "
if /i not "%device_check%"=="yes" (
    echo.
    echo ERROR: No device found. Please:
    echo - Connect your Android phone via USB
    echo - Enable USB Debugging (Settings > Developer Options > USB Debugging)
    echo - Try this script again
    echo.
    pause
    exit /b 1
)

echo.
echo [2/4] Clearing old logs...
adb logcat -c

echo.
echo [3/4] Starting log capture...
echo.
echo INSTRUCTIONS:
echo 1. Now open Tech E-Learn app on your phone
echo 2. Navigate to a QUIZ WITH CONTENT (text/video/questions)
echo 3. Wait for the GRAY SCREEN to appear
echo 4. Come back here and press ENTER to stop recording
echo.
echo Logs will be saved to: quiz-logs.txt
echo.
pause

echo Capturing logs (press Ctrl+C when done, or wait for next prompt)...
REM Capture logs for up to 30 seconds or until interrupted
timeout /t 30 /nobreak >nul
adb logcat | findstr "QuizPlayer" > quiz-logs.txt

echo.
echo [4/4] Log capture complete!
echo.
echo Logs saved to: quiz-logs.txt
echo.
echo ======================================
echo Contents of captured logs:
echo ======================================
echo.
type quiz-logs.txt

if %filesize%==0 (
    echo.
    echo WARNING: No QuizPlayer logs found!
    echo.
    echo This could mean:
    echo - App didn't load the quiz
    echo - Component code wasn't reached
    echo - You didn't see the gray screen
    echo.
    echo Try again and make sure you:
    echo 1. Navigate to a quiz WITH content (text/video tiles)
    echo 2. Wait for gray screen to appear
    echo 3. Then stop the log capture
    echo.
)

echo.
echo Next steps:
echo 1. Copy the logs above
    echo 2. Send them to: [developer contact]
echo 3. Include this info:
echo    - What you saw on screen (gray, loading, error, etc)
echo    - Which quiz you tested
echo    - Your phone model and Android version
echo.

pause
