import assert from 'node:assert/strict';

const BASE_URL = (process.env.API_BASE_URL || 'http://127.0.0.1:4000').replace(/\/$/, '');

async function request(path, { method = 'GET', token, body, expectedStatus = 200 } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  assert.equal(
    response.status,
    expectedStatus,
    `${method} ${path} expected ${expectedStatus}, got ${response.status}: ${typeof data === 'string' ? data : JSON.stringify(data)}`
  );

  return data;
}

async function login(email, password, role) {
  const payload = await request('/auth/login', {
    method: 'POST',
    expectedStatus: 200,
    body: { email, password, role },
  });

  assert.ok(payload?.accessToken, 'Missing accessToken in login response');
  return payload;
}

async function register({ email, password, fullName, registrationCode }) {
  return request('/auth/register', {
    method: 'POST',
    expectedStatus: 201,
    body: { email, password, fullName, registrationCode },
  });
}

async function registerTeacherWithFallback({ email, password, fullName }) {
  const codeCandidates = [
    process.env.TEACHER_REGISTRATION_CODE,
    'TUKE+',
    'TUKE',
  ].filter(Boolean);

  let lastError = null;
  for (const code of codeCandidates) {
    try {
      return await register({ email, password, fullName, registrationCode: code });
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error('Teacher registration failed for all code candidates');
}

async function main() {
  console.log(`Smoke test base URL: ${BASE_URL}`);

  const marker = Date.now();
  const teacherEmail = `smoke.teacher.${marker}@techlearn.edu`;
  const studentEmail = `smoke.student.${marker}@techlearn.edu`;
  const teacherPassword = 'teacher123';
  const studentPassword = 'student123';

  await registerTeacherWithFallback({
    email: teacherEmail,
    password: teacherPassword,
    fullName: 'Smoke Teacher',
  });

  await register({
    email: studentEmail,
    password: studentPassword,
    fullName: 'Smoke Student',
    registrationCode: process.env.STUDENT_REGISTRATION_CODE || 'student+',
  });

  const teacher = await login(teacherEmail, teacherPassword, 'teacher');
  const student = await login(studentEmail, studentPassword, 'student');

  const refreshPayload = await request('/auth/refresh', {
    method: 'POST',
    expectedStatus: 200,
    body: { refreshToken: teacher.refreshToken },
  });
  assert.ok(refreshPayload?.accessToken, 'Missing accessToken in refresh response');

  const course = await request('/courses', {
    method: 'POST',
    token: teacher.accessToken,
    expectedStatus: 201,
    body: {
      title: `Smoke Course ${marker}`,
      description: 'Automated smoke validation course',
      lessons: [],
    },
  });

  assert.ok(course?.id, 'Course creation did not return id');
  const courseId = course.id;

  try {
    const lesson = await request(`/courses/${courseId}/lessons`, {
      method: 'POST',
      token: teacher.accessToken,
      expectedStatus: 201,
      body: {
        title: `Smoke Lesson ${marker}`,
        content: 'Smoke lesson content',
      },
    });
    assert.ok(lesson?.id, 'Lesson creation did not return id');

    const quiz = await request(`/courses/${courseId}/quizzes`, {
      method: 'POST',
      token: teacher.accessToken,
      expectedStatus: 201,
      body: { title: `Smoke Quiz ${marker}` },
    });
    assert.ok(quiz?.id, 'Quiz creation did not return id');

    const question = await request(`/quizzes/${quiz.id}/questions`, {
      method: 'POST',
      token: teacher.accessToken,
      expectedStatus: 201,
      body: { text: '2 + 2 = ?' },
    });
    assert.ok(question?.id, 'Question creation did not return id');

    const answerWrong = await request(`/questions/${question.id}/answers`, {
      method: 'POST',
      token: teacher.accessToken,
      expectedStatus: 201,
      body: { text: '3', is_correct: false },
    });
    const answerCorrect = await request(`/questions/${question.id}/answers`, {
      method: 'POST',
      token: teacher.accessToken,
      expectedStatus: 201,
      body: { text: '4', is_correct: true },
    });

    assert.ok(answerWrong?.id && answerCorrect?.id, 'Answer creation failed');

    await request('/enrollments', {
      method: 'POST',
      token: student.accessToken,
      expectedStatus: 201,
      body: { courseId },
    });

    const enrolledCheck = await request(`/enrollments/${courseId}`, {
      method: 'GET',
      token: student.accessToken,
      expectedStatus: 200,
    });
    assert.equal(enrolledCheck?.enrolled, true, 'Student is expected to be enrolled');

    const attempt = await request(`/quizzes/${quiz.id}/attempts`, {
      method: 'POST',
      token: student.accessToken,
      expectedStatus: 201,
      body: {
        answers: [{ questionId: question.id, answerId: answerCorrect.id }],
      },
    });

    assert.equal(attempt?.score, 1, 'Attempt score mismatch');

    await request(`/enrollments/${courseId}`, {
      method: 'DELETE',
      token: student.accessToken,
      expectedStatus: 204,
    });

    console.log('Smoke test passed');
  } finally {
    await request(`/courses/${courseId}`, {
      method: 'DELETE',
      token: teacher.accessToken,
      expectedStatus: 204,
    });
  }
}

main().catch((error) => {
  console.error('Smoke test failed');
  console.error(error?.stack || error);
  process.exit(1);
});
