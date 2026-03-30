# Tech E-Learn — Карта структури проекту

```mermaid
graph TD
    ROOT["📁 bp.nazarii.reshetar/\n────────────────────\npackage.json ⚠️ ROOT-ДУБЛІКАТ\ntsconfig.json ⚠️ ROOT-ДУБЛІКАТ\nSTART_ALL_COMPLETE.bat ✅\nSTART_ALL_COMPLETE.ps1 ✅\nREADME.md ✅"]

    ROOT --> SERVER["📁 server/\n──────────\npackage.json ✅\nDockerfile ✅"]
    ROOT --> STUDENT["📁 student-mobile/\n──────────────────\npackage.json ✅\nbabel.config.js ✅\nApp.tsx ✅ (entry)\nindex.js ✅\ntsconfig.json ✅"]
    ROOT --> TEACHER["📁 teacher-web/\n────────────────\npackage.json ✅\nbabel.config.js ✅\nApp.tsx ✅ (entry)\nindex.html ✅\nindex.js ✅\ntsconfig.json ✅"]

    SERVER --> SRV_SRC["📁 src/\n──────\nindex.js ✅ (807 рядків — всі маршрути)\ndb.js ✅ (720 рядків — всі запити до БД)"]

    STUDENT --> ST_SRC["📁 src/"]
    ST_SRC --> ST_APP["📁 app/\nApp.tsx ⚠️ ДУБЛІКАТ entry"]
    ST_SRC --> ST_COMP["📁 components/ (16 файлів) 🔴 ДУБЛЬ з teacher"]
    ST_SRC --> ST_FORMS["📁 components/forms/ (2 файли) 🔴 ДУБЛЬ з teacher"]
    ST_SRC --> ST_NAV["📁 navigation/\nBottomTabs.tsx ✅"]
    ST_SRC --> ST_SCR["📁 screens/student/ (11 екранів) ✅"]
    ST_SRC --> ST_SVC["📁 services/\napi.ts ✅ (відрізняється від teacher)"]
    ST_SRC --> ST_STORE["📁 store/\nAuthContext.tsx ✅\ncourses.ts ✅\nquizzes.ts ✅\ntokenStorage.ts ✅\nLanguageContext.tsx 🟡 ТІЛЬКИ ТУТА\nlanguageStorage.ts 🟡 ТІЛЬКИ ТУТА"]
    ST_SRC --> ST_STYLES["📁 styles/ 🔴 ДУБЛЬ з teacher\ntheme.ts (різний)\nresponsive.ts (ідент.)\nThemeProvider.tsx (ідент.)"]
    ST_SRC --> ST_TYPES["📁 types/ 🔴 ДУБЛЬ з teacher\nCourse.ts (ідент.)\nModule.ts (ідент.)\nQuiz.ts (різний)\nnavigation.ts (різний)"]
    ST_SRC --> ST_UTILS["📁 utils/\nactionLogger.ts ✅"]
    ST_SRC --> ST_WEB["📁 web/ ❌ ПОРОЖНЯ"]
    ST_SRC --> ST_DATA["📁 data/ ❌ ПОРОЖНЯ"]

    TEACHER --> TH_SRC["📁 src/"]
    TH_SRC --> TH_COMP["📁 components/ (16 файлів) 🔴 ДУБЛЬ зі student"]
    TH_SRC --> TH_FORMS["📁 components/forms/ (2 файли) 🔴 ДУБЛЬ зі student"]
    TH_SRC --> TH_SCR["📁 screens/teacher/ (5 екранів) ✅"]
    TH_SRC --> TH_SVC["📁 services/\napi.ts ✅ (відрізняється від student)"]
    TH_SRC --> TH_STORE["📁 store/\nAuthContext.tsx ✅\ncourses.ts ✅\nquizzes.ts ✅\ntokenStorage.ts ✅"]
    TH_SRC --> TH_STYLES["📁 styles/ 🔴 ДУБЛЬ зі student\ntheme.ts (різний)\nresponsive.ts (ідент.)\nThemeProvider.tsx (ідент.)"]
    TH_SRC --> TH_TYPES["📁 types/ 🔴 ДУБЛЬ зі student\nCourse.ts (ідент.)\nModule.ts (ідент.)\nQuiz.ts (різний)\nnavigation.ts (різний)"]
    TH_SRC --> TH_WEB["📁 web/teacher/ (АКТИВНА UI-система)"]
    TH_WEB --> TH_WEB_COMP["📁 components/ (15 компонентів) ✅\nWebTeacherLayout.tsx ✅"]
    TH_WEB --> TH_ADMIN["📁 admin/\nTeacherAdminScreen.tsx ✅\nLessonEditScreen.tsx ✅\ntheme.ts ⚠️ ДУБЛЬ styles/theme.ts"]
```

