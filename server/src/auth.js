import jwt from 'jsonwebtoken';
import { sendError } from './apiResponse.js';

// DEMO users by email only
export const mockUsers = {
  'student1@techlearn.edu': { password: 'student123', role: 'student', fullName: 'Student One' },
  'student2@techlearn.edu': { password: 'student123', role: 'student', fullName: 'Student Two' },
  'teacher1@techlearn.edu': { password: 'teacher123', role: 'teacher', fullName: 'Teacher One' },
  'teacher2@techlearn.edu': { password: 'teacher123', role: 'teacher', fullName: 'Teacher Two' },
};

const ACCESS_TOKEN_SECRET = process.env.JWT_ACCESS_SECRET || 'tech-elearn-access-secret';
const REFRESH_TOKEN_SECRET = process.env.JWT_REFRESH_SECRET || 'tech-elearn-refresh-secret';
const ACCESS_TOKEN_TTL = process.env.JWT_ACCESS_TTL || '15m';
const REFRESH_TOKEN_TTL = process.env.JWT_REFRESH_TTL || '7d';

export const issuedRefreshTokens = new Set();

export function buildAuthPayload({ role, email, userId }) {
  return {
    role,
    email: String(email || '').trim().toLowerCase(),
    userId: userId ?? null,
  };
}

export function signAccessToken(payload) {
  return jwt.sign(payload, ACCESS_TOKEN_SECRET, { expiresIn: ACCESS_TOKEN_TTL });
}

export function signRefreshToken(payload) {
  return jwt.sign(payload, REFRESH_TOKEN_SECRET, { expiresIn: REFRESH_TOKEN_TTL });
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, REFRESH_TOKEN_SECRET);
}

export function parseAuthHeader(req) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    console.log('❌ parseAuthHeader: No Bearer match');
    return null;
  }
  try {
    const payload = jwt.verify(match[1], ACCESS_TOKEN_SECRET);
    console.log('✅ parseAuthHeader: JWT verified:', payload);
    return payload;
  } catch (err) {
    console.log('❌ parseAuthHeader: JWT verify failed:', err.message);
    return null;
  }
}

export function isNumericId(value) {
  return /^\d+$/.test(String(value || ''));
}

export function requireAuth(req, res) {
  const auth = parseAuthHeader(req);
  if (!auth?.userId) {
    sendError(res, 401, 'Unauthorized', 'UNAUTHORIZED');
    return null;
  }
  return auth;
}

export function requireTeacher(auth, res) {
  if (String(auth?.role || '').toLowerCase() !== 'teacher') {
    sendError(res, 403, 'Forbidden', 'FORBIDDEN');
    return false;
  }
  return true;
}

export async function authenticate(db, email, password, roleHint = null) {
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
  
  // Generate pseudo-ID for mock users based on email hash
  // This allows tokens to work with demo accounts
  const pseudoId = Math.abs(email.split('').reduce((hash, char) => {
    return ((hash << 5) - hash) + char.charCodeAt(0);
  }, 0)) % 10000000 + 1; // Ensure positive ID between 1-10000000
  
  return { 
    ok: true, 
    userId: pseudoId, 
    role: mockUser.role, 
    email, 
    fullName: mockUser.fullName 
  };
}
