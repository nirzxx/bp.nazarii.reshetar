export function createCourseRepository(pool, users) {
  async function getCourse(id, userId = null) {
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
  }

  async function getTeacherStatsByUserId(teacherUserId) {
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
  }

  async function getTeacherStudentsByUserId(teacherUserId) {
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
  }

  return {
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
    getCourse,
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
    getTeacherStatsByUserId,
    getTeacherStudentsByUserId,
    async updateCourse(id, patch) {
      const existing = await getCourse(id);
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
    async enrollStudentByUserId(userId, courseId) {
      const user = await users.getUserById(userId);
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
    async revokeCourseAccessByUserId(userId, courseId) {
      const normalizedUserId = Number(userId);
      const normalizedCourseId = Number(courseId);
      await pool.query(
        'DELETE FROM course_unlocks WHERE student_user_id=$1 AND course_id=$2',
        [normalizedUserId, normalizedCourseId]
      );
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
  };
}