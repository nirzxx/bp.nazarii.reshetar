import express from 'express';
import path from 'path';
import multer from 'multer';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import { db, initDb } from './db.js';

// DEMO users by email only
const mockUsers = {
  'student1@techlearn.edu': { password: 'student123', role: 'student', fullName: 'Student One' },
  'student2@techlearn.edu': { password: 'student123', role: 'student', fullName: 'Student Two' },
  'teacher1@techlearn.edu': { password: 'teacher123', role: 'teacher', fullName: 'Teacher One' },
  'teacher2@techlearn.edu': { password: 'teacher123', role: 'teacher', fullName: 'Teacher Two' },
};

const ACCESS_TOKEN_SECRET = process.env.JWT_ACCESS_SECRET || 'tech-elearn-access-secret';
const REFRESH_TOKEN_SECRET = process.env.JWT_REFRESH_SECRET || 'tech-elearn-refresh-secret';
const ACCESS_TOKEN_TTL = process.env.JWT_ACCESS_TTL || '15m';
const REFRESH_TOKEN_TTL = process.env.JWT_REFRESH_TTL || '7d';
const issuedRefreshTokens = new Set();

function buildAuthPayload({ role, email, userId }) {
  return {
    role,
    email: String(email || '').trim().toLowerCase(),
    userId: userId ?? null,
  };
}

function signAccessToken(payload) {
  return jwt.sign(payload, ACCESS_TOKEN_SECRET, { expiresIn: ACCESS_TOKEN_TTL });
}

function signRefreshToken(payload) {
  return jwt.sign(payload, REFRESH_TOKEN_SECRET, { expiresIn: REFRESH_TOKEN_TTL });
}

function parseAuthHeader(req) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  try {
    return jwt.verify(match[1], ACCESS_TOKEN_SECRET);
  } catch (_err) {
    return null;
  }
}

function isNumericId(value) {
  return /^\d+$/.test(String(value || ''));
}

function requireAuth(req, res) {
  const auth = parseAuthHeader(req);
  if (!auth?.userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return null;
  }
  return auth;
}

function requireTeacher(auth, res) {
  if (String(auth?.role || '').toLowerCase() !== 'teacher') {
    res.status(403).json({ error: 'Forbidden' });
    return false;
  }
  return true;
}

async function requireCourseOwnership(req, res, auth, courseId) {
  const course = await db.getCourse(courseId);
  if (!course) {
    res.status(404).json({ error: 'Course not found' });
    return null;
  }
  if (Number(course.teacher_user_id) !== Number(auth.userId)) {
    res.status(403).json({ error: 'Forbidden' });
    return null;
  }
  return course;
}

async function authenticate(email, password, roleHint = null) {
  // First check database (same email can exist for multiple roles)
  const users = await db.getUsersByEmail(email);
  if (users.length > 0) {
    const normalizedRoleHint = roleHint === 'student' || roleHint === 'teacher' ? roleHint : null;
    const passwordMatches = users.filter((u) => u.password === password);
    if (!passwordMatches.length) return { ok: false, error: 'Invalid password' };

    const matched = normalizedRoleHint
      ? passwordMatches.find((u) => u.role === normalizedRoleHint)
      : passwordMatches[0];

    if (!matched) return { ok: false, error: 'Invalid password' };
    return {
      ok: true,
      userId: matched.id,
      role: matched.role,
      email: matched.email,
      fullName: matched.full_name,
    };
  }
  // Fallback to mock users for demo accounts
  const mockUser = mockUsers[email];
  if (!mockUser) return { ok: false, error: 'User not found' };
  if (mockUser.password !== password) return { ok: false, error: 'Invalid password' };
  return { ok: true, userId: null, role: mockUser.role, email, fullName: mockUser.fullName };
}

const app = express();
app.use(cors());
app.use(express.json({ charset: 'utf-8' }));
app.use(express.text({ charset: 'utf-8' }));
app.use(express.urlencoded({ extended: true, charset: 'utf-8' }));
app.set('charset', 'utf-8');
// Set response header for UTF-8
app.use((req, res, next) => {
  res.set('Content-Type', 'application/json; charset=utf-8');
  next();
});
// Serve uploaded files
const UPLOAD_DIR = '/app/uploads';
app.use('/uploads', express.static(UPLOAD_DIR));

