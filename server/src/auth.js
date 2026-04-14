import jwt from 'jsonwebtoken';
import { createHash } from 'crypto';
import { randomUUID } from 'crypto';
import { sendError } from './apiResponse.js';

// DEMO users by email only
export const mockUsers = {
  'student1@techlearn.edu': { password: 'student123', role: 'student', fullName: 'Student One' },
  'student2@techlearn.edu': { password: 'student123', role: 'student', fullName: 'Student Two' },
  'teacher1@techlearn.edu': { password: 'teacher123', role: 'teacher', fullName: 'Teacher One' },
  'teacher2@techlearn.edu': { password: 'teacher123', role: 'teacher', fullName: 'Teacher Two' },
};

const NODE_ENV = String(process.env.NODE_ENV || 'development').toLowerCase();
const IS_PRODUCTION = NODE_ENV === 'production';

function resolveJwtSecret(envName, developmentFallback) {
  const secret = String(process.env[envName] || '').trim();
  if (secret) return secret;
  if (IS_PRODUCTION) {
    throw new Error(`${envName} must be set in production`);
  }
  return developmentFallback;
}

const ACCESS_TOKEN_SECRET = resolveJwtSecret('JWT_ACCESS_SECRET', 'tech-elearn-access-secret');
const REFRESH_TOKEN_SECRET = resolveJwtSecret('JWT_REFRESH_SECRET', 'tech-elearn-refresh-secret');
const ACCESS_TOKEN_TTL = process.env.JWT_ACCESS_TTL || '15m';
const REFRESH_TOKEN_TTL = process.env.JWT_REFRESH_TTL || '7d';
const JWT_ISSUER = String(process.env.JWT_ISSUER || 'tech-elearn-api').trim();
const JWT_AUDIENCE = String(process.env.JWT_AUDIENCE || 'tech-elearn-clients').trim();

export const issuedRefreshTokens = new Set();

function signJwt(payload, { secret, ttl, tokenUse }) {
  const subject = payload?.userId ? String(payload.userId) : String(payload?.email || 'anonymous');
  return jwt.sign(
    {
      ...payload,
      tokenUse,
      ver: 1,
    },
    secret,
    {
      expiresIn: ttl,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      subject,
      jwtid: randomUUID(),
    },
  );
}

function verifyJwt(token, { secret, tokenUse }) {
  const decoded = jwt.verify(token, secret, {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
  if (decoded?.tokenUse !== tokenUse) {
    throw new Error(`Invalid token type. Expected ${tokenUse}`);
  }
  return decoded;
}

export function buildAuthPayload({ role, email, userId }) {
  return {
    role,
    email: String(email || '').trim().toLowerCase(),
    userId: userId ?? null,
  };
}

export function signAccessToken(payload) {
  return signJwt(payload, {
    secret: ACCESS_TOKEN_SECRET,
    ttl: ACCESS_TOKEN_TTL,
    tokenUse: 'access',
  });
}

export function signRefreshToken(payload) {
  return signJwt(payload, {
    secret: REFRESH_TOKEN_SECRET,
    ttl: REFRESH_TOKEN_TTL,
    tokenUse: 'refresh',
  });
}

export function verifyRefreshToken(token) {
  return verifyJwt(token, {
    secret: REFRESH_TOKEN_SECRET,
    tokenUse: 'refresh',
  });
}

export function verifyAccessToken(token) {
  return verifyJwt(token, {
    secret: ACCESS_TOKEN_SECRET,
    tokenUse: 'access',
  });
}

export function hashRefreshToken(token) {
  return createHash('sha256').update(String(token || '')).digest('hex');
}

export function parseAuthHeader(req) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return null;
  }
  try {
    const payload = verifyAccessToken(match[1]);
    return payload;
  } catch (_err) {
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
