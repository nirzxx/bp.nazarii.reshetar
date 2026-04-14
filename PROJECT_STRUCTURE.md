# Tech E-Learn — Актуальна структура проекту

Документ відображає поточний стан після чистки дубльованих модулів і розділення ролей.

## Високорівнева схема

```mermaid
graph TD
    ROOT["bp.nazarii.reshetar/"]
    ROOT --> SERVER["server/\nShared backend API"]
    ROOT --> STUDENT["student-mobile/\nStudent mobile app"]
    ROOT --> TEACHER["teacher-web/\nTeacher web app"]
    ROOT --> SHARED_TYPES["shared-types/\nShared package placeholder"]
    ROOT --> API_PLACEHOLDER["api-server/\nLegacy placeholder"]
```

## Runtime модулі

1. server
2. student-mobile
3. teacher-web

## Нерuntime модулі

1. api-server: заглушка, не використовується для запуску.
2. shared-types: заготовка під спільні типи.

## Деталізація по пакетах

### 1) server

- src/index.js: Express API, auth, courses, lessons, quizzes, uploads.
- src/db.js: SQL-запити та ініціалізація БД.
- package.json: окремі скрипти запуску backend.

### 2) student-mobile

- Призначення: тільки студентський мобільний застосунок.
- Важливо: teacher-папки видалені зі student-mobile.

Поточна структура src:
- app/
- App.tsx
- index.tsx
- components/
- navigation/
- screens/student/
- services/
- store/
- styles/
- types/
- utils/
- web/ (порожня)

### 3) teacher-web

- Призначення: тільки teacher web.

Поточна структура src:
- components/
- screens/teacher/
- services/
- store/
- styles/
- types/
- web/teacher/

## Правила ізоляції (чинні)

1. У student-mobile немає screens/teacher і web/teacher.
2. У teacher-web немає screens/student.
3. Немає крос-імпортів між teacher-web і student-mobile.
4. Один backend і одна база даних обслуговують обидва клієнти.

## Що вже видалено

1. Видалено legacy дублікати apps/mobile і apps/websites.
2. Видалено teacher-код із student-mobile.

## Поточний технічний борг

1. server/src/index.js і server/src/db.js великі за розміром, бажано розбити на модулі.
2. student-mobile/src/web порожня, можна або використовувати, або видалити.
3. Є потенційні дублікати компонентів між teacher-web/src/components і teacher-web/src/web/teacher/components, потрібен окремий аудит використання.

## Цільова модель релізу

1. Teacher: web deploy окремо.
2. Student: mobile build (Expo/EAS) окремо.
3. Backend: окремий deploy з однією спільною БД.