// Multer storage
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const safeName = Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9_.-]/g, '_');
    cb(null, safeName);
  }
});
const upload = multer({ storage });

app.post('/auth/login', async (req, res) => {
  const { email, password, role } = req.body;
  console.log('🔐 Login attempt:', email);
  const result = await authenticate(email, password, role);
  if (!result.ok) {
    console.log('❌ Login failed:', email, result.error);
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const tokenPayload = buildAuthPayload({
    role: result.role,
    email: result.email || email,
    userId: result.userId,
  });
  const accessToken = signAccessToken(tokenPayload);
  const refreshToken = signRefreshToken(tokenPayload);
  issuedRefreshTokens.add(refreshToken);

  console.log('✅ Login successful:', email);
  res.json({
    role: result.role,
    userId: tokenPayload.userId,
    email: result.email || null,
    fullName: result.fullName || null,
    accessToken,
    refreshToken,
  });
});

app.post('/auth/refresh', async (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token required' });
  }

  if (!issuedRefreshTokens.has(refreshToken)) {
    return res.status(401).json({ error: 'Invalid refresh token' });
  }

  try {
    const decoded = jwt.verify(refreshToken, REFRESH_TOKEN_SECRET);
    const dbUser =  decoded.userId ? await db.getUserById(decoded.userId) : null;
    if (!dbUser && !mockUsers[decoded.email]) {
      throw new Error('User not found');
    }

    const payload = buildAuthPayload({
      role: decoded.role,
      email: decoded.email,
      userId: dbUser?.id ?? null,
    });
    const fullName = dbUser?.full_name || mockUsers[decoded.email]?.fullName || null;

    issuedRefreshTokens.delete(refreshToken);
    const nextAccessToken = signAccessToken(payload);
    const nextRefreshToken = signRefreshToken(payload);
    issuedRefreshTokens.add(nextRefreshToken);

    return res.json({
      role: payload.role,
      userId: payload.userId,
      email: payload.email || null,
      fullName,
      accessToken: nextAccessToken,
      refreshToken: nextRefreshToken,
    });
  } catch (_err) {
    issuedRefreshTokens.delete(refreshToken);
    return res.status(401).json({ error: 'Invalid refresh token' });
  }
});

app.post('/auth/change-password', async (req, res) => {
  const auth = parseAuthHeader(req);
  if (!auth?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current and new passwords required' });
  }

  const user = await db.getUserById(auth.userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  if (user.password !== currentPassword) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }

  await db.updateUserPasswordById(auth.userId, newPassword);
  res.json({ success: true });
});

