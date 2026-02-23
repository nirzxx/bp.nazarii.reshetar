import express from 'express';
import path from 'path';
import multer from 'multer';
import cors from 'cors';
import dotenv from 'dotenv';
import { db, initDb } from './db.js';

// LDAP auth (mock version) - fallback for demo users
const mockUsers = {
  student1: { password: 'student123', role: 'student', email: 'student1@techlearn.edu', fullName: 'Student One' },
  student2: { password: 'student123', role: 'student', email: 'student2@techlearn.edu', fullName: 'Student Two' },
  teacher1: { password: 'teacher123', role: 'teacher', email: 'teacher1@techlearn.edu', fullName: 'Teacher One' },
  teacher2: { password: 'teacher123', role: 'teacher', email: 'teacher2@techlearn.edu', fullName: 'Teacher Two' },
};

async function authenticate(username, password) {
  // First check database
  const user = await db.getUserByUsername(username);
  if (user) {
    if (user.password !== password) return { ok: false, error: 'Invalid password' };
    return { ok: true, role: user.role, email: user.email, fullName: user.full_name };
  }
  
  // Fallback to mock users for demo accounts
  const mockUser = mockUsers[username];
  if (!mockUser) return { ok: false, error: 'User not found' };
  if (mockUser.password !== password) return { ok: false, error: 'Invalid password' };
  return { ok: true, role: mockUser.role, email: mockUser.email, fullName: mockUser.fullName };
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
  const { username, password } = req.body;
  console.log('🔐 Login attempt:', username);
  const result = await authenticate(username, password);
  if (!result.ok) {
    console.log('❌ Login failed:', username, result.error);
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  console.log('✅ Login successful:', username);
  res.json({ 
    role: result.role,
    email: result.email || null,
    fullName: result.fullName || null
  });
});

app.post('/auth/change-password', async (req, res) => {
  const { username, currentPassword, newPassword } = req.body;

  if (!username || !currentPassword || !newPassword) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  // Check if user exists and password is correct
  const user = await db.getUserByUsername(username);
  const mockUser = mockUsers[username];

  let existingUser = user || mockUser;
  if (!existingUser) {
    return res.status(401).json({ error: 'User not found' });
  }

  if (existingUser.password !== currentPassword) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }

  // Update password in database if user exists there
  if (user) {
    try {
      await db.updateUserPassword(username, newPassword);
      res.json({ message: 'Password changed successfully' });
    } catch (error) {
      console.error('Password update error:', error);
      res.status(500).json({ error: 'Failed to update password' });
    }
  } else {
    // Update mock user
    mockUsers[username].password = newPassword;
    res.json({ message: 'Password changed successfully' });
  }
});

