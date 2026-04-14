# Tech E-Learn Monorepo

This repository contains one backend and two separate client applications with strict role boundaries:

- Teacher app: web only
- Student app: mobile only (real phones)

## Architecture Decision

### 1) Teacher is web only
- App folder: teacher-web
- Runs in browser
- Contains only teacher UI and teacher routes

### 2) Student is mobile only
- App folder: student-mobile
- Runs on Android and iOS devices (Expo / EAS)
- Contains only student UI and student routes

### 3) Backend and database are shared
- Backend folder: server
- One REST API for both apps
- One shared PostgreSQL database

This is the intended product model and the required direction for all further development.

## Hard Rules (Non-Negotiable)

1. No shared route files between teacher and student apps.
2. No shared screen folders between teacher and student apps.
3. No teacher screens inside student-mobile.
4. No student screens inside teacher-web.
5. No cross-imports from teacher-web to student-mobile and vice versa.
6. Shared logic must live in backend API, not by reusing UI files across apps.

## Repository Scope

### Active runtime modules
- server
- teacher-web
- student-mobile

### Legacy or placeholder module
- api-server (placeholder, not used for runtime)
- shared-types (shared package placeholder)

### Removed legacy modules
- apps/mobile (removed)
- apps/websites (removed)

## Local Development

### Start backend
From project root:

```bash
cd server
node src/index.js
```

Backend default URL:
- http://localhost:4000

### Start teacher web (web only)
From project root:

```bash
cd teacher-web
set EXPO_PUBLIC_API_URL=http://localhost:4000
npx expo start --web --port 8081
```

### Start student mobile (phone-first)
From project root:

```bash
cd student-mobile
set EXPO_PUBLIC_API_URL=http://localhost:4000
npx expo start
```

For real phone testing, localhost is not enough. Use your machine LAN IP in EXPO_PUBLIC_API_URL, for example:

```bash
set EXPO_PUBLIC_API_URL=http://192.168.1.100:4000
```

Phone and backend machine must be in the same Wi-Fi network.

## Build and Deploy Strategy

### Teacher web
- Build and deploy as a website
- Target: Vercel, Netlify, Cloudflare Pages, or similar

### Student mobile
- Build native apps with EAS Build
- Target: Android APK/AAB and iOS IPA
- Mobile app points to hosted backend URL via EXPO_PUBLIC_API_URL

Release files:
- student-mobile/app.config.js
- student-mobile/eas.json
- student-mobile/.env.example

### Backend
- Deploy separately as API service
- Keep one shared database
- Configure CORS for web domains
- Use HTTPS and environment secrets

Release env templates:
- server/.env.example
- server/.env.production.example

## API Ownership

Backend is the only source of truth for:
- authentication
- courses
- lessons
- quizzes
- enrollments
- uploads

Clients must not duplicate backend business logic.

## Separation Checklist Before Release

1. Teacher app has only teacher routes and teacher screens.
2. Student app has only student routes and student screens.
3. No cross-imports between teacher-web and student-mobile.
4. Both apps use the same backend base URL format through EXPO_PUBLIC_API_URL.
5. Backend endpoints are role-protected (teacher and student permissions).

## Release Commands

Student mobile (from student-mobile):

1. npm run build:android:preview
2. npm run build:ios:preview
3. npm run build:android:production
4. npm run build:ios:production

Full release checklist:

- docs/release-checklist.md

## Current Direction

If code currently violates these boundaries, treat it as technical debt and refactor toward this README contract.

## Current Technical Debt

1. server/src/index.js and server/src/db.js are too large and should be split into modules.
2. student-mobile/src/web is currently empty and should either be used intentionally or removed.
3. teacher-web/src/components and teacher-web/src/web/teacher/components may still contain duplicated UI and need a usage audit.

## Code Quality Workflow

Run all core quality checks with one command from project root:

```bash
npm run quality:check
```

This command executes:
1. boundary validation between teacher and student apps,
2. TypeScript typecheck for student-mobile,
3. TypeScript typecheck for teacher-web,
4. backend syntax checks in server.

This README is the architecture contract for the project.