app.patch('/auth/profile', async (req, res) => {
  const auth = parseAuthHeader(req);
  if (!auth?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { fullName } = req.body;
  if (!fullName) {
    return res.status(400).json({ error: 'Full name is required' });
  }

  const normalizedFullName = String(fullName || '').trim().replace(/\s+/g, ' ');
  const nameParts = normalizedFullName.split(' ').filter(Boolean);
  if (nameParts.length < 2) {
    return res.status(400).json({ error: 'Full name must include first and last name' });
  }

  const latinOnlyRegex = /^[a-zA-Z0-9_.\- ]+$/;
  if (!latinOnlyRegex.test(normalizedFullName)) {
    return res.status(400).json({ error: 'Full name must contain only Latin characters' });
  }

  const user = await db.getUserById(auth.userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const updatedUser = await db.updateUserFullNameById(auth.userId, normalizedFullName);
  return res.json({ success: true, fullName: updatedUser.full_name });
});

app.post('/auth/register', async (req, res) => {
  console.log('REGISTER req.body:', req.body);
  const { password, email, fullName, registrationCode } = req.body;
  console.log('REGISTER fields:', { password, email, fullName, registrationCode });

  // Validation
  if (!fullName || !password || !email) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  // Validate Latin characters (fullName)
  const latinOnlyRegex = /^[a-zA-Z0-9_.\- ]+$/;
  if (!latinOnlyRegex.test(fullName)) {
    return res.status(400).json({ error: 'Full name must contain only Latin characters' });
  }

  const nameParts = String(fullName || '').trim().replace(/\s+/g, ' ').split(' ').filter(Boolean);
  if (nameParts.length < 2) {
    return res.status(400).json({ error: 'Full name must include first and last name' });
  }

  // Validate email format
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }

  // Password length check
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  // Determine role
  const teacherCode = process.env.TEACHER_REGISTRATION_CODE || 'TUKE';
  const studentCode = process.env.STUDENT_REGISTRATION_CODE || 'student+';
  let role = 'student';
  if (registrationCode === teacherCode) {
    role = 'teacher';
  } else if (registrationCode && registrationCode !== studentCode) {
    return res.status(403).json({ error: 'Invalid teacher registration code' });
  }

  // One email can be both teacher and student, but cannot be duplicated in the same role.
  const existingSameRoleUser = await db.getUserByEmailAndRole(email, role);
  if (existingSameRoleUser) {
    return res.status(409).json({ error: `Email already exists for role: ${role}` });
  }

  const normalizedEmail = String(email || '').trim().toLowerCase();
  const existingMockUser = mockUsers[normalizedEmail];
  if (existingMockUser && String(existingMockUser.role || '').toLowerCase() === role) {
    return res.status(409).json({ error: `Email already exists for role: ${role}` });
  }

  // Save user to database
  try {
    const newUser = await db.createUser(password, email, fullName, role);
    console.log('✅ User registered successfully:', email, newUser);
    res.status(201).json({
      message: 'Registration successful',
      email: newUser.email,
      fullName: newUser.full_name,
      role: newUser.role
    });
  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({ error: 'Failed to register user' });
  }
});

// Simple upload page for manual uploads (web)
app.get('/upload', (_req, res) => {
  res.set('Content-Type', 'text/html');
  res.send(`<!doctype html>
  <html><head><meta charset="utf-8"><title>Upload</title></head>
  <body style="font-family: sans-serif; padding: 20px;">
    <h3>Upload attachment</h3>
    <form action="/upload" method="post" enctype="multipart/form-data">
      <input type="file" name="file" />
      <button type="submit">Upload</button>
    </form>
  </body></html>`);
});

// File upload endpoint
app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  const url = `/uploads/${req.file.filename}`;
  res.status(201).json({ url });
});

app.get('/courses', async (_req, res) => {
  res.json(await db.listCourses());
});

// Teacher dashboard endpoints - use teacher_user_id
app.get('/courses/mine', async (req, res) => {
  const auth = parseAuthHeader(req);
  if (!auth?.userId) {
    return res.json([]);
  }
  const courses = await db.listCoursesByTeacherUserId(Number(auth.userId));
  res.json(courses);
});

