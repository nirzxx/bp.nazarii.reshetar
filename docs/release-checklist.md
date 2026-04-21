# Release Checklist

## Target architecture

- Student app: native mobile builds only (Android and iOS)
- Teacher app: website only
- Backend: separate API service
- Database: one shared PostgreSQL instance

## 1) Backend release

- Deploy folder: server
- Required env vars:
  - DATABASE_URL
  - PORT
  - JWT_ACCESS_SECRET
  - JWT_REFRESH_SECRET
  - JWT_ACCESS_TTL
  - JWT_REFRESH_TTL
  - TEACHER_REGISTRATION_CODE
  - STUDENT_REGISTRATION_CODE
  - CORS_ORIGINS
  - PUBLIC_BASE_URL
  - UPLOAD_DIR (optional)
  - UPLOAD_MAX_BYTES (optional)
- Verify:
  - GET /health returns 200
  - POST /auth/login works for student and teacher
  - Course create/list/delete flow works for teacher token

## 2) Teacher web release

- App folder: teacher-web
- Build target: static website deployment
- Required env vars:
  - EXPO_PUBLIC_API_URL=https://YOUR_BACKEND_DOMAIN
- Verify:
  - Login page opens
  - Teacher can create/edit course
  - Upload returns working URL from backend

## 3) Student mobile release (Expo EAS)

- App folder: student-mobile
- Required files:
  - app.config.js
  - eas.json
  - .env with EXPO_PUBLIC_API_URL
- Build commands:
  - npm run build:android:preview
  - npm run build:ios:preview
  - npm run build:android:production
  - npm run build:ios:production
- Each build script runs student-mobile validation first:
  - TypeScript typecheck
  - Expo doctor
- Submit channels:
  - Android: Play Console Internal testing first
  - iOS: TestFlight first

## 4) Pre-release quality gate

Run from repo root:

npm run quality:check

Must pass:
- app boundary checks
- student-mobile typecheck
- teacher-web typecheck
- server syntax checks

## 5) Final staging validation

- Teacher creates course on deployed teacher web
- Student logs in from real phone build (preview/internal)
- Student can see and open course content
- Quiz submission succeeds
- Session refresh works

## 6) Production cutover

- Switch web and mobile env to production backend URL
- Build production artifacts
- Publish website
- Publish Android and iOS releases from tested artifacts