---

## Легенда

| Символ | Значення |
|--------|----------|
| ✅ | Файл/папка потрібна, все добре |
| ⚠️ | Потенційна проблема / дублікат |
| 🔴 | Масовий дубль між пакетами |
| 🟡 | Є лише в одному пакеті (відсутня в іншому) |
| ❌ | Порожня папка — можна видалити |

---

## Зведений список проблем

### ❌ Порожні папки (можна видалити)
| Папка | Статус |
|---|---|
| `student-mobile/src/web/` | 0 файлів |
| `student-mobile/src/data/` | 0 файлів |

---

### ⚠️ Дублікати на рівні кореня
| Файл | Проблема |
|---|---|
| `package.json` (root) | Схожий на `student-mobile/package.json`, схоже не використовується |
| `tsconfig.json` (root) | Дублює конфіги підпроектів |

---

### 🔴 Дублікати між `student-mobile` та `teacher-web`

**Повністю ідентичні файли (точні копії):**
- `components/ContinueLearningCard.tsx`
- `components/CourseCard.tsx`
- `components/CourseForm.tsx`
- `components/CourseHeader.tsx`
- `components/CourseItem.tsx`
- `components/FilterChip.tsx`
- `components/ModuleCard.tsx`
- `components/forms/CourseForm.tsx`
- `components/forms/LessonForm.tsx`
- `types/Course.ts`
- `types/Module.ts`
- `styles/responsive.ts`
- `styles/ThemeProvider.tsx`

**Файли що розійшлися (однакова назва, різний вміст):**
- `components/Buttons.tsx`
- `components/CourseColumn.tsx`
- `components/FullScreenTextEditor.tsx`
- `components/HorizontalCourseCard.tsx`
- `components/LessonItem.tsx`
- `components/QuizPlayer.tsx`
- `components/ScreenContainer.tsx`
- `components/SearchInput.tsx`
- `styles/theme.ts`
- `types/Quiz.ts`
- `types/navigation.ts`
- `store/AuthContext.tsx`
- `store/courses.ts`
- `store/quizzes.ts`
- `store/tokenStorage.ts`

---

### 🟡 Окремі спостереження

| Проблема | Деталь |
|---|---|
| `student-mobile/src/app/App.tsx` | Дублює `student-mobile/App.tsx` — два entry point |
| `teacher-web/src/web/teacher/admin/theme.ts` | Третя копія теми — вже є `teacher-web/src/styles/theme.ts` |
| `LanguageContext` + `languageStorage` | Реалізовані тільки в student-mobile, teacher-web не має i18n |
| `server/src/index.js` (807 рядків) | Всі маршрути в одному файлі — варто розбити на роутери |
| `server/src/db.js` (720 рядків) | Всі запити в одному файлі — варто розбити по моделях |
| `teacher-web/src/components/` | 16 компонентів скопійовано зі student — реальна UI в `teacher-web/src/web/teacher/components/`. Перша папка може бути мертвим кодом |

---

## 💡 Рекомендована структура (рефакторинг)

```
bp.nazarii.reshetar/
├── packages/
│   ├── shared/          ← NEW: спільні types, styles, components
│   │   ├── types/
│   │   ├── styles/
│   │   └── components/
│   ├── student-mobile/  ← тільки студентський специфічний код
│   └── teacher-web/     ← тільки teacher-специфічний код
└── server/
    ├── routes/          ← розбити index.js по роутерах
    └── models/          ← розбити db.js по моделях
```