app.get('/courses/mine/stats', async (req, res) => {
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

app.get('/courses/mine/students', async (req, res) => {
  const auth = parseAuthHeader(req);
  if (!auth?.userId) {
    return res.json([]);
  }

  const students = await db.getTeacherStudentsByUserId(Number(auth.userId));
  res.json(students);
});

app.get('/courses/:id', async (req, res) => {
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

app.get('/courses/:id/statistics', async (req, res) => {
  if (!isNumericId(req.params.id)) {
    return res.status(404).json({ error: 'Not found' });
  }

  const auth = parseAuthHeader(req);
  if (!auth?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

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

app.post('/courses', async (req, res) => {
  const auth = parseAuthHeader(req);
  if (!auth?.userId) {
    return res.status(401).json({ error: 'Only authenticated users can create courses' });
  }
  const payload = {
    ...req.body,
    teacher_user_id: Number(auth.userId),
  };
  const course = await db.addCourse(payload);
  res.status(201).json(course);
});

app.patch('/courses/:id', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  if (!isNumericId(req.params.id)) {
    return res.status(404).json({ error: 'Not found' });
  }

  const ownedCourse = await requireCourseOwnership(req, res, auth, req.params.id);
  if (!ownedCourse) return;

  const sanitizedPatch = {
    ...req.body,
    teacher_user_id: ownedCourse.teacher_user_id,
  };
  const updated = await db.updateCourse(req.params.id, sanitizedPatch);
  if (!updated) return res.status(404).json({ error: 'Not found' });
  res.json(updated);
});

app.delete('/courses/:id', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  if (!isNumericId(req.params.id)) {
    return res.status(404).json({ error: 'Not found' });
  }
  const ownedCourse = await requireCourseOwnership(req, res, auth, req.params.id);
  if (!ownedCourse) return;
  await db.removeCourse(req.params.id);
  res.status(204).end();
});

// Lessons
app.get('/courses/:id/lessons', async (req, res) => {
  const course = await db.getCourse(req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  res.json(course.lessons || []);
});

app.post('/courses/:id/lessons', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  const ownedCourse = await requireCourseOwnership(req, res, auth, req.params.id);
  if (!ownedCourse) return;
  const lesson = await db.addLesson(req.params.id, req.body);
  res.status(201).json(lesson);
});

app.get('/lessons/:id', async (req, res) => {
  const lesson = await db.getLesson(req.params.id);
  if (!lesson) return res.status(404).json({ error: 'Lesson not found' });
  res.json(lesson);
});

app.patch('/lessons/:id', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  const lesson = await db.getLesson(req.params.id);
  if (!lesson) return res.status(404).json({ error: 'Not found' });
  const ownedCourse = await requireCourseOwnership(req, res, auth, lesson.course_id);
  if (!ownedCourse) return;
  const updated = await db.updateLesson(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Not found' });
  res.json(updated);
});

app.delete('/lessons/:id', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  const lesson = await db.getLesson(req.params.id);
  if (!lesson) return res.status(404).json({ error: 'Not found' });
  const ownedCourse = await requireCourseOwnership(req, res, auth, lesson.course_id);
  if (!ownedCourse) return;
  await db.deleteLesson(req.params.id);
  res.status(204).end();
});

app.post('/lessons/:id/completions', async (req, res) => {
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

app.post('/enrollments', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  const effectiveUserId = Number(auth.userId);

  const { courseId, password } = req.body;
  if (!courseId) {
    return res.status(400).json({ error: 'courseId required' });
  }

  // Get course to check if it has a password
  const course = await db.getCourse(courseId);
  if (!course) {
    return res.status(404).json({ error: 'Course not found' });
  }

  const hasAccess = await db.hasCourseAccessByUserId(effectiveUserId, courseId);

  // Check password only when access has not been granted before.
  if (course.password && !hasAccess) {
    if (course.password !== password) {
      return res.status(401).json({ error: 'Invalid course password' });
    }
    await db.grantCourseAccessByUserId(effectiveUserId, courseId);
  }

  // Enroll student
  const enrollment = await db.enrollStudentByUserId(effectiveUserId, courseId);
  await db.grantCourseAccessByUserId(effectiveUserId, courseId);
  res.status(201).json(enrollment || { message: 'Already enrolled' });
});

app.delete('/enrollments/:courseId', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;

  const courseId = req.params.courseId;
  if (!isNumericId(courseId)) {
    return res.status(404).json({ error: 'Not found' });
  }

  const removed = await db.unenrollStudentByUserId(Number(auth.userId), courseId);
  if (!removed) {
    return res.status(404).json({ error: 'Enrollment not found' });
  }

  res.status(204).end();
});

// Backward compatibility for older student clients using userId in path.
app.get('/enrollments/user/:userId', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  const userId = Number(req.params.userId);
  if (!userId) {
    return res.status(400).json({ error: 'Invalid userId' });
  }
  if (Number(auth.userId) !== userId) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const courses = await db.getEnrollmentsByUserId(userId);
  res.json(courses);
});

// Backward compatibility for older student clients using userId in path.
app.get('/enrollments/user/:userId/:courseId', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  const userId = Number(req.params.userId);
  if (!userId) {
    return res.status(400).json({ error: 'Invalid userId' });
  }
  if (Number(auth.userId) !== userId) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const enrolled = await db.isEnrolledByUserId(userId, req.params.courseId);
  res.json({ enrolled });
});

app.get('/enrollments', async (req, res) => {
  const auth = parseAuthHeader(req);
  if (!auth?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const courses = await db.getEnrollmentsByUserId(Number(auth.userId));
  res.json(courses);
});

app.get('/enrollments/:courseId', async (req, res) => {
  const auth = parseAuthHeader(req);
  if (!auth?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const enrolled = await db.isEnrolledByUserId(Number(auth.userId), req.params.courseId);
  res.json({ enrolled });
});

// Verify course password
app.post('/verify-password', async (req, res) => {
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

// Quizzes
app.get('/courses/:courseId/quizzes', async (req, res) => {
  const quizzes = await db.listQuizzes(req.params.courseId);
  res.json(quizzes);
});

// GET /quizzes - filter by lessonId
app.get('/quizzes', async (req, res) => {
  if (req.query.lessonId) {
    // Fetch quizzes for the specific lesson via its courseId
    const lesson = await db.getLesson(req.query.lessonId);
    if (!lesson) return res.status(404).json({ error: 'Lesson not found' });
    const quizzes = await db.listQuizzes(lesson.course_id);
    // Filter only quizzes tied to this lesson (by course_id)
    // Note: proper filtering requires a quiz-lesson link in the DB
    res.json(quizzes);
  } else {
    return res.status(400).json({ error: 'lessonId required' });
  }
});

app.post('/courses/:courseId/quizzes', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  const ownedCourse = await requireCourseOwnership(req, res, auth, req.params.courseId);
  if (!ownedCourse) return;
  const quiz = await db.createQuiz(req.params.courseId, req.body);
  res.status(201).json(quiz);
});

app.get('/quizzes/:id', async (req, res) => {
  const quiz = await db.getQuiz(req.params.id);
  if (!quiz) return res.status(404).json({ error: 'Not found' });
  res.json(quiz);
});

app.patch('/quizzes/:id', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  const quiz = await db.getQuiz(req.params.id);
  if (!quiz) return res.status(404).json({ error: 'Not found' });
  const ownedCourse = await requireCourseOwnership(req, res, auth, quiz.course_id);
  if (!ownedCourse) return;
  const updated = await db.updateQuiz(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Not found' });
  res.json(updated);
});

app.delete('/quizzes/:id', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  const quiz = await db.getQuiz(req.params.id);
  if (!quiz) return res.status(404).json({ error: 'Not found' });
  const ownedCourse = await requireCourseOwnership(req, res, auth, quiz.course_id);
  if (!ownedCourse) return;
  await db.deleteQuiz(req.params.id);
  res.status(204).end();
});

// Alias: POST /quizzes with courseId or lessonId in body
app.post('/quizzes', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  console.log('📤 POST /quizzes received:', req.body);
  let courseId = req.body.courseId;
  
  // If lessonId is provided, find courseId through lessons table
  if (!courseId && req.body.lessonId) {
    console.log('🔍 Looking up lesson by id:', req.body.lessonId);
    const lesson = await db.getLesson(req.body.lessonId);
    console.log('📖 Found lesson:', lesson);
    if (!lesson) return res.status(404).json({ error: 'Lesson not found' });
    courseId = lesson.course_id;
  }
  
  if (!courseId) return res.status(400).json({ error: 'courseId or lessonId required' });

  const ownedCourse = await requireCourseOwnership(req, res, auth, courseId);
  if (!ownedCourse) return;
  
  console.log('💾 Saving quiz with courseId:', courseId);
  const quiz = await db.createQuiz(courseId, req.body);
  console.log('✅ Quiz created:', quiz);
  res.status(201).json(quiz);
});

// Questions
app.post('/quizzes/:id/questions', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  const quiz = await db.getQuiz(req.params.id);
  if (!quiz) return res.status(404).json({ error: 'Not found' });
  const ownedCourse = await requireCourseOwnership(req, res, auth, quiz.course_id);
  if (!ownedCourse) return;
  const q = await db.addQuestion(req.params.id, req.body);
  res.status(201).json(q);
});

app.patch('/questions/:id', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  const question = await db.getQuestion(req.params.id);
  if (!question) return res.status(404).json({ error: 'Not found' });
  const quiz = await db.getQuiz(question.quiz_id);
  if (!quiz) return res.status(404).json({ error: 'Not found' });
  const ownedCourse = await requireCourseOwnership(req, res, auth, quiz.course_id);
  if (!ownedCourse) return;
  const q = await db.updateQuestion(req.params.id, req.body);
  if (!q) return res.status(404).json({ error: 'Not found' });
  res.json(q);
});

app.delete('/questions/:id', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  const question = await db.getQuestion(req.params.id);
  if (!question) return res.status(404).json({ error: 'Not found' });
  const quiz = await db.getQuiz(question.quiz_id);
  if (!quiz) return res.status(404).json({ error: 'Not found' });
  const ownedCourse = await requireCourseOwnership(req, res, auth, quiz.course_id);
  if (!ownedCourse) return;
  await db.deleteQuestion(req.params.id);
  res.status(204).end();
});

