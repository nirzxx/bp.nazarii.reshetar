# Android App Setup — Debug APK with Metro

## 📱 What You Have

**File:** `student-mobile/app-debug.apk` (55.23 MB)
- Debug APK built for arm64-v8a architecture
- **Requires Metro development server** (this is by design for dev builds)
- Connected to production backend: `https://bp-nazarii-reshetar.onrender.com`

## ✅ What's Fixed

- ✅ Login form placeholder text now **visible** (email, password, name fields)
- ✅ App **correctly resolves** production backend URL
- ✅ All API calls configured with **centralized URL resolver**

## 🚀 Installation & Setup

### Step 1: Install APK on Phone/Device

```bash
# Connect phone via USB (enable USB Debugging in Developer Options)
adb install student-mobile/app-debug.apk
```

Or download `app-debug.apk` and install manually:
- Transfer file to phone
- Open file manager → find `app-debug.apk`
- Tap to install → confirm permissions

### Step 2: Start Metro Development Server

On your **PC/Mac**, in the project directory:

```bash
cd student-mobile
npx expo start --dev-client
```

This starts the Metro bundler, which the app needs to fetch the JavaScript code.

### Step 3: Connect Phone to Metro

When Metro starts, it shows:
```
Press a │ android
Press w │ web
Scan QR code
```

**Two options:**

#### Option A: Scan QR Code (Recommended)
- In the installed app on phone, tap "Scan QR Code"
- Scan the QR from your PC screen
- App will load and connect ✅

#### Option B: Manual Connection (if QR fails)
- Make sure phone and PC are on **same WiFi network**
- Open app on phone → tap icon/menu
- Enter your PC IP + port (e.g., `192.168.1.100:8081`)

### Step 4: Test the App

1. **Login screen** should show clearly (placeholder text visible)
2. **Login** with your account credentials
3. App should fetch courses/data from the backend

## 📝 Metro Server Behavior

- **Must stay running** while using the app
- Serves JavaScript bundle to the app
- Hot-reload enabled (code changes update immediately)
- Logs all requests/errors in terminal

Stop Metro: Press `Ctrl+C` in terminal

## ❓ Troubleshooting

### "Unable to load script" Error
- ❌ Metro server not running on PC
- ✅ Start Metro with `npx expo start --dev-client`
- Ensure phone can reach your PC's IP (same WiFi)

### Login fields invisible or very faint
- ❌ This was a placeholder color issue (now fixed)
- ✅ If still faint, update code and rebuild via Metro (hot-reload)

### "Network request failed" on login
- ❌ Backend unreachable
- ✅ Check: `https://bp-nazarii-reshetar.onrender.com` is online
- ✅ API URL hardcoded to production backend

### App crashes on startup
- Check terminal logs from Metro bundler
- Common: Dependency missing or old build cache
- Try: `npm install && npx expo start --dev-client`

## 🔧 Technical Details

**App Configuration:**
- `EXPO_PUBLIC_API_URL=https://bp-nazarii-reshetar.onrender.com`
- `APP_ENV=development`
- Architecture: arm64-v8a (Android 64-bit)
- Min SDK: 24, Target SDK: 36

**Modified Files (committed):**
- `src/app/App.tsx` — Login form placeholder colors
- `src/services/api.ts` — Centralized API URL resolver
- `src/store/courses.ts` — Uses centralized URL
- `src/screens/student/CourseDetailScreen.tsx` — Uses centralized URL

## 🚫 Limitations

- **Cannot run offline** — requires Metro + connected PC
- **No native bundling** — this is debug mode for development
- For **standalone APK** (no Metro required), would need Expo cloud build (`eas build`) or GitHub Actions CI/CD

## 📦 Future: Standalone Release APK

To avoid needing Metro:
```bash
eas build --platform android --distribution internal
```
This builds via Expo cloud with embedded JavaScript bundle.
Requires Expo account and credentials.

## ℹ️ Build Info

- Built: `npm run build:android` / `gradlew app:assembleDebug`
- Java: Temurin JDK 21.0.10
- Gradle: 8.14.3
- React Native: 0.81.5
- Expo SDK: 54
- React: 19.1
