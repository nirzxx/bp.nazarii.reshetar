import express from 'express';
import { requireAuth } from '../auth.js';
import { requireCourseOwnership } from './courseOwnership.js';
import { requireTeacherAuth } from './routeGuards.js';

async function requireOwnedQuiz(db, res, auth, quizId) {
  const quiz = await db.getQuiz(quizId);
  if (!quiz) {
    res.status(404).json({ error: 'Not found' });
    return null;
  }
  const ownedCourse = await requireCourseOwnership(db, res, auth, quiz.course_id);
  if (!ownedCourse) return null;
  return quiz;
}

async function requireOwnedQuestion(db, res, auth, questionId) {
  const question = await db.getQuestion(questionId);
  if (!question) {
    res.status(404).json({ error: 'Not found' });
    return null;
  }
  const quiz = await requireOwnedQuiz(db, res, auth, question.quiz_id);
  if (!quiz) return null;
  return question;
}

async function requireOwnedAnswer(db, res, auth, answerId) {
  const answer = await db.getAnswer(answerId);
  if (!answer) {
    res.status(404).json({ error: 'Not found' });
    return null;
  }
  const question = await requireOwnedQuestion(db, res, auth, answer.question_id);
  if (!question) return null;
  return answer;
}

async function requireOwnedTile(db, res, auth, tileId) {
  const tile = await db.getTile(tileId);
  if (!tile) {
    res.status(404).json({ error: 'Not found' });
    return null;
  }
  const quiz = await requireOwnedQuiz(db, res, auth, tile.quiz_id);
  if (!quiz) return null;
  return tile;
}

export function createQuizzesRouter(db) {
  const router = express.Router();

  router.get('/courses/:courseId/quizzes', async (req, res) => {
    const quizzes = await db.listQuizzes(req.params.courseId);
    res.json(quizzes);
  });

  router.get('/quizzes', async (req, res) => {
    if (req.query.lessonId) {
      const lesson = await db.getLesson(req.query.lessonId);
      if (!lesson) return res.status(404).json({ error: 'Lesson not found' });
      const quizzes = await db.listQuizzes(lesson.course_id);
      res.json(quizzes);
    } else {
      return res.status(400).json({ error: 'lessonId required' });
    }
  });

  router.post('/courses/:courseId/quizzes', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    const ownedCourse = await requireCourseOwnership(db, res, auth, req.params.courseId);
    if (!ownedCourse) return;
    const quiz = await db.createQuiz(req.params.courseId, req.body);
    res.status(201).json(quiz);
  });

  router.post('/quizzes/:id/attempts', async (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const { answers } = req.body;
    const result = await db.submitAttempt(req.params.id, Number(auth.userId), answers || []);
    if (result?.alreadyCompleted) {
      return res.status(409).json({ error: 'already completed' });
    }
    res.status(201).json(result);
  });

  router.get('/quizzes/:id/attempts/user/:userId', async (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const requestedUserId = Number(req.params.userId);
    if (!Number.isFinite(requestedUserId) || requestedUserId !== Number(auth.userId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const status = await db.getAttemptStatus(req.params.id, requestedUserId);
    res.json(status);
  });

  router.post('/quizzes/:id/questions', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    const quiz = await requireOwnedQuiz(db, res, auth, req.params.id);
    if (!quiz) return;
    const q = await db.addQuestion(req.params.id, req.body);
    res.status(201).json(q);
  });

  router.post('/quizzes/:id/tiles', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    const quiz = await requireOwnedQuiz(db, res, auth, req.params.id);
    if (!quiz) return;
    const tile = await db.addTile(req.params.id, req.body);
    res.status(201).json(tile);
  });

  router.get('/quizzes/:id/tiles', async (req, res) => {
    const tiles = await db.listTiles(req.params.id);
    res.json(tiles);
  });

  router.patch('/quizzes/:id', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    const quiz = await requireOwnedQuiz(db, res, auth, req.params.id);
    if (!quiz) return;
    const updated = await db.updateQuiz(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Not found' });
    res.json(updated);
  });

  router.delete('/quizzes/:id', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    const quiz = await requireOwnedQuiz(db, res, auth, req.params.id);
    if (!quiz) return;
    await db.deleteQuiz(req.params.id);
    res.status(204).end();
  });

  router.get('/quizzes/:id', async (req, res) => {
    const quiz = await db.getQuiz(req.params.id);
    if (!quiz) return res.status(404).json({ error: 'Not found' });
    res.json(quiz);
  });

  router.post('/quizzes', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    console.log('📤 POST /quizzes received:', req.body);
    let courseId = req.body.courseId;

    if (!courseId && req.body.lessonId) {
      console.log('🔍 Looking up lesson by id:', req.body.lessonId);
      const lesson = await db.getLesson(req.body.lessonId);
      console.log('📖 Found lesson:', lesson);
      if (!lesson) return res.status(404).json({ error: 'Lesson not found' });
      courseId = lesson.course_id;
    }

    if (!courseId) return res.status(400).json({ error: 'courseId or lessonId required' });

    const ownedCourse = await requireCourseOwnership(db, res, auth, courseId);
    if (!ownedCourse) return;

    console.log('💾 Saving quiz with courseId:', courseId);
    const quiz = await db.createQuiz(courseId, req.body);
    console.log('✅ Quiz created:', quiz);
    res.status(201).json(quiz);
  });

  router.post('/questions/:id/answers', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    const question = await requireOwnedQuestion(db, res, auth, req.params.id);
    if (!question) return;
    const a = await db.addAnswer(req.params.id, req.body);
    res.status(201).json(a);
  });

  router.patch('/questions/:id', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    const question = await requireOwnedQuestion(db, res, auth, req.params.id);
    if (!question) return;
    const q = await db.updateQuestion(req.params.id, req.body);
    if (!q) return res.status(404).json({ error: 'Not found' });
    res.json(q);
  });

  router.delete('/questions/:id', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    const question = await requireOwnedQuestion(db, res, auth, req.params.id);
    if (!question) return;
    await db.deleteQuestion(req.params.id);
    res.status(204).end();
  });

  router.patch('/answers/:id', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    const answer = await requireOwnedAnswer(db, res, auth, req.params.id);
    if (!answer) return;
    const a = await db.updateAnswer(req.params.id, req.body);
    if (!a) return res.status(404).json({ error: 'Not found' });
    res.json(a);
  });

  router.delete('/answers/:id', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    const answer = await requireOwnedAnswer(db, res, auth, req.params.id);
    if (!answer) return;
    await db.deleteAnswer(req.params.id);
    res.status(204).end();
  });

  router.patch('/tiles/:id', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    const existingTile = await requireOwnedTile(db, res, auth, req.params.id);
    if (!existingTile) return;
    const updatedTile = await db.updateTile(req.params.id, req.body);
    if (!updatedTile) return res.status(404).json({ error: 'Not found' });
    res.json(updatedTile);
  });

  router.delete('/tiles/:id', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    const tile = await requireOwnedTile(db, res, auth, req.params.id);
    if (!tile) return;
    await db.deleteTile(req.params.id);
    res.status(204).end();
  });

  return router;
}