// Answers
app.post('/questions/:id/answers', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  const question = await db.getQuestion(req.params.id);
  if (!question) return res.status(404).json({ error: 'Not found' });
  const quiz = await db.getQuiz(question.quiz_id);
  if (!quiz) return res.status(404).json({ error: 'Not found' });
  const ownedCourse = await requireCourseOwnership(req, res, auth, quiz.course_id);
  if (!ownedCourse) return;
  const a = await db.addAnswer(req.params.id, req.body);
  res.status(201).json(a);
});

app.patch('/answers/:id', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  const answer = await db.getAnswer(req.params.id);
  if (!answer) return res.status(404).json({ error: 'Not found' });
  const question = await db.getQuestion(answer.question_id);
  if (!question) return res.status(404).json({ error: 'Not found' });
  const quiz = await db.getQuiz(question.quiz_id);
  if (!quiz) return res.status(404).json({ error: 'Not found' });
  const ownedCourse = await requireCourseOwnership(req, res, auth, quiz.course_id);
  if (!ownedCourse) return;
  const a = await db.updateAnswer(req.params.id, req.body);
  if (!a) return res.status(404).json({ error: 'Not found' });
  res.json(a);
});

app.delete('/answers/:id', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  const answer = await db.getAnswer(req.params.id);
  if (!answer) return res.status(404).json({ error: 'Not found' });
  const question = await db.getQuestion(answer.question_id);
  if (!question) return res.status(404).json({ error: 'Not found' });
  const quiz = await db.getQuiz(question.quiz_id);
  if (!quiz) return res.status(404).json({ error: 'Not found' });
  const ownedCourse = await requireCourseOwnership(req, res, auth, quiz.course_id);
  if (!ownedCourse) return;
  await db.deleteAnswer(req.params.id);
  res.status(204).end();
});

