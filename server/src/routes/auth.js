import express from 'express';
import { sendError } from '../apiResponse.js';
import {
  authenticate,
  buildAuthPayload,
  hashRefreshToken,
  mockUsers,
  parseAuthHeader,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../auth.js';

const REFRESH_COOKIE_NAME = String(process.env.JWT_REFRESH_COOKIE_NAME || 'refresh_token');
const REFRESH_COOKIE_MAX_AGE_MS = Number(process.env.JWT_REFRESH_COOKIE_MAX_AGE_MS || 7 * 24 * 60 * 60 * 1000);

function getRefreshCookieOptions() {
  const isProduction = String(process.env.NODE_ENV || '').toLowerCase() === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: REFRESH_COOKIE_MAX_AGE_MS,
  };
}

function getCookieValue(req, name) {
  const cookieHeader = String(req.headers.cookie || '');
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const [rawKey, ...valueParts] = pair.trim().split('=');
    if (!rawKey || valueParts.length === 0) continue;
    if (rawKey === name) {
      return decodeURIComponent(valueParts.join('='));
    }
  }
  return null;
}

function getRefreshTokenFromRequest(req) {
  const fromBody = req.body?.refreshToken;
  if (fromBody) return String(fromBody);
  return getCookieValue(req, REFRESH_COOKIE_NAME);
}

function setRefreshCookie(res, refreshToken) {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    ...getRefreshCookieOptions(),
    maxAge: undefined,
  });
}

async function saveRefreshSession(db, userId, refreshToken) {
  const decoded = verifyRefreshToken(refreshToken);
  if (!decoded?.jti || !decoded?.exp) {
    throw new Error('Refresh token missing jti/exp claims');
  }
  const tokenHash = hashRefreshToken(refreshToken);
  await db.createRefreshSession({
    userId,
    tokenJti: decoded.jti,
    tokenHash,
    expiresAt: new Date(decoded.exp * 1000),
  });
  return { decoded, tokenHash };
}

