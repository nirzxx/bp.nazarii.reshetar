export async function initDb(pool) {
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

  await pool.query(`
    CREATE TABLE IF NOT EXISTS refresh_sessions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_jti TEXT NOT NULL UNIQUE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      revoked_at TIMESTAMPTZ,
      replaced_by_jti TEXT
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
  await pool.query('CREATE INDEX IF NOT EXISTS idx_refresh_sessions_user_id ON refresh_sessions(user_id)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_refresh_sessions_expires_at ON refresh_sessions(expires_at)');

}