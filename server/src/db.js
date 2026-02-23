import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

// Set client encoding to UTF-8
process.env.PGCLIENTENCODING = 'UTF8';

const pool = new pg.Pool({ 
  connectionString: process.env.DATABASE_URL,
  application_name: 'tech-elearn',
  statement_timeout: 30000
});

// Set UTF-8 for all connections
pool.on('connect', (client) => {
  client.query('SET client_encoding = UTF8');
});

export async function initDb() {
  // Users table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      email TEXT,
      full_name TEXT,
      role TEXT NOT NULL DEFAULT 'student',
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);
  
  await pool.query(`
    CREATE TABLE IF NOT EXISTS courses (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      teacher TEXT,
      password TEXT
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS lessons (
      id SERIAL PRIMARY KEY,
      course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      attachment_url TEXT
    );
  `);
  await pool.query('ALTER TABLE courses DROP COLUMN IF EXISTS level');
  await pool.query('ALTER TABLE courses ADD COLUMN IF NOT EXISTS teacher TEXT');
  await pool.query('ALTER TABLE lessons ADD COLUMN IF NOT EXISTS attachment_url TEXT');
  await pool.query('ALTER TABLE lessons ADD COLUMN IF NOT EXISTS quiz_id INTEGER REFERENCES quizzes(id) ON DELETE SET NULL');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS enrollments (
      id SERIAL PRIMARY KEY,
      student_username TEXT NOT NULL,
      course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
      enrolled_at TIMESTAMP DEFAULT NOW(),
      UNIQUE(student_username, course_id)
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS quizzes (
      id SERIAL PRIMARY KEY,
      course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
      title TEXT NOT NULL
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS questions (
      id SERIAL PRIMARY KEY,
      quiz_id INTEGER REFERENCES quizzes(id) ON DELETE CASCADE,
      text TEXT NOT NULL
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS answers (
      id SERIAL PRIMARY KEY,
      question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      is_correct BOOLEAN NOT NULL DEFAULT false
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS quiz_tiles (
      id SERIAL PRIMARY KEY,
      quiz_id INTEGER REFERENCES quizzes(id) ON DELETE CASCADE,
      position INTEGER NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('text','video','question')),
      text_content TEXT,
      video_url TEXT,
      question_id INTEGER REFERENCES questions(id) ON DELETE SET NULL
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id SERIAL PRIMARY KEY,
      quiz_id INTEGER REFERENCES quizzes(id) ON DELETE CASCADE,
      student_username TEXT NOT NULL,
      started_at TIMESTAMP DEFAULT NOW(),
      finished_at TIMESTAMP,
      score INTEGER DEFAULT 0
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS quiz_attempt_answers (
      id SERIAL PRIMARY KEY,
      attempt_id INTEGER REFERENCES quiz_attempts(id) ON DELETE CASCADE,
      question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
      answer_id INTEGER REFERENCES answers(id) ON DELETE SET NULL
    );
  `);

  // Seed test data with cat image lesson
  const existingCourses = await pool.query('SELECT COUNT(*) FROM courses');
  if (existingCourses.rows[0].count == 0) {
    const course = await pool.query(
      'INSERT INTO courses(title, description, teacher) VALUES($1, $2, $3) RETURNING id',
      ['JavaScript Basics', 'Learn the fundamentals of JavaScript programming', 'Teacher One']
    );
    const courseId = course.rows[0].id;

    // Lesson with cat image
    const catImageContent = `# JavaScript Types

JavaScript has several basic data types:

- String: "Hello, World!"
- Number: 42, 3.14
- Boolean: true, false
- Array: [1, 2, 3, 4]
- Object: {name: "John", age: 30}

![Cute Programming Cat](https://images.unsplash.com/photo-1574158622682-e40e69881006?w=500&h=400&fit=crop)

Remember: Understanding these basic types is critical for learning JavaScript!`;

    await pool.query(
      'INSERT INTO lessons(course_id, title, content) VALUES($1, $2, $3)',
      [courseId, 'JavaScript Data Types', catImageContent]
    );

    // Enroll test user
    await pool.query(
      'INSERT INTO enrollments(student_username, course_id) VALUES($1, $2) ON CONFLICT DO NOTHING',
      ['student1', courseId]
    );
  }
}

export const db = {
  async listCourses() {
    const { rows } = await pool.query('SELECT * FROM courses ORDER BY id DESC');
    return rows;
  },
  async getCourse(id) {
    const { rows } = await pool.query('SELECT * FROM courses WHERE id=$1', [id]);
    const course = rows[0];
    if (!course) return null;
    const lessons = await pool.query('SELECT * FROM lessons WHERE course_id=$1 ORDER BY id ASC', [id]);
    course.lessons = lessons.rows;
    return course;
  },
  async addCourse(course) {
    const { rows } = await pool.query(
      'INSERT INTO courses(title, description, teacher) VALUES($1,$2,$3) RETURNING *',
      [course.title, course.description, course.teacher || null]
    );
    return rows[0];
  },
  async updateCourse(id, patch) {
    const existing = await this.getCourse(id);
    if (!existing) return null;
    const title = patch.title ?? existing.title;
    const description = patch.description ?? existing.description;
    const teacher = patch.teacher ?? existing.teacher;
    const password = patch.password !== undefined ? patch.password : existing.password;
    const { rows } = await pool.query(
      'UPDATE courses SET title=$1, description=$2, teacher=$3, password=$4 WHERE id=$5 RETURNING *',
      [title, description, teacher, password, id]
    );
    return rows[0];
  },
  async removeCourse(id) {
    await pool.query('DELETE FROM lessons WHERE course_id=$1', [id]);
    await pool.query('DELETE FROM courses WHERE id=$1', [id]);
  },
  async addLesson(courseId, lesson) {
    const { rows } = await pool.query(
      'INSERT INTO lessons(course_id, title, content, attachment_url) VALUES($1,$2,$3,$4) RETURNING *',
      [courseId, lesson.title, lesson.content, lesson.attachment_url ?? null]
    );
    return rows[0];
  },
  async updateLesson(id, patch) {
    const existing = await pool.query('SELECT * FROM lessons WHERE id=$1', [id]);
    const current = existing.rows[0];
    if (!current) return null;
    const title = patch.title ?? current.title;
    const content = patch.content ?? current.content;
    const attachment_url = patch.attachment_url ?? current.attachment_url ?? null;
    const quiz_id = patch.quiz_id !== undefined ? patch.quiz_id : (patch.quizId !== undefined ? patch.quizId : current.quiz_id);
    const { rows } = await pool.query(
      'UPDATE lessons SET title=$1, content=$2, attachment_url=$3, quiz_id=$4 WHERE id=$5 RETURNING id, course_id, title, content, attachment_url, quiz_id as "quizId"',
      [title, content, attachment_url, quiz_id, id]
    );
    return rows[0];
  },
  async deleteLesson(id) {
    await pool.query('DELETE FROM lessons WHERE id=$1', [id]);
  },
  async getLesson(id) {
    const { rows } = await pool.query('SELECT id, course_id, title, content, attachment_url, quiz_id as "quizId" FROM lessons WHERE id=$1', [id]);
    return rows[0];
  },
  async enrollStudent(username, courseId) {
    const { rows } = await pool.query(
      'INSERT INTO enrollments(student_username, course_id) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING *',
      [username, courseId]
    );
    return rows[0];
  },
  async getEnrollments(username) {
    const { rows } = await pool.query(
      `SELECT c.* FROM courses c 
       JOIN enrollments e ON c.id = e.course_id 
       WHERE e.student_username=$1 
       ORDER BY e.enrolled_at DESC`,
      [username]
    );
    return rows;
  },
  async isEnrolled(username, courseId) {
    const { rows } = await pool.query(
      'SELECT * FROM enrollments WHERE student_username=$1 AND course_id=$2',
      [username, courseId]
    );
    return rows.length > 0;
  },

  // Quizzes
  async listQuizzes(courseId) {
    const { rows } = await pool.query(
      'SELECT * FROM quizzes WHERE course_id=$1 ORDER BY id DESC',
      [courseId]
    );
    return rows;
  },

  async getQuiz(id) {
    const { rows } = await pool.query('SELECT * FROM quizzes WHERE id=$1', [id]);
    const quiz = rows[0];
    if (!quiz) return null;
    const questions = await pool.query('SELECT * FROM questions WHERE quiz_id=$1 ORDER BY id', [id]);
    const questionIds = questions.rows.map(q => q.id);
    let answersByQuestion = {};
    if (questionIds.length) {
      const ans = await pool.query('SELECT * FROM answers WHERE question_id = ANY($1::int[]) ORDER BY id', [questionIds]);
      answersByQuestion = ans.rows.reduce((acc, a) => {
        acc[a.question_id] = acc[a.question_id] || [];
        acc[a.question_id].push(a);
        return acc;
      }, {});
    }
    quiz.questions = questions.rows.map(q => ({ ...q, answers: answersByQuestion[q.id] || [] }));
    const tiles = await pool.query(
      'SELECT * FROM quiz_tiles WHERE quiz_id=$1 ORDER BY position ASC, id ASC',
      [id]
    );
    quiz.tiles = tiles.rows.map(t => ({ ...t }));
    return quiz;
  },

  async createQuiz(courseId, quiz) {
    const { rows } = await pool.query(
      'INSERT INTO quizzes(course_id, title) VALUES($1,$2) RETURNING *',
      [courseId, quiz.title]
    );
    return rows[0];
  },

  async updateQuiz(id, patch) {
    const current = await this.getQuiz(id);
    if (!current) return null;
    const title = patch.title ?? current.title;
    const { rows } = await pool.query('UPDATE quizzes SET title=$1 WHERE id=$2 RETURNING *', [title, id]);
    return rows[0];
  },

  async deleteQuiz(id) {
    await pool.query('DELETE FROM quizzes WHERE id=$1', [id]);
  },

  async addQuestion(quizId, payload) {
    const { rows } = await pool.query(
      'INSERT INTO questions(quiz_id, text) VALUES($1,$2) RETURNING *',
      [quizId, payload.text]
    );
    return rows[0];
  },

  async updateQuestion(id, patch) {
    const existing = await pool.query('SELECT * FROM questions WHERE id=$1', [id]);
    const q = existing.rows[0];
    if (!q) return null;
    const text = patch.text ?? q.text;
    const { rows } = await pool.query('UPDATE questions SET text=$1 WHERE id=$2 RETURNING *', [text, id]);
    return rows[0];
  },

  async deleteQuestion(id) {
    await pool.query('DELETE FROM questions WHERE id=$1', [id]);
  },

  async addAnswer(questionId, payload) {
    const { rows } = await pool.query(
      'INSERT INTO answers(question_id, text, is_correct) VALUES($1,$2,$3) RETURNING *',
      [questionId, payload.text, !!payload.is_correct]
    );
    return rows[0];
  },

  async updateAnswer(id, patch) {
    const existing = await pool.query('SELECT * FROM answers WHERE id=$1', [id]);
    const a = existing.rows[0];
    if (!a) return null;
    const text = patch.text ?? a.text;
    const is_correct = patch.is_correct ?? a.is_correct;
    const { rows } = await pool.query(
      'UPDATE answers SET text=$1, is_correct=$2 WHERE id=$3 RETURNING *',
      [text, is_correct, id]
    );
    return rows[0];
  },

  async deleteAnswer(id) {
    await pool.query('DELETE FROM answers WHERE id=$1', [id]);
  },

  // Tiles
  async listTiles(quizId) {
    const { rows } = await pool.query(
      'SELECT * FROM quiz_tiles WHERE quiz_id=$1 ORDER BY position ASC, id ASC',
      [quizId]
    );
    return rows;
  },

  async addTile(quizId, payload) {
    const { type } = payload;
    const { rows: maxRows } = await pool.query(
      'SELECT COALESCE(MAX(position),0) AS maxpos FROM quiz_tiles WHERE quiz_id=$1',
      [quizId]
    );
    const nextPos = (maxRows[0]?.maxpos || 0) + 1;
    const text_content = type === 'text' ? payload.text_content || '' : null;
    const video_url = type === 'video' ? payload.video_url || null : null;
    const question_id = type === 'question' ? payload.question_id || null : null;
    const { rows } = await pool.query(
      `INSERT INTO quiz_tiles(quiz_id, position, type, text_content, video_url, question_id)
       VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,
      [quizId, nextPos, type, text_content, video_url, question_id]
    );
    return rows[0];
  },

  async updateTile(id, patch) {
    const existing = await pool.query('SELECT * FROM quiz_tiles WHERE id=$1', [id]);
    const t = existing.rows[0];
    if (!t) return null;
    const position = patch.position ?? t.position;
    const type = patch.type ?? t.type;
    const text_content = patch.text_content ?? t.text_content;
    const video_url = patch.video_url ?? t.video_url;
    const question_id = patch.question_id ?? t.question_id;
    const { rows } = await pool.query(
      `UPDATE quiz_tiles SET position=$1, type=$2, text_content=$3, video_url=$4, question_id=$5
       WHERE id=$6 RETURNING *`,
      [position, type, text_content, video_url, question_id, id]
    );
    return rows[0];
  },

  async deleteTile(id) {
    await pool.query('DELETE FROM quiz_tiles WHERE id=$1', [id]);
  },

  // Users
  async createUser(username, password, email, fullName, role = 'student') {
    const { rows } = await pool.query(
      'INSERT INTO users(username, password, email, full_name, role) VALUES($1,$2,$3,$4,$5) RETURNING *',
      [username, password, email, fullName, role]
    );
    return rows[0];
  },

  async getUserByUsername(username) {
    const { rows } = await pool.query('SELECT * FROM users WHERE username=$1', [username]);
    return rows[0];
  },

  async getAllUsers() {
    const { rows } = await pool.query('SELECT id, username, email, full_name, role, created_at FROM users');
    return rows;
  },

  async updateUserPassword(username, newPassword) {
    const { rows } = await pool.query(
      'UPDATE users SET password=$1 WHERE username=$2 RETURNING *',
      [newPassword, username]
    );
    return rows[0];
  },

  // Attempts
  async submitAttempt(quizId, username, answers) {
    const { rows: attemptRows } = await pool.query(
      'INSERT INTO quiz_attempts(quiz_id, student_username, started_at, finished_at) VALUES($1,$2,NOW(),NOW()) RETURNING *',
      [quizId, username]
    );
    const attempt = attemptRows[0];
    let correct = 0;
    for (const a of answers || []) {
      const { questionId, answerId } = a;
      await pool.query(
        'INSERT INTO quiz_attempt_answers(attempt_id, question_id, answer_id) VALUES($1,$2,$3)',
        [attempt.id, questionId, answerId || null]
      );
      if (answerId) {
        const { rows } = await pool.query('SELECT is_correct FROM answers WHERE id=$1', [answerId]);
        if (rows[0]?.is_correct) correct += 1;
      }
    }
    const { rows: totalQ } = await pool.query('SELECT COUNT(*)::int AS cnt FROM questions WHERE quiz_id=$1', [quizId]);
    const total = totalQ[0]?.cnt || 0;
    await pool.query('UPDATE quiz_attempts SET score=$1 WHERE id=$2', [correct, attempt.id]);
    return { attemptId: attempt.id, score: correct, total };
  }
};
