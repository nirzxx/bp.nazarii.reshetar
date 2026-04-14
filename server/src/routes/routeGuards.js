import { parseAuthHeader, requireAuth, requireTeacher } from '../auth.js';

export function requireTeacherAuth(req, res) {
  const auth = requireAuth(req, res);
  if (!auth) return null;
  if (!requireTeacher(auth, res)) return null;
  return auth;
}

export function requireHeaderAuth(req, res) {
  const auth = parseAuthHeader(req);
  if (!auth?.userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return null;
  }
  return auth;
}

export function requireSelfUserParam(req, res, auth) {
  const userId = Number(req.params.userId);
  if (!userId) {
    res.status(400).json({ error: 'Invalid userId' });
    return null;
  }
  if (Number(auth.userId) !== userId) {
    res.status(403).json({ error: 'Forbidden' });
    return null;
  }
  return userId;
}