# 🎯 Console Log Capture Instructions

## 📱 What to Do Right Now

1. **Wait for build to complete** (15-30 minutes)
2. When you see the QR code → **Scan it or use the download link**
3. **Uninstall** the old APK if it's still on your phone:
   ```
   adb uninstall com.techlearn.student
   ```
4. **Install the new APK**

## 📊 Capturing Console Logs

### ✅ EASIEST METHOD (Recommended)

On your Android phone:
1. **Open the app**
2. **Navigate to a quiz that has content** (text/video/questions)
3. **Wait for gray screen** to appear
4. **Shake your phone** (literally shake it)
5. A menu will pop up → Select **"View all logs"**
6. **Screenshot everything** you see with `🎯` or `🔍` in it
7. **Send me the screenshot or copy-paste the text**

### 🔧 ALTERNATIVE METHOD (If you have ADB installed)

On your computer:
```powershell
# 1. Connect phone via USB
# 2. Run these commands:
adb logcat -c  # Clear old logs

adb logcat | findstr "🎯|🔍|QuizPlayer|API"
```

Then:
- Open the quiz on your phone
- Copy all the terminal output
- Send it to me

### 💻 ADVANCED METHOD (Flipper)

1. Download Flipper: https://fbflipper.com/
2. Connect phone via USB
3. Open Flipper
4. Select your device
5. Go to **"Logs"** tab  
6. Open quiz on phone
7. Screenshot the logs

---

## 🎯 What I'm Looking For

I want to see **log messages** that start with these patterns:

```
🔍 API RESPONSE        ← Network data received
🎯 QuizPlayer: LOADING ← Component starting
🎯 QuizPlayer: NORMALIZED ← Data structure
🎯 QuizPlayer: RENDER DECISION ← Which mode (tiles vs questions)
🎯 QuizPlayer: RENDER TILE ← Each tile being drawn
```

## ⏱️ Timing

Once the build is done:
- Download/scan QR: **5 minutes**
- Uninstall old + Install new: **5 minutes**  
- Run test: **1 minute**
- Total: **~15 minutes from now**

Build link: https://expo.dev/accounts/nirzx/projects/tech-elearn-student/builds/d4d67097-adaa-4e30-953f-ca719b539923

---

**After you capture the logs, send them back and I'll know exactly what's causing the gray screen.**
