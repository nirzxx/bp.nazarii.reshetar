import { Course } from 'src/types/Course';
import { Lesson } from 'src/types/Module';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';
let accessToken: string | null = null;
let refreshToken: string | null = null;
let refreshInFlight: Promise<RefreshResponse | null> | null = null;
let authFailureHandler: (() => void) | null = null;
let authTokensListener: ((tokens: AuthTokens) => void) | null = null;

type AuthTokens = {
  accessToken: string | null;
  refreshToken: string | null;
};

type RefreshResponse = {
  accessToken?: string;
  refreshToken?: string;
  role?: 'student' | 'teacher';
  userId?: number;
  email?: string;
  fullName?: string;
};

export type LoginResponse = {
  role: 'student' | 'teacher';
  userId?: number;
  email?: string;
  fullName?: string;
  accessToken?: string;
  refreshToken?: string;
};

export type CoursePayload = {
  title: string;
  description?: string;
};

export type LessonPayload = {
  title: string;
  description?: string;
  content?: string;
  attachment_url?: string | null;
  type?: 'text' | 'video' | 'quiz';
  videoUrl?: string | null;
  quizId?: number | string | null;
};

type JsonBody = Record<string, any> | undefined;

type UploadResult = { url: string };

export const getApiUrl = () => API_URL;
export const setAuthTokens = (tokens: { accessToken: string | null; refreshToken?: string | null }) => {
  accessToken = tokens.accessToken ?? null;
  if (typeof tokens.refreshToken !== 'undefined') {
    refreshToken = tokens.refreshToken ?? null;
  }
  authTokensListener?.({ accessToken, refreshToken });
};

export const clearAuthTokens = () => {
  accessToken = null;
  refreshToken = null;
  authTokensListener?.({ accessToken, refreshToken });
};

export const setAuthFailureHandler = (handler: (() => void) | null) => {
  authFailureHandler = handler;
};

export const setAuthTokensListener = (listener: ((tokens: AuthTokens) => void) | null) => {
  authTokensListener = listener;
};

function isAuthPath(path: string) {
  return path.startsWith('/auth/login') || path.startsWith('/auth/register') || path.startsWith('/auth/refresh');
}

async function fetchWithBody(path: string, options: RequestInit, body?: JsonBody) {
  return fetch(`${API_URL}${path}`, {
    ...options,
    body: body ? JSON.stringify(body) : options.body,
  });
}

async function requestRefresh() {
  if (!refreshToken) {
    return null;
  }

  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const res = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) {
        clearAuthTokens();
        authFailureHandler?.();
        return null;
      }

      const data = (await res.json()) as RefreshResponse;
      setAuthTokens({ accessToken: data.accessToken || null, refreshToken: data.refreshToken || null });
      return data;
    })().finally(() => {
      refreshInFlight = null;
    });
  }

  return refreshInFlight;
}

export async function refreshSession() {
  return requestRefresh();
}

export async function apiJson<T>(path: string, options: RequestInit = {}, body?: JsonBody): Promise<T> {
  const makeHeaders = () => {
    const headers = new Headers(options.headers || {});
    if (body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (accessToken && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }
    return headers;
  };

  console.log('[API] Request:', { method: options.method || 'GET', path, body });

  try {
    let response = await fetchWithBody(path, {
      ...options,
      headers: makeHeaders(),
    }, body);

    let attemptedRefresh = false;
    if (response.status === 401 && !isAuthPath(path) && refreshToken) {
      attemptedRefresh = true;
      const refreshData = await requestRefresh();
      if (refreshData?.accessToken) {
        response = await fetchWithBody(path, {
          ...options,
          headers: makeHeaders(),
        }, body);
      }
    }

    console.log('[API] Response:', { status: response.status, ok: response.ok });

    if (!response.ok) {
      const message = await safeReadText(response);
      if (response.status === 401 && !isAuthPath(path) && attemptedRefresh) {
        authFailureHandler?.();
      }
      console.error('[API] Error:', { status: response.status, message });
      throw new Error(message || `Požiadavka zlyhala (${response.status})`);
    }

    const text = await response.text();
    const result = text ? (JSON.parse(text) as T) : (undefined as unknown as T);
    console.log('[API] Success:', result);
    return result;
  } catch (error) {
    console.error('[API] Fetch Error:', error);
    throw error;
  }
}

export async function login(email: string, password: string) {
  // Teacher web must request teacher-role login for shared email accounts.
  return apiJson<LoginResponse>('/auth/login', { method: 'POST' }, { email, password, role: 'teacher' });
}

export async function register(fullName: string, password: string, email: string, registrationCode: string) {
  return apiJson<{ message: string; userId?: number; role: 'student' | 'teacher' }>(
    '/auth/register',
    { method: 'POST' },
    { fullName, password, email, role: 'teacher', registrationCode }
  );
}

export const listCourses = () => apiJson<Course[]>('/courses');
export const getCourse = (id: string | number) => apiJson<Course>(`/courses/${id}`);
export const createCourse = (payload: CoursePayload) => apiJson<Course>('/courses', { method: 'POST' }, { ...payload, lessons: [] });
export const updateCourse = (id: string | number, payload: Partial<CoursePayload>) => apiJson<Course>(`/courses/${id}`, { method: 'PATCH' }, payload);
export const deleteCourse = (id: string | number) => apiJson<void>(`/courses/${id}`, { method: 'DELETE' });

export const listLessons = (courseId: string | number) => apiJson<Lesson[]>(`/courses/${courseId}/lessons`);
export const getLesson = (lessonId: string | number) => apiJson<Lesson>(`/lessons/${lessonId}`);
export const createLesson = (courseId: string | number, payload: LessonPayload) =>
  apiJson<Lesson>(`/courses/${courseId}/lessons`, { method: 'POST' }, payload);
export const updateLesson = (lessonId: string | number, payload: LessonPayload) =>
  apiJson<Lesson>(`/lessons/${lessonId}`, { method: 'PATCH' }, payload);
export const deleteLesson = (lessonId: string | number) => apiJson<void>(`/lessons/${lessonId}`, { method: 'DELETE' });

export async function uploadFile(file: File | Blob, fieldName = 'file') {
  const form = new FormData();
  form.append(fieldName, file);

  const res = await fetch(`${API_URL}/upload`, { method: 'POST', body: form });
  if (!res.ok) {
    const message = await safeReadText(res);
    throw new Error(message || 'Nahrávanie zlyhalo');
  }
  return (await res.json()) as UploadResult;
}

async function safeReadText(res: Response) {
  try {
    return await res.text();
  } catch (err) {
    return '';
  }
}
