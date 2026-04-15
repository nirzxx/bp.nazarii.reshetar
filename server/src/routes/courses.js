import express from 'express';
import { parseAuthHeader, requireAuth, isNumericId } from '../auth.js';
import { requireCourseOwnership } from './courseOwnership.js';
import { requireHeaderAuth, requireSelfUserParam, requireTeacherAuth } from './routeGuards.js';

async function requireOwnedLesson(db, res, auth, lessonId) {
  const lesson = await db.getLesson(lessonId);
  if (!lesson) {
    res.status(404).json({ error: 'Not found' });
    return null;
  }
  const ownedCourse = await requireCourseOwnership(db, res, auth, lesson.course_id);
  if (!ownedCourse) return null;
  return lesson;
}

export function createCoursesRouter(db) {
  const router = express.Router();

  router.get('/courses', async (_req, res) => {
    res.json(await db.listCourses());
  });

  router.get('/courses/mine', async (req, res) => {
    const auth = parseAuthHeader(req);
    if (!auth?.userId) {
      return res.json([]);
    }
    const courses = await db.listCoursesByTeacherUserId(Number(auth.userId));
    res.json(courses);
  });

  router.get('/courses/mine/stats', async (req, res) => {
    const auth = parseAuthHeader(req);
    if (!auth?.userId) {
      return res.json({
        coursesCount: 0,
        studentsCount: 0,
        enrollmentsCount: 0,
      });
    }

    const stats = await db.getTeacherStatsByUserId(Number(auth.userId));
    res.json(stats);
  });

  router.get('/courses/mine/students', async (req, res) => {
    const auth = parseAuthHeader(req);
    if (!auth?.userId) {
      return res.json([]);
    }

    const students = await db.getTeacherStudentsByUserId(Number(auth.userId));
    res.json(students);
  });

  router.post('/courses', async (req, res) => {
    console.log('📝 POST /courses - Headers:', req.headers);
    console.log('📝 POST /courses - Auth header:', req.headers.authorization);
    const auth = requireTeacherAuth(req, res);
    if (!auth) {
      console.log('❌ POST /courses - No auth returned');
      return;
    }
    console.log('✅ POST /courses - Auth valid:', auth);
    const payload = {
      ...req.body,
      teacher_user_id: Number(auth.userId),
    };
    const course = await db.addCourse(payload);
    res.status(201).json(course);
  });

  router.patch('/courses/:id', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    if (!isNumericId(req.params.id)) {
      return res.status(404).json({ error: 'Not found' });
    }

    const ownedCourse = await requireCourseOwnership(db, res, auth, req.params.id);
    if (!ownedCourse) return;

    const sanitizedPatch = {
      ...req.body,
      teacher_user_id: ownedCourse.teacher_user_id,
    };
    const updated = await db.updateCourse(req.params.id, sanitizedPatch);
    if (!updated) return res.status(404).json({ error: 'Not found' });
    res.json(updated);
  });

  router.delete('/courses/:id', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    if (!isNumericId(req.params.id)) {
      return res.status(404).json({ error: 'Not found' });
    }
    const ownedCourse = await requireCourseOwnership(db, res, auth, req.params.id);
    if (!ownedCourse) return;
    await db.removeCourse(req.params.id);
    res.status(204).end();
  });

  router.get('/courses/:id/lessons', async (req, res) => {
    const course = await db.getCourse(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    res.json(course.lessons || []);
  });

  router.post('/courses/:id/lessons', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    const ownedCourse = await requireCourseOwnership(db, res, auth, req.params.id);
    if (!ownedCourse) return;
    const lesson = await db.addLesson(req.params.id, req.body);
    res.status(201).json(lesson);
  });

  router.get('/lessons/:id', async (req, res) => {
    const lesson = await db.getLesson(req.params.id);
    if (!lesson) return res.status(404).json({ error: 'Lesson not found' });
    res.json(lesson);
  });

  router.patch('/lessons/:id', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    const lesson = await requireOwnedLesson(db, res, auth, req.params.id);
    if (!lesson) return;
    const updated = await db.updateLesson(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Not found' });
    res.json(updated);
  });

  router.delete('/lessons/:id', async (req, res) => {
    const auth = requireTeacherAuth(req, res);
    if (!auth) return;
    const lesson = await requireOwnedLesson(db, res, auth, req.params.id);
    if (!lesson) return;
    await db.deleteLesson(req.params.id);
    res.status(204).end();
  });

  router.post('/lessons/:id/completions', async (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const effectiveUserId = Number(auth.userId);

    const completion = await db.markLessonCompletedByUserId(effectiveUserId, req.params.id);
    if (!completion) {
      return res.status(404).json({ error: 'Lesson not found' });
    }
    if (completion.error) {
      return res.status(403).json({ error: completion.error });
    }

    return res.status(201).json(completion);
  });

  router.post('/enrollments', async (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const effectiveUserId = Number(auth.userId);

    const { courseId, password } = req.body;
    if (!courseId) {
      return res.status(400).json({ error: 'courseId required' });
    }

    const course = await db.getCourse(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const hasAccess = await db.hasCourseAccessByUserId(effectiveUserId, courseId);

    if (course.password && !hasAccess) {
      if (course.password !== password) {
        return res.status(401).json({ error: 'Invalid course password' });
      }
      await db.grantCourseAccessByUserId(effectiveUserId, courseId);
    }

    const enrollment = await db.enrollStudentByUserId(effectiveUserId, courseId);
    await db.grantCourseAccessByUserId(effectiveUserId, courseId);
    res.status(201).json(enrollment || { message: 'Already enrolled' });
  });

  router.delete('/enrollments/:courseId', async (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const courseId = req.params.courseId;
    if (!isNumericId(courseId)) {
      return res.status(404).json({ error: 'Not found' });
    }

    const normalizedUserId = Number(auth.userId);

    // Keep leave-course idempotent: even if enrollment row is already gone,
    // still remove any stored password unlock for this user and course.
    await db.unenrollStudentByUserId(normalizedUserId, courseId);
    await db.revokeCourseAccessByUserId(normalizedUserId, courseId);

    res.status(204).end();
  });

  router.get('/enrollments/user/:userId', async (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const userId = requireSelfUserParam(req, res, auth);
    if (!userId) return;
    const courses = await db.getEnrollmentsByUserId(userId);
    res.json(courses);
  });

  router.get('/enrollments/user/:userId/:courseId', async (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const userId = requireSelfUserParam(req, res, auth);
    if (!userId) return;
    const enrolled = await db.isEnrolledByUserId(userId, req.params.courseId);
    res.json({ enrolled });
  });

  router.get('/enrollments', async (req, res) => {
    const auth = requireHeaderAuth(req, res);
    if (!auth) return;
    const courses = await db.getEnrollmentsByUserId(Number(auth.userId));
    res.json(courses);
  });

  router.get('/enrollments/:courseId', async (req, res) => {
    const auth = requireHeaderAuth(req, res);
    if (!auth) return;
    const enrolled = await db.isEnrolledByUserId(Number(auth.userId), req.params.courseId);
    res.json({ enrolled });
  });

  router.post('/verify-password', async (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const effectiveUserId = Number(auth.userId);
    const { courseId, password } = req.body;

    if (!courseId || !password) {
      return res.status(400).json({ error: 'Missing courseId or password' });
    }

    const course = await db.getCourse(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    if (!course.password) {
      return res.status(400).json({ error: 'This course is not password protected' });
    }

    if (course.password !== password) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    await db.grantCourseAccessByUserId(effectiveUserId, courseId);
    res.json({ valid: true, accessGranted: true });
  });

  router.get('/courses/:id/statistics', async (req, res) => {
    if (!isNumericId(req.params.id)) {
      return res.status(404).json({ error: 'Not found' });
    }

    const auth = requireHeaderAuth(req, res);
    if (!auth) return;

    const course = await db.getCourse(req.params.id);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    if (course.teacher_user_id && Number(course.teacher_user_id) !== Number(auth.userId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const statistics = await db.getCourseStatistics(req.params.id);
    res.json(statistics);
  });

  router.get('/courses/:id', async (req, res) => {
    if (!isNumericId(req.params.id)) {
      return res.status(404).json({ error: 'Not found' });
    }

    const auth = parseAuthHeader(req);
    const queryUserId = Number(req.query?.userId);
    const effectiveUserId = auth?.userId ? Number(auth.userId) : (queryUserId || null);

    const course = await db.getCourse(req.params.id, effectiveUserId);
    if (!course) return res.status(404).json({ error: 'Not found' });
    res.json(course);
  });

  return router;
}