# Gray Screen Bug Diagnostics Guide

## Current Status
- ✅ Comprehensive diagnostic logging added to code
- ⏳ New APK being built with EAS (Build ID: d4d67097-adaa-4e30-953f-ca719b539923)
- Build URL: https://expo.dev/accounts/nirzx/projects/tech-elearn-student/builds/d4d67097-adaa-4e30-953f-ca719b539923

## What Was Changed
Added detailed console logging in two places:

### 1. Network Layer (`src/services/api.ts`)
When quiz data is loaded from API, logs show:
- `🔍 API RESPONSE [/quizzes/{id}]` - Raw data received
- Quiz structure: id, title, question count, tile count
- Tile types and their question links

### 2. Component Layer (`src/components/QuizPlayer.tsx`)
Shows real-time rendering decisions:
- `🎯 QuizPlayer: LOADING quiz id=X` - Data fetch starts
- `🎯 QuizPlayer: Raw quiz received` - API response unpacked
- `🎯 QuizPlayer: NORMALIZED` - After sanitization
- `🎯 QuizPlayer: RENDER DECISION` - Mode selected (tiles vs questions)
- `🎯 QuizPlayer: RENDER TILE` - Individual tile rendering

## How to Capture Logs

### Method 1: Expo Dev Menu (Easiest for User)
1. **Install the new APK** once the build completes
2. **On your phone**, shake the device while the quiz is loading
3. Select **"View all logs"** from the menu
4. Open the quiz with content again
5. Take a screenshot of all logs showing `🎯` or `🔍` messages

### Method 2: ADB (If you have Android SDK installed)
```powershell
# Connect phone via USB cable
adb devices

# Clear old logs
adb logcat -c

# Capture only our diagnostic logs
adb logcat | findstr "🎯|🔍"

# Then open the quiz on your phone
# Copy the terminal output and send it
```

### Method 3: React DevTools (Advanced)
1. Download Flipper: https://fbflipper.com/
2. Connect phone via USB
3. Open Flipper → Select your device
4. Go to "Logs" tab
5. Filter for "QuizPlayer" or "API"
6. Open quiz and capture logs

## What the Logs Will Tell Us

The logs will appear in this sequence:

```
🔍 API RESPONSE [/quizzes/123]: status=200
  - quiz.id: 123
  - quiz.title: "Lesson 1 Quiz"
  - quiz.questions: 2
  - quiz.tiles: 3
  - tile types: text, video, question
  - first tile: id=456, type=text, has_question_id=false

🎯 QuizPlayer: LOADING quiz id=123
🎯 QuizPlayer: Raw quiz received: { id: 123, title: "...", questionCount: 2, tileCount: 3 }
🎯 QuizPlayer: NORMALIZED - tiles: 3 questions: 2
  tile[0]: id=456, type=text, qId=null, hasText=true, hasVideo=false
  tile[1]: id=457, type=video, qId=null, hasText=false, hasVideo=true
  tile[2]: id=458, type=question, qId=98, hasText=false, hasVideo=false

🎯 QuizPlayer: RENDER DECISION {
  hasTilesWithQuestions: true,
  tilesCount: 3,
  questionsCount: 2,
  tileTypes: [ 'text', 'video', 'question' ],
  tileQuestionLinks: [
    { id: 456, type: 'text', qId: null, exists: false },
    { id: 457, type: 'video', qId: null, exists: false },
    { id: 458, type: 'question', qId: 98, exists: true }
  ]
}

🎯 QuizPlayer: RENDER TILE id=456 type=text hasQuestion=false
🎯 QuizPlayer: RENDER TILE id=457 type=video hasQuestion=false  
🎯 QuizPlayer: RENDER TILE id=458 type=question hasQuestion=true
```

## Diagnostic Decision Tree

**If you see logs like above:**
- ✅ Data is loading correctly
- ✅ Tiles are being received from API
- ✅ Rendering code is executing
- **Problem**: Visual issue (styling/layout)

**If you see only one log message:**
- ❌ Likely error during load
- **Next step**: Check for red error messages in logs

**If you see `RENDER DECISION` but `hasTilesWithQuestions = false`:**
- ❌ Tiles not linking to questions properly
- **Problem**: Quiz data structure issue on server

**If you see zero `🎯` or `🔍` messages:**
- ❌ Component not being used or major error
- **Problem**: Check if QuizPlayer is actually being called

## After Capturing Logs

1. **Share the complete log output** (copy-paste from terminal or screenshot)
2. I will analyze exactly where the gray screen is happening
3. We'll apply targeted fix based on what the logs reveal

## Expected Build Time
- EAS Free tier: 15-30 minutes from queue
- You'll see QR code once build completes
- Download via Expo Go or install directly to phone

## Questions or Issues?
If the APK doesn't install or logs aren't appearing:
1. Try uninstalling the old APK first: `adb uninstall com.techlearn.student`
2. Clear app cache: Settings → Apps → Tech E-Learn → Clear Cache
3. Restart the phone
4. Install fresh APK

---

**Last Updated**: April 27, 2026
**Next Step**: Wait for build to complete, install APK, capture logs from quiz with tiles
