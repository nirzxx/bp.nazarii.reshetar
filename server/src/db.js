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
  // Users table - no username, only ID-based auth
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      password TEXT NOT NULL,
      email TEXT NOT NULL,
      full_name TEXT,
      role TEXT NOT NULL DEFAULT 'student',
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  // Drop username column if it exists
  await pool.query('ALTER TABLE users DROP COLUMN IF EXISTS username CASCADE');
  
  // Ensure required columns exist
  await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT NOT NULL');
  await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name TEXT');
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'student'");
  await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW()');
  
  // Email-role unique constraint (allows same email for different roles)
  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS users_email_role_unique_idx
    ON users (LOWER(email), role)
    WHERE email IS NOT NULL
  `);
  
  await pool.query(`
    CREATE TABLE IF NOT EXISTS courses (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      teacher_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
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

  await pool.query(`
    CREATE TABLE IF NOT EXISTS lesson_completions (
      id SERIAL PRIMARY KEY,
      student_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      completed_at TIMESTAMP DEFAULT NOW(),
      UNIQUE(student_user_id, lesson_id)
    );
  `);
  
  // Drop old username-based columns
  await pool.query('ALTER TABLE courses DROP COLUMN IF EXISTS teacher CASCADE');
  await pool.query('ALTER TABLE courses DROP COLUMN IF EXISTS teacher_username CASCADE');
  
  // Drop old text-based enrollment
  await pool.query('ALTER TABLE enrollments DROP COLUMN IF EXISTS student_username CASCADE');
  await pool.query('ALTER TABLE enrollments DROP CONSTRAINT IF EXISTS "UNIQUE(student_username, course_id)" CASCADE');
  await pool.query('ALTER TABLE quiz_attempts DROP COLUMN IF EXISTS student_username CASCADE');

  // Recreate tables with ID-only approach
  await pool.query(`
    CREATE TABLE IF NOT EXISTS enrollments (
      id SERIAL PRIMARY KEY,
      student_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      enrolled_at TIMESTAMP DEFAULT NOW(),
      UNIQUE(student_user_id, course_id)
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS course_unlocks (
      id SERIAL PRIMARY KEY,
      student_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      unlocked_at TIMESTAMP DEFAULT NOW(),
      UNIQUE(student_user_id, course_id)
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
      student_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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

  // Create indexes
  await pool.query('CREATE INDEX IF NOT EXISTS idx_courses_teacher_user_id ON courses(teacher_user_id)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_enrollments_student_user_id ON enrollments(student_user_id)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_course_unlocks_student_user_id ON course_unlocks(student_user_id)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_course_unlocks_course_id ON course_unlocks(course_id)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_lesson_completions_student_user_id ON lesson_completions(student_user_id)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_lesson_completions_lesson_id ON lesson_completions(lesson_id)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_quiz_attempts_student_user_id ON quiz_attempts(student_user_id)');

  // Seed test data
  const existingCourses = await pool.query('SELECT COUNT(*)::int as count FROM courses');
  if (existingCourses.rows[0].count === 0) {
    // Create a default teacher user if not exists
    const { rows: teacherRows } = await pool.query(
      `SELECT id FROM users WHERE email=$1 AND role=$2 LIMIT 1`,
      ['teacher1@techlearn.edu', 'teacher']
    );
    let teacherId = teacherRows[0]?.id;
    
    if (!teacherId) {
      const teacher = await pool.query(
        `INSERT INTO users(password, email, full_name, role) 
         VALUES($1, $2, $3, $4) RETURNING id`,
        ['teacher123', 'teacher1@techlearn.edu', 'Teacher One', 'teacher']
      );
      teacherId = teacher.rows[0].id;
    }

    // Create course
    const course = await pool.query(
      'INSERT INTO courses(title, description, teacher_user_id, password) VALUES($1, $2, $3, $4) RETURNING id',
      ['JavaScript Basics', 'Learn the fundamentals of JavaScript programming', teacherId, null]
    );
    const courseId = course.rows[0].id;

    // Lesson with content
    await pool.query(
      'INSERT INTO lessons(course_id, title, content) VALUES($1, $2, $3)',
      [courseId, 'JavaScript Data Types', `# JavaScript Types\n\nJavaScript has several basic data types:\n\n- String: "Hello, World!"\n- Number: 42, 3.14\n- Boolean: true, false\n- Array: [1, 2, 3, 4]\n- Object: {name: "John", age: 30}\n\n![Cute Programming Cat](https://images.unsplash.com/photo-1574158622682-e40e69881006?w=500&h=400&fit=crop)\n\nRemember: Understanding these basic types is critical!`]
    );
  }
}

