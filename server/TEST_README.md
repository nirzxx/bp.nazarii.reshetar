# API Integration Tests

Comprehensive test suite for the tech-elearn backend API.

## Running Tests

```bash
# Run all tests
npm run test

# Run only integration tests
npm run test:integration

# Run end-to-end smoke test
npm run smoke

# Run with coverage
npm run test -- --coverage
```

## Test Coverage

### Authentication Tests
- ✅ Health endpoint accessibility without auth
- ✅ Protected routes require valid auth token
- ✅ Invalid tokens return 401

### Course Management
- ✅ Teachers can create courses
- ✅ Students cannot create courses
- ✅ Proper role-based access control

### Enrollment Workflows
- ✅ Students can enroll in courses
- ✅ Students can unenroll from courses
- ✅ Proper state transitions

## Architecture

Tests use Node.js built-in `test` module for modern ESM testing without external frameworks.

```javascript
import test from 'node:test';
import assert from 'assert/strict';

await test('test name', async (t) => {
  assert.equal(actual, expected);
});
```

## Adding New Tests

1. Create test file in `src/__tests__/*.test.mjs`
2. Import Node.js test utilities
3. Use async/await pattern
4. Follow existing patterns for auth/requests

Example:
```javascript
import test from 'node:test';
import assert from 'assert/strict';

await test('my new test', async (suite) => {
  await suite.test('sub-test', async () => {
    // test code
  });
});
```

## Key Test Patterns

### Authentication Flow
```javascript
const { status, data } = await request('POST', '/auth/register', body);
assert.equal(status, 201);
```

### Authorization Checks
```javascript
const { status } = await request('POST', '/courses', data, studentAuth);
assert.equal(status, 403); // Should be forbidden
```

### Workflow Tests
```javascript
// Create resource
const courseResp = await request('POST', '/courses', {...}, teacherAuth);
// Use resource
const enrollResp = await request('POST', '/enrollments', {courseId}, studentAuth);
// Clean up
await request('DELETE', `/enrollments/${courseId}`, null, studentAuth);
```

## Environment Setup

Tests require:
- Running server on `http://127.0.0.1:4000`
- PostgreSQL database initialized
- Teacher registration codes available (TUKE, TUKE+, or env var)

See root README for setup instructions.

## CI/CD Integration

Tests automatically run on:
- `npm run quality:check` (includes syntax validation)
- Manual test execution via `npm run test`

Smoke tests provide end-to-end workflow validation.
