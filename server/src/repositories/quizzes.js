export function createQuizRepository(pool) {
  async function getQuiz(id) {
    const { rows } = await pool.query('SELECT * FROM quizzes WHERE id=$1', [id]);
    const quiz = rows[0];
    if (!quiz) return null;

    const questions = await pool.query('SELECT * FROM questions WHERE quiz_id=$1 ORDER BY id', [id]);
    const questionIds = questions.rows.map((question) => question.id);
    let answersByQuestion = {};

    if (questionIds.length) {
      const ans = await pool.query('SELECT * FROM answers WHERE question_id = ANY($1::int[]) ORDER BY id', [questionIds]);
      answersByQuestion = ans.rows.reduce((acc, answer) => {
        acc[answer.question_id] = acc[answer.question_id] || [];
        acc[answer.question_id].push(answer);
        return acc;
      }, {});
    }

    quiz.questions = questions.rows.map((question) => ({
      ...question,
      answers: answersByQuestion[question.id] || [],
    }));

    const tiles = await pool.query(
      'SELECT * FROM quiz_tiles WHERE quiz_id=$1 ORDER BY position ASC, id ASC',
      [id]
    );
    quiz.tiles = tiles.rows.map((tile) => ({ ...tile }));
    return quiz;
  }

  async function getQuestion(id) {
    const { rows } = await pool.query('SELECT * FROM questions WHERE id=$1 LIMIT 1', [id]);
    return rows[0] || null;
  }

  async function getAnswer(id) {
    const { rows } = await pool.query('SELECT * FROM answers WHERE id=$1 LIMIT 1', [id]);
    return rows[0] || null;
  }

  async function getTile(id) {
    const { rows } = await pool.query('SELECT * FROM quiz_tiles WHERE id=$1 LIMIT 1', [id]);
    return rows[0] || null;
  }

  return {
    getQuiz,
    async listQuizzes(courseId) {
      const { rows } = await pool.query(
        'SELECT * FROM quizzes WHERE course_id=$1 ORDER BY id DESC',
        [courseId]
      );
      return rows;
    },
    async createQuiz(courseId, quiz) {
      const { rows } = await pool.query(
        'INSERT INTO quizzes(course_id, title) VALUES($1,$2) RETURNING *',
        [courseId, quiz.title]
      );
      return rows[0];
    },
    async updateQuiz(id, patch) {
      const current = await getQuiz(id);
      if (!current) return null;
      const title = patch.title ?? current.title;
      const { rows } = await pool.query('UPDATE quizzes SET title=$1 WHERE id=$2 RETURNING *', [title, id]);
      return rows[0];
    },
    async deleteQuiz(id) {
      await pool.query('DELETE FROM quizzes WHERE id=$1', [id]);
    },
    getQuestion,
    async addQuestion(quizId, payload) {
      const { rows } = await pool.query(
        'INSERT INTO questions(quiz_id, text) VALUES($1,$2) RETURNING *',
        [quizId, payload.text]
      );
      return rows[0];
    },
    async updateQuestion(id, patch) {
      const existing = await getQuestion(id);
      if (!existing) return null;
      const text = patch.text ?? existing.text;
      const { rows } = await pool.query('UPDATE questions SET text=$1 WHERE id=$2 RETURNING *', [text, id]);
      return rows[0];
    },
    async deleteQuestion(id) {
      await pool.query('DELETE FROM questions WHERE id=$1', [id]);
    },
    getAnswer,
    async addAnswer(questionId, payload) {
      const { rows } = await pool.query(
        'INSERT INTO answers(question_id, text, is_correct) VALUES($1,$2,$3) RETURNING *',
        [questionId, payload.text, !!payload.is_correct]
      );
      return rows[0];
    },
    async updateAnswer(id, patch) {
      const existing = await getAnswer(id);
      if (!existing) return null;
      const text = patch.text ?? existing.text;
      const is_correct = patch.is_correct ?? existing.is_correct;
      const { rows } = await pool.query(
        'UPDATE answers SET text=$1, is_correct=$2 WHERE id=$3 RETURNING *',
        [text, is_correct, id]
      );
      return rows[0];
    },
    async deleteAnswer(id) {
      await pool.query('DELETE FROM answers WHERE id=$1', [id]);
    },
    getTile,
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
      const existing = await getTile(id);
      if (!existing) return null;
      const position = patch.position ?? existing.position;
      const type = patch.type ?? existing.type;
      const text_content = patch.text_content ?? existing.text_content;
      const video_url = patch.video_url ?? existing.video_url;
      const question_id = patch.question_id ?? existing.question_id;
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
    async getAttemptStatus(quizId, studentUserId) {
      const { rows: totalRows } = await pool.query(
        'SELECT COUNT(*)::int AS cnt FROM questions WHERE quiz_id=$1',
        [quizId]
      );
      const total = totalRows[0]?.cnt || 0;

      const { rows } = await pool.query(
        `SELECT id, score
           FROM quiz_attempts
          WHERE quiz_id=$1 AND student_user_id=$2
          ORDER BY finished_at DESC NULLS LAST, id DESC
          LIMIT 1`,
        [quizId, studentUserId]
      );

      if (!rows.length) {
        return { completed: false };
      }

      const score = Number(rows[0].score || 0);
      const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
      return {
        completed: true,
        attemptId: rows[0].id,
        score,
        total,
        percentage,
        passed: percentage >= 70,
      };
    },
    async submitAttempt(quizId, studentUserId, answers) {
      const existing = await this.getAttemptStatus(quizId, studentUserId);
      if (existing.completed) {
        return {
          attemptId: existing.attemptId,
          score: existing.score || 0,
          total: existing.total || 0,
          alreadyCompleted: true,
        };
      }

      const { rows: attemptRows } = await pool.query(
        'INSERT INTO quiz_attempts(quiz_id, student_user_id, started_at, finished_at) VALUES($1,$2,NOW(),NOW()) RETURNING *',
        [quizId, studentUserId]
      );
      const attempt = attemptRows[0];

      const { rows: qaRows } = await pool.query(
        `SELECT q.id AS question_id, a.id AS answer_id, a.is_correct
           FROM questions q
      LEFT JOIN answers a ON a.question_id = q.id
          WHERE q.quiz_id = $1`,
        [quizId]
      );

      const correctByQuestion = new Map();
      for (const row of qaRows) {
        if (!correctByQuestion.has(row.question_id)) {
          correctByQuestion.set(row.question_id, new Set());
        }
        if (row.answer_id && row.is_correct) {
          correctByQuestion.get(row.question_id).add(row.answer_id);
        }
      }

      const selectedByQuestion = new Map();

      for (const answer of answers || []) {
        const { questionId, answerId } = answer;
        await pool.query(
          'INSERT INTO quiz_attempt_answers(attempt_id, question_id, answer_id) VALUES($1,$2,$3)',
          [attempt.id, questionId, answerId || null]
        );

        if (!selectedByQuestion.has(questionId)) {
          selectedByQuestion.set(questionId, new Set());
        }
        if (answerId) {
          selectedByQuestion.get(questionId).add(answerId);
        }
      }

      let correct = 0;
      for (const [questionId, correctSet] of correctByQuestion.entries()) {
        const selectedSet = selectedByQuestion.get(questionId) || new Set();
        if (
          selectedSet.size === correctSet.size &&
          Array.from(correctSet).every((id) => selectedSet.has(id))
        ) {
          correct += 1;
        }
      }

      const { rows: totalQ } = await pool.query('SELECT COUNT(*)::int AS cnt FROM questions WHERE quiz_id=$1', [quizId]);
      const total = totalQ[0]?.cnt || 0;
      await pool.query('UPDATE quiz_attempts SET score=$1 WHERE id=$2', [correct, attempt.id]);
      return { attemptId: attempt.id, score: correct, total };
    },
  };
}