app.post('/auth/register', async (req, res) => {
  const { username, password, email, fullName } = req.body;

  // Validation
  if (!username || !password || !email || !fullName) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  // Check if username already exists in database
  const existingUser = await db.getUserByUsername(username);
  if (existingUser) {
    return res.status(409).json({ error: 'Username already exists' });
  }

  // Check mock users too
  if (mockUsers[username]) {
    return res.status(409).json({ error: 'Username already exists' });
  }

  // Validate Latin characters (username and fullName)
  const latinOnlyRegex = /^[a-zA-Z0-9_.\- ]+$/;
  if (!latinOnlyRegex.test(username) || !latinOnlyRegex.test(fullName)) {
    return res.status(400).json({ error: 'Username and full name must contain only Latin characters' });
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

  // Save user to database
  try {
    const newUser = await db.createUser(username, password, email, fullName, 'student');
    console.log('✅ User registered successfully:', username, newUser);
    res.status(201).json({
      message: 'Registration successful',
      username: newUser.username,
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

app.get('/courses/:id', async (req, res) => {
  const course = await db.getCourse(req.params.id);
  if (!course) return res.status(404).json({ error: 'Not found' });
  res.json(course);
});

app.post('/courses', async (req, res) => {
  const course = await db.addCourse(req.body);
  res.status(201).json(course);
});

app.patch('/courses/:id', async (req, res) => {
  const updated = await db.updateCourse(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Not found' });
  res.json(updated);
});

app.delete('/courses/:id', async (req, res) => {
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
  const lesson = await db.addLesson(req.params.id, req.body);
  res.status(201).json(lesson);
});

app.get('/lessons/:id', async (req, res) => {
  const lesson = await db.getLesson(req.params.id);
  if (!lesson) return res.status(404).json({ error: 'Lesson not found' });
  res.json(lesson);
});

app.patch('/lessons/:id', async (req, res) => {
  const updated = await db.updateLesson(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Not found' });
  res.json(updated);
});

app.delete('/lessons/:id', async (req, res) => {
  await db.deleteLesson(req.params.id);
  res.status(204).end();
});

app.post('/enrollments', async (req, res) => {
  const { username, courseId, password } = req.body;
  
  // Get course to check if it has a password
  const course = await db.getCourse(courseId);
  if (!course) {
    return res.status(404).json({ error: 'Course not found' });
  }

  // Check password if course has one
  if (course.password && course.password !== password) {
    return res.status(401).json({ error: 'Invalid course password' });
  }

  // Enroll student
  const enrollment = await db.enrollStudent(username, courseId);
  res.status(201).json(enrollment || { message: 'Already enrolled' });
});

app.get('/enrollments/:username', async (req, res) => {
  const courses = await db.getEnrollments(req.params.username);
  res.json(courses);
});

app.get('/enrollments/:username/:courseId', async (req, res) => {
  const enrolled = await db.isEnrolled(req.params.username, req.params.courseId);
  res.json({ enrolled });
});

// Verify course password
app.post('/verify-password', async (req, res) => {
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

  res.json({ valid: true });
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
  const quiz = await db.createQuiz(req.params.courseId, req.body);
  res.status(201).json(quiz);
});

app.get('/quizzes/:id', async (req, res) => {
  const quiz = await db.getQuiz(req.params.id);
  if (!quiz) return res.status(404).json({ error: 'Not found' });
  res.json(quiz);
});

app.patch('/quizzes/:id', async (req, res) => {
  const updated = await db.updateQuiz(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Not found' });
  res.json(updated);
});

app.delete('/quizzes/:id', async (req, res) => {
  await db.deleteQuiz(req.params.id);
  res.status(204).end();
});

// Alias: POST /quizzes with courseId or lessonId in body
app.post('/quizzes', async (req, res) => {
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
  
  console.log('💾 Saving quiz with courseId:', courseId);
  const quiz = await db.createQuiz(courseId, req.body);
  console.log('✅ Quiz created:', quiz);
  res.status(201).json(quiz);
});

// Questions
app.post('/quizzes/:id/questions', async (req, res) => {
  const q = await db.addQuestion(req.params.id, req.body);
  res.status(201).json(q);
});

app.patch('/questions/:id', async (req, res) => {
  const q = await db.updateQuestion(req.params.id, req.body);
  if (!q) return res.status(404).json({ error: 'Not found' });
  res.json(q);
});

app.delete('/questions/:id', async (req, res) => {
  await db.deleteQuestion(req.params.id);
  res.status(204).end();
});

// Answers
app.post('/questions/:id/answers', async (req, res) => {
  const a = await db.addAnswer(req.params.id, req.body);
  res.status(201).json(a);
});

app.patch('/answers/:id', async (req, res) => {
  const a = await db.updateAnswer(req.params.id, req.body);
  if (!a) return res.status(404).json({ error: 'Not found' });
  res.json(a);
});

app.delete('/answers/:id', async (req, res) => {
  await db.deleteAnswer(req.params.id);
  res.status(204).end();
});

// Tiles
app.get('/quizzes/:id/tiles', async (req, res) => {
  const tiles = await db.listTiles(req.params.id);
  res.json(tiles);
});

app.post('/quizzes/:id/tiles', async (req, res) => {
  const tile = await db.addTile(req.params.id, req.body);
  res.status(201).json(tile);
});

app.patch('/tiles/:id', async (req, res) => {
  const tile = await db.updateTile(req.params.id, req.body);
  if (!tile) return res.status(404).json({ error: 'Not found' });
  res.json(tile);
});

app.delete('/tiles/:id', async (req, res) => {
  await db.deleteTile(req.params.id);
  res.status(204).end();
});

// Attempts
app.post('/quizzes/:id/attempts', async (req, res) => {
  const { username, answers } = req.body;
  if (!username) return res.status(400).json({ error: 'username required' });
  const result = await db.submitAttempt(req.params.id, username, answers || []);
  res.status(201).json(result);
});

const PORT = process.env.PORT || 4000;

initDb().then(() => {
  app.listen(PORT, '0.0.0.0', () => console.log(`Server listening on ${PORT} (all interfaces)`));
});
