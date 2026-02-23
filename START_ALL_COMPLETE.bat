@echo off
REM Скрипт для запуску Backend + Teacher Web + Student Mobile
REM Tech E-Learn Project

setlocal enabledelayedexpansion

echo.
echo ============================================
echo  Tech E-Learn - Full Stack Startup
echo ============================================
echo.

REM 1. Kill existing Node processes
echo [1/4] Зупиняю попередні процеси...
taskkill /F /IM node.exe /T >nul 2>&1

REM 2. Start Backend
echo [2/4] Запускаю Backend на порту 4000...
start "Tech-ELearn-Backend" cmd /k "cd /d %~dp0\server && node src/index.js"

REM 3. Wait for backend to start
timeout /t 3 /nobreak

REM 4. Start Teacher Web (Teacher portal)
echo [3/4] Запускаю Teacher Web на порту 8082...
start "Tech-ELearn-TeacherWeb" cmd /k "cd /d %~dp0\teacher-web && set PORT=8082 && npm start"

REM 5. Start Student Mobile (Expo)
echo [4/4] Запускаю Student Mobile на порту 8083...
set EXPO_PUBLIC_API_URL=http://localhost:4000
set EXPO_NO_DOCTOR=1
start "Tech-ELearn-StudentMobile" cmd /k "cd /d %~dp0\student-mobile && npx expo start --port 8083 --web --clear"

echo.
echo ============================================
echo  ✅ ВСЕ ЗАПУЩЕНО!
echo ============================================
echo.
echo Backend:         http://localhost:4000
echo Teacher Web:     http://localhost:8082
echo Student Mobile:  http://localhost:8083
echo.
echo Браузери повинні автоматично відкритися
echo Якщо ні - відкрийте вручну за посиланнями вище
echo.
echo Для зупинки: закрийте вікна терміналів
echo.

pause
