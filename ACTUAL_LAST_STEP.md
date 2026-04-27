# ULTIMATE SIMPLIFICATION - No Technical Knowledge Required

## If you have a Windows PC with phone connected:

### 100% Automatic Way (Copy-Paste Only)

Open PowerShell on your PC and paste this entire block:

```powershell
# Step 1: Check device
Write-Host "Checking for your phone..." -ForegroundColor Cyan
adb devices

# Step 2: Clear old logs  
Write-Host "Preparing..." -ForegroundColor Cyan
adb logcat -c

# Step 3: Instructions
Write-Host ""
Write-Host "NOW DO THIS ON YOUR PHONE:" -ForegroundColor Yellow
Write-Host "1. Open Tech E-Learn app"
Write-Host "2. Go to a quiz WITH text/video content"  
Write-Host "3. Wait for gray screen"
Write-Host "4. Come back here and press ENTER"
Write-Host ""
Read-Host "Press ENTER when you see gray screen"

# Step 4: Capture
Write-Host ""
Write-Host "Capturing logs for 20 seconds..." -ForegroundColor Green
$output = adb logcat | Select-Object -First 500
$output | Where-Object { $_ -match 'QuizPlayer|API' } | Out-File "quiz-logs.txt"

# Step 5: Show results
Write-Host ""
Write-Host "==================" -ForegroundColor Cyan
Write-Host "LOGS CAPTURED:" -ForegroundColor Cyan
Write-Host "==================" -ForegroundColor Cyan
Get-Content "quiz-logs.txt"
Write-Host ""
Write-Host "Logs saved to: quiz-logs.txt" -ForegroundColor Green
```

Copy this → Paste into PowerShell → Follow the steps → Get logs

---

## OR: If even that's too complex

1. Install Logcat Reader app on phone (Play Store, free)
2. Open → Start Recording
3. Open our app and quiz
4. Wait for gray screen
5. Stop recording in app
6. Copy the logs and send

---

## OR: Just tell me what you see

If logs are too confusing, just describe:
- When you open quiz, what's on screen? (gray, loading spinner, error message, blank white, something else?)
- Does app crash or does it stay open?
- Can you scroll or interact?

That alone helps narrow it down.

---

**Pick ONE of these three and do it. That's all I need to fix the bug.** 🎯
