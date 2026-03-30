# Tech E-Learn

E-learning застосунок на Expo React Native + Node.js + PostgreSQL (Neon.tech).

## Технології
- **Frontend**: Expo SDK 54, React Native 0.81, React Navigation, TypeScript, Material-UI
- **Backend**: Node.js/Express, PostgreSQL (Neon.tech cloud), Multer
- **Auth**: Mock users (student1/teacher1)

## Розділення клієнтів
- `student-mobile` — тільки студентський мобільний/веб-клієнт (student role).
- `teacher-web` — тільки кабінет викладача (teacher role).
- Teacher-функціонал не входить у `student-mobile`.

## Швидкий старт

### Запуск проекту

**Автоматичний запуск:**
```bash
.\START_ALL_COMPLETE.bat
```

Цей скрипт запускає:
- backend (`server`) на `4000`
- teacher web (`teacher-web`) на `8082`
- student app (`student-mobile`) на `8083`

**Ручний запуск:**
```bash
cd server
node src/index.js

cd ..\teacher-web
set EXPO_PUBLIC_API_URL=http://localhost:4000
npx expo start --web --port 8082

cd ..\student-mobile
set EXPO_PUBLIC_API_URL=http://localhost:4000
npx expo start --web --port 8083
```

Відкрийте:
- teacher web: http://localhost:8082
- student app: http://localhost:8083

### Облікові записи

| Username | Password   | Role    |
|----------|------------|---------|
| student1 | student123 | Student |
| teacher1 | teacher123 | Teacher |

## Структура
- `student-mobile/src/` - студентський клієнт
- `teacher-web/src/` - веб-клієнт викладача
- `server/src/` - REST API backend

## API Endpoints
- `POST /auth/login` - авторизація
- `POST /auth/refresh` - оновлення access token по refresh token
- `GET/POST/PATCH/DELETE /courses` - курси
- `GET/POST/PATCH/DELETE /lessons` - уроки
- `GET/POST/PATCH/DELETE /quizzes` - квізи
- `POST /upload` - завантаження файлів

## Auth runbook (JWT + ownership)
- `POST /auth/login` повертає `accessToken` + `refreshToken`.
- `POST /auth/refresh` ротує обидва токени.
- Teacher API перевіряє ownership через `owner_user_id` (курси/уроки/квізи не перетинаються між викладачами).
- `teacher-web` автоматично робить refresh на `401` і повторює запит 1 раз.
- `student-mobile` робить те саме і додатково зберігає токени локально:
	- native: `expo-secure-store`
	- web: `localStorage`

### Мінімальний тест auth із двома вчителями
1. Зареєструвати `teacher_A`, `teacher_B` з кодом `TEACHER_REGISTRATION_CODE`.
2. Увійти під `teacher_A`, створити курс.
3. Увійти під `teacher_B`, перевірити `GET /courses/mine` — курс `teacher_A` не видно.
4. Примусово викликати `POST /auth/refresh` і перевірити, що захищені запити проходять з новим access token.

## База даних
PostgreSQL (Neon.tech): courses, lessons, quizzes, questions, answers, enrollments, quiz_attempts
