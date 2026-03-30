# Sequence-діаграми для розділу 3

## 1) Login + refresh token

```mermaid
sequenceDiagram
    autonumber
    participant U as Користувач
    participant C as Клієнт (Teacher/Student)
    participant A as Backend API
    participant DB as PostgreSQL

    U->>C: Вводить логін і пароль
    C->>A: POST /auth/login
    A->>DB: Перевірка користувача
    DB-->>A: Дані користувача / role
    A-->>C: accessToken + refreshToken
    C-->>U: Вхід успішний

    Note over C,A: Далі клієнт працює з access token
    C->>A: GET /courses/mine (Authorization: Bearer accessToken)
    A-->>C: 200 OK (дані)

    Note over C,A: Після завершення терміну access token
    C->>A: GET /courses/mine (старий access token)
    A-->>C: 401 Unauthorized

    C->>A: POST /auth/refresh (refreshToken)
    A->>DB: Перевірка користувача і валідності refresh
    DB-->>A: Користувач валідний
    A-->>C: newAccessToken + newRefreshToken

    C->>A: Повтор запиту GET /courses/mine
    A-->>C: 200 OK (дані)
    C-->>U: Сесія продовжена без повторного логіну
```

### Пояснення (для вставки в текст)
Ця діаграма відображає повний цикл автентифікації користувача з механізмом автоматичного оновлення сесії. На першому етапі користувач вводить облікові дані, клієнт надсилає запит `POST /auth/login`, після чого сервер перевіряє користувача в базі даних та повертає пару токенів: короткоживучий `access token` і довгоживучий `refresh token`. Далі всі захищені запити виконуються з `access token` у заголовку `Authorization`.

Ключовий момент показаний у другій половині діаграми: коли `access token` завершується, сервер повертає `401 Unauthorized`. Клієнт не переводить користувача на екран входу, а автоматично викликає `POST /auth/refresh` з `refresh token`. Якщо токен валідний і користувач існує в базі, сервер повертає нову пару токенів. Після цього клієнт повторює початковий запит, і користувач продовжує роботу без видимого розриву сесії.

Такий підхід дозволяє досягти балансу між безпекою і зручністю. Безпека забезпечується коротким життям `access token`, а зручність — прозорим поновленням сесії через `refresh token`. Для клієнтської частини це критично, оскільки користувач не повинен втрачати контекст роботи через технічні деталі автентифікації. У практичному сенсі цей механізм також зменшує кількість повторних логінів і покращує стабільність UX у довших сесіях навчання.

---

## 2) Teacher створює курс / урок / квіз

```mermaid
sequenceDiagram
    autonumber
    participant T as Викладач
    participant W as Teacher Web
    participant A as Backend API
    participant DB as PostgreSQL

    T->>W: Відкриває форму "Новий курс"
    T->>W: Вводить title, description, password
    W->>A: POST /courses (Bearer accessToken)
    A->>DB: INSERT course (owner_user_id, teacher_email)
    DB-->>A: courseId
    A-->>W: 201 Created (course)

    T->>W: Додає урок до курсу
    W->>A: POST /courses/:id/lessons
    A->>DB: Перевірка ownership + INSERT lesson
    DB-->>A: lessonId
    A-->>W: 201 Created (lesson)

    T->>W: Створює квіз для уроку
    W->>A: POST /quizzes (lessonId або courseId)
    A->>DB: Перевірка ownership + INSERT quiz
    DB-->>A: quizId
    A-->>W: 201 Created (quiz)

    T->>W: Додає питання і відповіді
    W->>A: POST /quizzes/:id/questions
    A->>DB: INSERT question
    DB-->>A: questionId
    A-->>W: 201 Created

    W->>A: POST /questions/:id/answers
    A->>DB: INSERT answers
    DB-->>A: answerIds
    A-->>W: 201 Created

    W-->>T: Курс, урок і квіз готові до публікації
```

### Пояснення (для вставки в текст)
Друга діаграма демонструє типовий контентний workflow викладача: створення курсу, додавання уроку та підготовка квізу. Спочатку викладач заповнює форму курсу у web-інтерфейсі, після чого клієнт надсилає `POST /courses`. На сервері виконується не лише вставка даних, а й прив’язка курсу до конкретного викладача (`owner_user_id`, `teacher_email`). Це важливо для подальшого розмежування доступу між різними викладачами.

На наступному кроці до створеного курсу додається урок через `POST /courses/:id/lessons`. Перед збереженням сервер перевіряє ownership: викладач може модифікувати лише власні курси. Та сама логіка застосовується і при створенні квізу — через `POST /quizzes` із передачею `lessonId` або `courseId`. Після створення квізу викладач додає питання та варіанти відповідей окремими запитами (`POST /quizzes/:id/questions`, `POST /questions/:id/answers`).

У результаті формується повний навчальний блок, який складається з курсу, уроку та тестового контенту. Перевага такого сценарію — чітка послідовність дій і декомпозиція API на невеликі керовані операції. Це спрощує як реалізацію на клієнті, так і обробку помилок на сервері. Для бакалаврської роботи ця діаграма підтверджує, що реалізація покриває реальний сценарій використання системи, де викладач не лише створює одиничний об’єкт, а проходить повний процес підготовки навчального матеріалу.
