# Tech E-Learn

E-learning застосунок на Expo React Native + Node.js + PostgreSQL (Neon.tech).

## Технології
- **Frontend**: Expo SDK 54, React Native 0.81, React Navigation, TypeScript, Material-UI
- **Backend**: Node.js/Express, PostgreSQL (Neon.tech cloud), Multer
- **Auth**: Mock users (student1/teacher1)

## Швидкий старт

### Запуск проекту

**Автоматичний запуск:**
```bash
.\START_ALL.bat
```

**Ручний запуск:**
```bash
cd server
node src/index.js

cd ..
set EXPO_PUBLIC_API_URL=http://localhost:4000
npx expo start --port 8081 --web
```

Відкрийте http://localhost:8081 в браузері.

### Облікові записи

| Username | Password   | Role    |
|----------|------------|---------|
| student1 | student123 | Student |
| teacher1 | teacher123 | Teacher |

## Структура
- `src/app/` - головний додаток
- `src/screens/` - екрани студента/викладача
- `src/web/teacher/` - веб-адмінка викладача
- `src/components/` - UI компоненти
- `src/store/` - API сервіси та контекст
- `server/src/` - REST API backend

## API Endpoints
- `POST /auth/login` - авторизація
- `GET/POST/PATCH/DELETE /courses` - курси
- `GET/POST/PATCH/DELETE /lessons` - уроки
- `GET/POST/PATCH/DELETE /quizzes` - квізи
- `POST /upload` - завантаження файлів

## База даних
PostgreSQL (Neon.tech): courses, lessons, quizzes, questions, answers, enrollments, quiz_attempts
