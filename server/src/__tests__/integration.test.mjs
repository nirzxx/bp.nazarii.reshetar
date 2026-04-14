import assert from 'assert/strict';
import test from 'node:test';

// Mock database and test utilities
const BASE_URL = 'http://127.0.0.1:4000';
let teacherAuth = null;
let studentAuth = null;
let teacherEmail = null;
let studentEmail = null;

async function request(method, path, body = null, authToken = null) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(authToken && { Authorization: `Bearer ${authToken}` }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
}

async function registerUser(email, password, fullName, registrationCode = null) {
  const body = { email, password, fullName };
  if (registrationCode) body.registrationCode = registrationCode;

  const { status, data } = await request('POST', '/auth/register', body);
  assert.equal(status, 201, `Failed to register: ${JSON.stringify(data)}`);
  return data;
}

async function registerTeacherWithFallback(email, password, fullName) {
  const codeCandidates = [
    process.env.TEACHER_REGISTRATION_CODE,
    'TUKE+',
    'TUKE',
  ].filter(Boolean);

  let lastError = null;
  for (const code of codeCandidates) {
    try {
      const { status, data } = await request('POST', '/auth/register', {
        email,
        password,
        fullName,
        registrationCode: code,
      });
      if (status === 201) return data;
      lastError = data;
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`Failed to register teacher: ${JSON.stringify(lastError)}`);
}

async function loginUser(email, password) {
  const { status, data } = await request('POST', '/auth/login', { email, password });
  assert.equal(status, 200, `Failed to login: ${JSON.stringify(data)}`);
  return data;
}

// Test suite
await test('API Integration Tests', async (suite) => {
  // Setup: Register and login test users
  const uniqueSuffix = Date.now();
  
  teacherEmail = `teacher-${uniqueSuffix}@test.com`;
  studentEmail = `student-${uniqueSuffix}@test.com`;

  console.log('Setting up test users...');
  
  // Teacher registration
  await registerTeacherWithFallback(teacherEmail, 'Password123!', 'Test Teacher');
  const teacherLogin = await loginUser(teacherEmail, 'Password123!');
  teacherAuth = teacherLogin.accessToken;

  // Student registration
  await registerUser(studentEmail, 'Password123!', 'Test Student');
  const studentLogin = await loginUser(studentEmail, 'Password123!');
  studentAuth = studentLogin.accessToken;

  await suite.test('Authentication - health endpoint returns ok', async () => {
    const { status, data } = await request('GET', '/health');
    assert.equal(status, 200);
    assert.strictEqual(data.ok, true);
  });

  await suite.test('Authentication - missing auth token on protected route returns 401', async () => {
    const { status } = await request('POST', '/courses', {
      title: 'Should Fail',
      description: 'Test',
    });
    assert.equal(status, 401, 'Should return 401 without auth token on protected route');
  });

  await suite.test('Authentication - invalid auth token returns 401', async () => {
    const { status } = await request('POST', '/courses', {
      title: 'Should Fail',
      description: 'Test',
    }, 'invalid-token');
    assert.equal(status, 401, 'Should return 401 with invalid token');
  });

  await suite.test('Course Management - teacher can create course', async () => {
    const { status, data } = await request(
      'POST',
      '/courses',
      {
        title: `Test Course ${Date.now()}`,
        description: 'Test Description',
      },
      teacherAuth
    );
    
    assert.equal(status, 201, `Failed to create course: ${JSON.stringify(data)}`);
    assert(data.id, 'Course should have id');
  });

  await suite.test('Course Management - student cannot create course', async () => {
    const { status } = await request(
      'POST',
      '/courses',
      {
        title: 'Should Fail',
        description: 'Test',
      },
      studentAuth
    );
    
    assert.equal(status, 403, 'Student should not be able to create course');
  });

  await suite.test('Enrollment - student can enroll and unenroll', async (subSuite) => {
    // Create course
    const { data: courseData } = await request(
      'POST',
      '/courses',
      {
        title: `Enrollment Test Course ${Date.now()}`,
        description: 'For enrollment testing',
      },
      teacherAuth
    );
    const courseId = courseData.id;

    // Enroll
    const { status: enrollStatus } = await request(
      'POST',
      '/enrollments',
      { courseId },
      studentAuth
    );
    assert.equal(enrollStatus, 201, 'Failed to enroll');

    // Unenroll
    const { status: unenrollStatus } = await request(
      'DELETE',
      `/enrollments/${courseId}`,
      null,
      studentAuth
    );
    assert.equal(unenrollStatus, 204, 'Failed to unenroll');
  });
});

console.log('✓ All integration tests completed');