// Tiles
app.get('/quizzes/:id/tiles', async (req, res) => {
  const tiles = await db.listTiles(req.params.id);
  res.json(tiles);
});

app.post('/quizzes/:id/tiles', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  const quiz = await db.getQuiz(req.params.id);
  if (!quiz) return res.status(404).json({ error: 'Not found' });
  const ownedCourse = await requireCourseOwnership(req, res, auth, quiz.course_id);
  if (!ownedCourse) return;
  const tile = await db.addTile(req.params.id, req.body);
  res.status(201).json(tile);
});

app.patch('/tiles/:id', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  const existingTile = await db.getTile(req.params.id);
  if (!existingTile) return res.status(404).json({ error: 'Not found' });
  const quiz = await db.getQuiz(existingTile.quiz_id);
  if (!quiz) return res.status(404).json({ error: 'Not found' });
  const ownedCourse = await requireCourseOwnership(req, res, auth, quiz.course_id);
  if (!ownedCourse) return;
  const updatedTile = await db.updateTile(req.params.id, req.body);
  if (!updatedTile) return res.status(404).json({ error: 'Not found' });
  res.json(updatedTile);
});

app.delete('/tiles/:id', async (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) return;
  if (!requireTeacher(auth, res)) return;
  const tile = await db.getTile(req.params.id);
  if (!tile) return res.status(404).json({ error: 'Not found' });
  const quiz = await db.getQuiz(tile.quiz_id);
  if (!quiz) return res.status(404).json({ error: 'Not found' });
  const ownedCourse = await requireCourseOwnership(req, res, auth, quiz.course_id);
  if (!ownedCourse) return;
  await db.deleteTile(req.params.id);
  res.status(204).end();
});

// Attempts
app.post('/quizzes/:id/attempts', async (req, res) => {
  const auth = parseAuthHeader(req);
  if (!auth?.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { answers } = req.body;
  const result = await db.submitAttempt(req.params.id, Number(auth.userId), answers || []);
  res.status(201).json(result);
});

const PORT = process.env.PORT || 4000;

initDb().then(() => {
  app.listen(PORT, '0.0.0.0', () => console.log(`Server listening on ${PORT} (all interfaces)`));
});
