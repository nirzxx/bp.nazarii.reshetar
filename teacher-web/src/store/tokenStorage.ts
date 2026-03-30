type StoredAuth = {
  accessToken: string | null;
  refreshToken: string | null;
  role: 'student' | 'teacher' | null;
  userId: number | null;
  email: string | null;
  fullName: string | null;
};

const AUTH_STORAGE_KEY = 'tech-elearn.teacher.auth';

function parseStored(raw: string | null): StoredAuth | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredAuth;
    return {
      accessToken: parsed.accessToken || null,
      refreshToken: parsed.refreshToken || null,
      role: parsed.role || null,
      userId: typeof parsed.userId === 'number' ? parsed.userId : null,
      email: parsed.email || null,
      fullName: parsed.fullName || null,
    };
  } catch (_err) {
    return null;
  }
}

export function loadStoredTeacherAuth(): StoredAuth | null {
  if (typeof localStorage === 'undefined') return null;
  return parseStored(localStorage.getItem(AUTH_STORAGE_KEY));
}

export function saveStoredTeacherAuth(data: StoredAuth): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
}

export function clearStoredTeacherAuth(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(AUTH_STORAGE_KEY);
}