export const db = {
  async listCourses() {
    const { rows } = await pool.query(
      `SELECT
         c.*,
         COALESCE(NULLIF(u.full_name, ''), u.email, 'Teacher') AS teacher,
         COUNT(l.id)::int AS lessons_count,
         COUNT(*) FILTER (
           WHERE (
             COALESCE(NULLIF(BTRIM(l.content), ''), '') <> ''
             OR COALESCE(NULLIF(BTRIM(l.attachment_url), ''), '') <> ''
           )
         )::int AS lessons_count_with_material,
         COALESCE(
           JSON_AGG(
             JSON_BUILD_OBJECT(
               'id', l.id,
               'title', l.title,
               'content', l.content,
               'attachment_url', l.attachment_url
             )
             ORDER BY l.id
           ) FILTER (WHERE l.id IS NOT NULL),
           '[]'::json
         ) AS lessons
       FROM courses c
       LEFT JOIN users u ON u.id = c.teacher_user_id
       LEFT JOIN lessons l ON l.course_id = c.id
       GROUP BY c.id, u.full_name, u.email
       ORDER BY c.id DESC`
    );
    return rows;
  },
  async getCourse(id, userId = null) {
    const { rows } = await pool.query(
      `SELECT
         c.*,
         COALESCE(NULLIF(u.full_name, ''), u.email, 'Teacher') AS teacher
       FROM courses c
       LEFT JOIN users u ON u.id = c.teacher_user_id
       WHERE c.id = $1`,
      [id]
    );
    const course = rows[0];
    if (!course) return null;

    if (userId) {
      const { rows: accessRows } = await pool.query(
        `SELECT EXISTS(
           SELECT 1
           FROM enrollments e
           WHERE e.student_user_id = $1 AND e.course_id = $2
         ) OR EXISTS(
           SELECT 1
           FROM course_unlocks cu
           WHERE cu.student_user_id = $1 AND cu.course_id = $2
         ) AS has_access`,
        [Number(userId), Number(id)]
      );
      course.user_has_course_access = !Boolean(String(course.password ?? '').trim()) || Boolean(accessRows[0]?.has_access);

      const lessons = await pool.query(
        `SELECT
           l.*,
           CASE WHEN lc.id IS NOT NULL THEN TRUE ELSE FALSE END AS completed
         FROM lessons l
         LEFT JOIN lesson_completions lc
           ON lc.lesson_id = l.id AND lc.student_user_id = $2
         WHERE l.course_id=$1
         ORDER BY l.id ASC`,
        [id, Number(userId)]
      );
      course.lessons = lessons.rows;
    } else {
      const lessons = await pool.query(
        'SELECT l.*, FALSE AS completed FROM lessons l WHERE l.course_id=$1 ORDER BY l.id ASC',
        [id]
      );
      course.lessons = lessons.rows;
    }

    return course;
  },
  async addCourse(course) {
    const teacherUserId = course.teacher_user_id ?? course.teacherUserId ?? null;
    const { rows } = await pool.query(
      'INSERT INTO courses(title, description, teacher_user_id, password) VALUES($1,$2,$3,$4) RETURNING *',
      [course.title, course.description, teacherUserId, course.password ?? null]
    );
    return rows[0];
  },

  async listCoursesByTeacherUserId(teacherUserId) {
    const { rows } = await pool.query(
      'SELECT * FROM courses WHERE teacher_user_id=$1 ORDER BY id DESC',
      [teacherUserId]
    );
    return rows;
  },

  async getTeacherStatsByUserId(teacherUserId) {
    const normalizedTeacherId = Number(teacherUserId);

    const { rows } = await pool.query(
      `SELECT
         COUNT(DISTINCT c.id)::int AS courses_count,
         COUNT(e.id)::int AS enrollments_count,
         COUNT(DISTINCT e.student_user_id)::int AS students_count
       FROM courses c
       LEFT JOIN enrollments e ON e.course_id = c.id
       WHERE c.teacher_user_id = $1`,
      [normalizedTeacherId]
    );

    const row = rows[0] || {};
    return {
      coursesCount: Number(row.courses_count || 0),
      studentsCount: Number(row.students_count || 0),
      enrollmentsCount: Number(row.enrollments_count || 0),
    };
  },

  async getTeacherStudentsByUserId(teacherUserId) {
    const normalizedTeacherId = Number(teacherUserId);

    const { rows } = await pool.query(
      `SELECT
         u.email,
         COALESCE(u.full_name, u.email) AS full_name,
         COUNT(DISTINCT e.id)::int AS enrollments_count,
         COUNT(DISTINCT c.id)::int AS courses_count,
         COALESCE(
           ARRAY_AGG(DISTINCT c.title) FILTER (WHERE c.title IS NOT NULL),
           ARRAY[]::text[]
         ) AS courses
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
       JOIN users u ON u.id = e.student_user_id
       WHERE c.teacher_user_id = $1
       GROUP BY u.id, u.email, u.full_name
       ORDER BY enrollments_count DESC, full_name ASC`,
      [normalizedTeacherId]
    );

    return rows.map((row) => ({
      email: row.email,
      full_name: row.full_name,
      enrollments_count: Number(row.enrollments_count || 0),
      courses_count: Number(row.courses_count || 0),
      courses: Array.isArray(row.courses) ? row.courses : [],
    }));
  },

  async updateCourse(id, patch) {
    const existing = await this.getCourse(id);
    if (!existing) return null;
    const title = patch.title ?? existing.title;
    const description = patch.description ?? existing.description;
    const teacher_user_id = patch.teacher_user_id ?? patch.teacherUserId ?? existing.teacher_user_id;
    const password = patch.password !== undefined ? patch.password : existing.password;
    const { rows } = await pool.query(
      'UPDATE courses SET title=$1, description=$2, teacher_user_id=$3, password=$4 WHERE id=$5 RETURNING *',
      [title, description, teacher_user_id, password, id]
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
  // ============ Enrollments ============
  async enrollStudentByUserId(userId, courseId) {
    const user = await this.getUserById(userId);
    if (!user) return null;
    const { rows } = await pool.query(
      'INSERT INTO enrollments(student_user_id, course_id) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING *',
      [userId, courseId]
    );
    return rows[0];
  },

  async unenrollStudentByUserId(userId, courseId) {
    const normalizedUserId = Number(userId);
    const normalizedCourseId = Number(courseId);
    const { rowCount } = await pool.query(
      'DELETE FROM enrollments WHERE student_user_id=$1 AND course_id=$2',
      [normalizedUserId, normalizedCourseId]
    );
    return rowCount > 0;
  },

  async grantCourseAccessByUserId(userId, courseId) {
    const normalizedUserId = Number(userId);
    const normalizedCourseId = Number(courseId);
    const { rows } = await pool.query(
      `INSERT INTO course_unlocks(student_user_id, course_id)
       VALUES($1, $2)
       ON CONFLICT (student_user_id, course_id) DO NOTHING
       RETURNING *`,
      [normalizedUserId, normalizedCourseId]
    );
    return rows[0] || null;
  },

  async hasCourseAccessByUserId(userId, courseId) {
    const normalizedUserId = Number(userId);
    const normalizedCourseId = Number(courseId);
    const { rows } = await pool.query(
      `SELECT EXISTS(
         SELECT 1
         FROM enrollments e
         WHERE e.student_user_id = $1 AND e.course_id = $2
       ) OR EXISTS(
         SELECT 1
         FROM course_unlocks cu
         WHERE cu.student_user_id = $1 AND cu.course_id = $2
       ) AS has_access`,
      [normalizedUserId, normalizedCourseId]
    );
    return Boolean(rows[0]?.has_access);
  },

  async getEnrollmentsByUserId(userId) {
    const { rows } = await pool.query(
      `SELECT
         c.*,
         COALESCE(NULLIF(u.full_name, ''), u.email, 'Teacher') AS teacher,
         COALESCE(lesson_counts.total_lessons, 0)::int AS lessons_count,
         COALESCE(completion_counts.completed_lessons, 0)::int AS completed_lessons,
         CASE
           WHEN COALESCE(lesson_counts.total_lessons, 0) = 0 THEN 0
           ELSE ROUND(
             COALESCE(completion_counts.completed_lessons, 0)::numeric
             / lesson_counts.total_lessons::numeric,
             4
           )
         END AS progress
       FROM courses c
       JOIN enrollments e ON c.id = e.course_id
       LEFT JOIN users u ON u.id = c.teacher_user_id
       LEFT JOIN (
         SELECT course_id, COUNT(*)::int AS total_lessons
         FROM lessons
         GROUP BY course_id
       ) lesson_counts ON lesson_counts.course_id = c.id
       LEFT JOIN (
         SELECT l.course_id, COUNT(*)::int AS completed_lessons
         FROM lesson_completions lc
         JOIN lessons l ON l.id = lc.lesson_id
         WHERE lc.student_user_id = $1
         GROUP BY l.course_id
       ) completion_counts ON completion_counts.course_id = c.id
       WHERE e.student_user_id=$1
       GROUP BY c.id, u.full_name, u.email, lesson_counts.total_lessons, completion_counts.completed_lessons, e.enrolled_at
       ORDER BY e.enrolled_at DESC`,
      [userId]
    );
    return rows;
  },

  async isEnrolledByUserId(userId, courseId) {
    const { rows } = await pool.query(
      'SELECT 1 FROM enrollments WHERE student_user_id=$1 AND course_id=$2 LIMIT 1',
      [userId, courseId]
    );
    return rows.length > 0;
  },

  async markLessonCompletedByUserId(userId, lessonId) {
    const normalizedUserId = Number(userId);
    const normalizedLessonId = Number(lessonId);

    const { rows: lessonRows } = await pool.query(
      'SELECT id, course_id FROM lessons WHERE id=$1 LIMIT 1',
      [normalizedLessonId]
    );
    const lesson = lessonRows[0];
    if (!lesson) return null;

    const { rows: enrollmentRows } = await pool.query(
      'SELECT 1 FROM enrollments WHERE student_user_id=$1 AND course_id=$2 LIMIT 1',
      [normalizedUserId, lesson.course_id]
    );
    if (!enrollmentRows.length) {
      return { error: 'User is not enrolled in this course' };
    }

    const { rows } = await pool.query(
      `INSERT INTO lesson_completions(student_user_id, lesson_id)
       VALUES($1, $2)
       ON CONFLICT (student_user_id, lesson_id) DO NOTHING
       RETURNING *`,
      [normalizedUserId, normalizedLessonId]
    );

    if (rows[0]) return rows[0];

    const { rows: existingRows } = await pool.query(
      'SELECT * FROM lesson_completions WHERE student_user_id=$1 AND lesson_id=$2 LIMIT 1',
      [normalizedUserId, normalizedLessonId]
    );
    return existingRows[0] || null;
  },

  async getCourseStatistics(courseId) {
    const normalizedCourseId = Number(courseId);
    const { rows: lessonRows } = await pool.query(
      'SELECT COUNT(*)::int AS cnt FROM lessons WHERE course_id=$1',
      [normalizedCourseId]
    );
    const totalLessons = lessonRows[0]?.cnt || 0;

    const { rows: enrolledStudents } = await pool.query(
      `SELECT u.id, u.email
       FROM enrollments e
       JOIN users u ON u.id = e.student_user_id
       WHERE e.course_id=$1
       ORDER BY u.email ASC`,
      [normalizedCourseId]
    );

    const students = [];
    for (const student of enrolledStudents) {
      const { rows: attemptRows } = await pool.query(
        `SELECT
           qa.quiz_id,
           q.title,
           qa.score,
           qa.finished_at,
           COALESCE(qc.total_questions, 0)::int AS total_questions
         FROM quiz_attempts qa
         JOIN quizzes q ON q.id = qa.quiz_id
         LEFT JOIN (
           SELECT quiz_id, COUNT(*)::int AS total_questions
           FROM questions
           GROUP BY quiz_id
         ) qc ON qc.quiz_id = qa.quiz_id
         WHERE qa.student_user_id = $1
           AND q.course_id = $2
           AND qa.finished_at IS NOT NULL
         ORDER BY qa.finished_at DESC`,
        [student.id, normalizedCourseId]
      );

      const quizAttempts = attemptRows.map((row) => {
        const totalQuestions = Number(row.total_questions || 0);
        const score = Number(row.score || 0);
        const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
        return {
          quizId: Number(row.quiz_id),
          title: row.title,
          score,
          totalQuestions,
          percentage,
          finishedAt: row.finished_at,
        };
      });

      const averageScore = quizAttempts.length
        ? Math.round(quizAttempts.reduce((sum, attempt) => sum + attempt.percentage, 0) / quizAttempts.length)
        : null;

      const { rows: completionRows } = await pool.query(
        `SELECT COUNT(*)::int AS cnt
         FROM lesson_completions lc
         JOIN lessons l ON l.id = lc.lesson_id
         WHERE lc.student_user_id = $1
           AND l.course_id = $2`,
        [student.id, normalizedCourseId]
      );

      const completedLessons = completionRows[0]?.cnt || 0;
      const progress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

      students.push({
        email: student.email,
        studentName: student.email,
        completedLessons,
        totalLessons,
        progress,
        averageScore,
        quizAttempts,
      });
    }

    return {
      courseId: normalizedCourseId,
      totalLessons,
      students,
    };
  },

  // ============ Quizzes ============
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

  // ============ Questions ============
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

  async getQuestion(id) {
    const { rows } = await pool.query('SELECT * FROM questions WHERE id=$1 LIMIT 1', [id]);
    return rows[0] || null;
  },

  // ============ Answers ============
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

  async getAnswer(id) {
    const { rows } = await pool.query('SELECT * FROM answers WHERE id=$1 LIMIT 1', [id]);
    return rows[0] || null;
  },

  // ============ Tiles ============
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

  async getTile(id) {
    const { rows } = await pool.query('SELECT * FROM quiz_tiles WHERE id=$1 LIMIT 1', [id]);
    return rows[0] || null;
  },

  // ============ Users ============
  async createUser(password, email, fullName, role = 'student') {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    
    // Check if this (email, role) pair already exists
    const existing = await this.getUserByEmailAndRole(email, role);
    if (existing) return null; // Error: duplicate

    const { rows } = await pool.query(
      'INSERT INTO users(password, email, full_name, role) VALUES($1,$2,$3,$4) RETURNING *',
      [password, normalizedEmail, fullName, role]
    );
    return rows[0];
  },

  async getUserById(id) {
    const { rows } = await pool.query('SELECT * FROM users WHERE id=$1 LIMIT 1', [id]);
    return rows[0];
  },

  async getUserByEmail(email) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const { rows } = await pool.query('SELECT * FROM users WHERE LOWER(email)=LOWER($1) LIMIT 1', [normalizedEmail]);
    return rows[0];
  },

  async getUsersByEmail(email) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const { rows } = await pool.query('SELECT * FROM users WHERE LOWER(email)=LOWER($1) ORDER BY id ASC', [normalizedEmail]);
    return rows;
  },

  async getUserByEmailAndRole(email, role) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedRole = String(role || '').trim().toLowerCase();
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE LOWER(email)=LOWER($1) AND LOWER(role)=LOWER($2) LIMIT 1',
      [normalizedEmail, normalizedRole]
    );
    return rows[0];
  },

  async getAllUsers() {
    const { rows } = await pool.query('SELECT id, email, full_name, role, created_at FROM users');
    return rows;
  },

  async updateUserPasswordById(userId, newPassword) {
    const { rows } = await pool.query(
      'UPDATE users SET password=$1 WHERE id=$2 RETURNING *',
      [newPassword, userId]
    );
    return rows[0];
  },

  async updateUserFullNameById(userId, fullName) {
    const normalizedFullName = String(fullName || '').trim().replace(/\s+/g, ' ');
    const { rows } = await pool.query(
      'UPDATE users SET full_name=$1 WHERE id=$2 RETURNING *',
      [normalizedFullName, userId]
    );
    return rows[0];
  },

  // ============ Quiz Attempts ============
  async submitAttempt(quizId, studentUserId, answers) {
    const { rows: attemptRows } = await pool.query(
      'INSERT INTO quiz_attempts(quiz_id, student_user_id, started_at, finished_at) VALUES($1,$2,NOW(),NOW()) RETURNING *',
      [quizId, studentUserId]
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
}