export function createAuthRouter(db) {
  const router = express.Router();

  router.post('/login', async (req, res) => {
    const { email, password, role } = req.body;
    console.log('🔐 Login attempt:', email);
    const result = await authenticate(db, email, password, role);
    if (!result.ok) {
      console.log('❌ Login failed:', email, result.error);
      return sendError(res, 401, 'Invalid credentials', 'INVALID_CREDENTIALS');
    }

    const tokenPayload = buildAuthPayload({
      role: result.role,
      email: result.email || email,
      userId: result.userId,
    });
    const accessToken = signAccessToken(tokenPayload);
    const refreshToken = signRefreshToken(tokenPayload);
    await saveRefreshSession(db, tokenPayload.userId, refreshToken);
    setRefreshCookie(res, refreshToken);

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

  router.post('/refresh', async (req, res) => {
    const refreshToken = getRefreshTokenFromRequest(req);
    if (!refreshToken) {
      return sendError(res, 400, 'Refresh token required', 'REFRESH_TOKEN_REQUIRED');
    }

    try {
      const decoded = verifyRefreshToken(refreshToken);
      const currentTokenHash = hashRefreshToken(refreshToken);
      const session = await db.getActiveRefreshSessionByTokenHash(currentTokenHash);
      if (!session) {
        clearRefreshCookie(res);
        return sendError(res, 401, 'Invalid refresh token', 'INVALID_REFRESH_TOKEN');
      }

      const dbUser = decoded.userId ? await db.getUserById(decoded.userId) : null;
      if (!dbUser && !mockUsers[decoded.email]) {
        throw new Error('User not found');
      }

      const payload = buildAuthPayload({
        role: decoded.role,
        email: decoded.email,
        userId: dbUser?.id ?? null,
      });
      const fullName = dbUser?.full_name || mockUsers[decoded.email]?.fullName || null;

      const nextAccessToken = signAccessToken(payload);
      const nextRefreshToken = signRefreshToken(payload);
      const nextDecoded = verifyRefreshToken(nextRefreshToken);
      const nextTokenHash = hashRefreshToken(nextRefreshToken);

      const rotatedSession = await db.rotateRefreshSession({
        oldTokenHash: currentTokenHash,
        newTokenJti: nextDecoded.jti,
        newTokenHash: nextTokenHash,
        newExpiresAt: new Date(nextDecoded.exp * 1000),
      });
      if (!rotatedSession) {
        clearRefreshCookie(res);
        return sendError(res, 401, 'Invalid refresh token', 'INVALID_REFRESH_TOKEN');
      }
      setRefreshCookie(res, nextRefreshToken);

      return res.json({
        role: payload.role,
        userId: payload.userId,
        email: payload.email || null,
        fullName,
        accessToken: nextAccessToken,
        refreshToken: nextRefreshToken,
      });
    } catch (_err) {
      await db.revokeRefreshSessionByTokenHash(hashRefreshToken(refreshToken));
      clearRefreshCookie(res);
      return sendError(res, 401, 'Invalid refresh token', 'INVALID_REFRESH_TOKEN');
    }
  });

  router.post('/logout', async (req, res) => {
    const refreshToken = getRefreshTokenFromRequest(req);
    if (refreshToken) {
      await db.revokeRefreshSessionByTokenHash(hashRefreshToken(refreshToken));
    }
    clearRefreshCookie(res);
    return res.json({ success: true });
  });

  router.post('/change-password', async (req, res) => {
    const auth = parseAuthHeader(req);
    if (!auth?.userId) {
      return sendError(res, 401, 'Unauthorized', 'UNAUTHORIZED');
    }

    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return sendError(res, 400, 'Current and new passwords required', 'PASSWORD_FIELDS_REQUIRED');
    }

    const user = await db.getUserById(auth.userId);
    if (!user) {
      return sendError(res, 404, 'User not found', 'USER_NOT_FOUND');
    }

    if (user.password !== currentPassword) {
      return sendError(res, 401, 'Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
    }

    await db.updateUserPasswordById(auth.userId, newPassword);
    res.json({ success: true });
  });

  router.patch('/profile', async (req, res) => {
    const auth = parseAuthHeader(req);
    if (!auth?.userId) {
      return sendError(res, 401, 'Unauthorized', 'UNAUTHORIZED');
    }

    const { fullName } = req.body;
    if (!fullName) {
      return sendError(res, 400, 'Full name is required', 'FULL_NAME_REQUIRED');
    }

    const normalizedFullName = String(fullName || '').trim().replace(/\s+/g, ' ');
    const nameParts = normalizedFullName.split(' ').filter(Boolean);
    if (nameParts.length < 2) {
      return sendError(res, 400, 'Full name must include first and last name', 'FULL_NAME_PARTS_REQUIRED');
    }

    const latinOnlyRegex = /^[a-zA-Z0-9_.\- ]+$/;
    if (!latinOnlyRegex.test(normalizedFullName)) {
      return sendError(res, 400, 'Full name must contain only Latin characters', 'FULL_NAME_LATIN_ONLY');
    }

    const user = await db.getUserById(auth.userId);
    if (!user) {
      return sendError(res, 404, 'User not found', 'USER_NOT_FOUND');
    }

    const updatedUser = await db.updateUserFullNameById(auth.userId, normalizedFullName);
    return res.json({ success: true, fullName: updatedUser.full_name });
  });

  router.post('/register', async (req, res) => {
    console.log('REGISTER req.body:', req.body);
    const { password, email, fullName, registrationCode } = req.body;
    console.log('REGISTER fields:', { password, email, fullName, registrationCode });

    // Validation
    if (!fullName || !password || !email) {
      return sendError(res, 400, 'All fields are required', 'ALL_FIELDS_REQUIRED');
    }

    // Validate Latin characters (fullName)
    const latinOnlyRegex = /^[a-zA-Z0-9_.\- ]+$/;
    if (!latinOnlyRegex.test(fullName)) {
      return sendError(res, 400, 'Full name must contain only Latin characters', 'FULL_NAME_LATIN_ONLY');
    }

    const nameParts = String(fullName || '').trim().replace(/\s+/g, ' ').split(' ').filter(Boolean);
    if (nameParts.length < 2) {
      return sendError(res, 400, 'Full name must include first and last name', 'FULL_NAME_PARTS_REQUIRED');
    }

    // Validate email format
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      return sendError(res, 400, 'Invalid email format', 'INVALID_EMAIL');
    }

    // Password length check
    if (password.length < 6) {
      return sendError(res, 400, 'Password must be at least 6 characters', 'PASSWORD_TOO_SHORT');
    }

    // Determine role
    const teacherCode = process.env.TEACHER_REGISTRATION_CODE || 'TUKE';
    const studentCode = process.env.STUDENT_REGISTRATION_CODE || 'student+';
    let role = 'student';
    if (registrationCode === teacherCode) {
      role = 'teacher';
    } else if (registrationCode && registrationCode !== studentCode) {
      return sendError(res, 403, 'Invalid teacher registration code', 'INVALID_TEACHER_REGISTRATION_CODE');
    }

    // One email can be both teacher and student, but cannot be duplicated in the same role.
    const existingSameRoleUser = await db.getUserByEmailAndRole(email, role);
    if (existingSameRoleUser) {
      return sendError(res, 409, `Email already exists for role: ${role}`, 'EMAIL_ALREADY_EXISTS_FOR_ROLE');
    }

    const normalizedEmail = String(email || '').trim().toLowerCase();
    const existingMockUser = mockUsers[normalizedEmail];
    if (existingMockUser && String(existingMockUser.role || '').toLowerCase() === role) {
      return sendError(res, 409, `Email already exists for role: ${role}`, 'EMAIL_ALREADY_EXISTS_FOR_ROLE');
    }

    // Save user to database
    try {
      const newUser = await db.createUser(password, email, fullName, role);
      console.log('✅ User registered successfully:', email, newUser);
      res.status(201).json({
        message: 'Registration successful',
        email: newUser.email,
        fullName: newUser.full_name,
        role: newUser.role,
      });
    } catch (error) {
      console.error('❌ Registration error:', error);
      res.status(500).json({ error: 'Failed to register user' });
    }
  });

  return router;
}
