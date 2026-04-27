import { Course } from 'src/types/Course';
import { Lesson } from 'src/types/Module';
import { logFail, logSuccess } from 'src/utils/actionLogger';
import { getCurrentLanguage, getLocalizedText } from 'src/store/LanguageContext';
import Constants from 'expo-constants';

const FALLBACK_API_URL = 'https://bp-nazarii-reshetar.onrender.com';

function resolveApiUrl() {
  const expoApiUrl = Constants.expoConfig?.extra?.apiUrl;
  const manifestApiUrl = (Constants as any).manifest?.extra?.apiUrl;
  return (
    expoApiUrl ||
    manifestApiUrl ||
    process.env.EXPO_PUBLIC_API_URL ||
    FALLBACK_API_URL
  );
}

const API_URL = resolveApiUrl();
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
  const method = (options.method || 'GET').toUpperCase();
  const action = `${method} ${path}`;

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

    if (!response.ok) {
      const message = await safeReadText(response);
      if (response.status === 401 && !isAuthPath(path) && attemptedRefresh) {
        authFailureHandler?.();
      }
      logFail(action);
      throw new Error(message || `${getLocalizedText(getCurrentLanguage(), 'apiRequestFailed')} (${response.status})`);
    }

    const text = await response.text();
    logSuccess(action);
    
    // 🔍 Enhanced diagnostics for quiz loading
    if (path.includes('/quizzes/') && !path.includes('/attempts') && method === 'GET') {
      try {
        const parsed = text ? (JSON.parse(text) as T) : (undefined as unknown as T);
        const quizData = parsed as any;
        console.log(`🔍 API RESPONSE [${path}]: status=${response.status}`);
        console.log(`  - quiz.id: ${quizData?.id}`);
        console.log(`  - quiz.title: ${quizData?.title}`);
        console.log(`  - quiz.questions: ${Array.isArray(quizData?.questions) ? quizData.questions.length : 'NOT_ARRAY'}`);
        console.log(`  - quiz.tiles: ${Array.isArray(quizData?.tiles) ? quizData.tiles.length : 'NOT_ARRAY'}`);
        if (Array.isArray(quizData?.tiles) && quizData.tiles.length > 0) {
          console.log(`  - tile types: ${quizData.tiles.map((t: any) => t.type).join(', ')}`);
          console.log(`  - first tile: id=${quizData.tiles[0].id}, type=${quizData.tiles[0].type}, has_question_id=${!!quizData.tiles[0].question_id}`);
        }
        return parsed;
      } catch (e) {
        console.log(`🔍 API RESPONSE [${path}]: Failed to parse or log (${(e as Error).message})`);
      }
    }
    
    return text ? (JSON.parse(text) as T) : (undefined as unknown as T);
  } catch (error) {
    logFail(action);
    throw error;
  }
}

export async function login(email: string, password: string, role?: 'student' | 'teacher') {
  return apiJson<LoginResponse>('/auth/login', { method: 'POST' }, { email, password, role });
}

export async function register(password: string, email: string, fullName: string) {
  return apiJson<{ message: string; userId?: number; role: 'student' | 'teacher' }>(
    '/auth/register',
    { method: 'POST' },
    { password, email, fullName }
  );
}

export const updateProfileFullName = (fullName: string) =>
  apiJson<{ success: boolean; fullName: string }>('/auth/profile', { method: 'PATCH' }, { fullName });

export const listCourses = () => apiJson<Course[]>('/courses');
export const getCourses = listCourses; // Alias for student screens
export const getEnrolledCourses = (userId: number) => apiJson<Course[]>(`/enrollments/user/${userId}`);
export const isEnrolled = (userId: number, courseId: string | number) => 
  apiJson<{ enrolled: boolean }>(`/enrollments/user/${userId}/${courseId}`);
export const enrollCourse = (userId: number, courseId: string | number, password?: string) =>
  apiJson<any>('/enrollments', { method: 'POST' }, { userId, courseId, password });
export const leaveCourse = (courseId: string | number) =>
  apiJson<void>(`/enrollments/${courseId}`, { method: 'DELETE' });
export const verifyCoursePassword = (courseId: string | number, password: string, userId?: number) =>
  apiJson<{ valid: boolean; accessGranted?: boolean }>(
    '/verify-password',
    { method: 'POST' },
    { courseId, password, userId }
  );

// userId-based variants (prefer these)
export const isEnrolledByUserId = isEnrolled;
export const enrollCourseByUserId = enrollCourse;
export const getCourse = (id: string | number, userId?: number) => {
  const query = userId ? `?userId=${encodeURIComponent(String(userId))}` : '';
  return apiJson<Course>(`/courses/${id}${query}`);
};
export const createCourse = (payload: CoursePayload) => apiJson<Course>('/courses', { method: 'POST' }, { ...payload, lessons: [] });
export const updateCourse = (id: string | number, payload: CoursePayload) => apiJson<Course>(`/courses/${id}`, { method: 'PATCH' }, payload);
export const deleteCourse = (id: string | number) => apiJson<void>(`/courses/${id}`, { method: 'DELETE' });

export const listLessons = (courseId: string | number) => apiJson<Lesson[]>(`/courses/${courseId}/lessons`);
export const getLesson = (lessonId: string | number) => apiJson<Lesson>(`/lessons/${lessonId}`);
export const createLesson = (courseId: string | number, payload: LessonPayload) =>
  apiJson<Lesson>(`/courses/${courseId}/lessons`, { method: 'POST' }, payload);
export const updateLesson = (lessonId: string | number, payload: LessonPayload) =>
  apiJson<Lesson>(`/lessons/${lessonId}`, { method: 'PATCH' }, payload);
export const deleteLesson = (lessonId: string | number) => apiJson<void>(`/lessons/${lessonId}`, { method: 'DELETE' });
export const markLessonCompleted = (lessonId: string | number, userId: number) =>
  apiJson<any>(`/lessons/${lessonId}/completions`, { method: 'POST' }, { userId });

// userId-based variant (prefer this)
export const markLessonCompletedByUserId = markLessonCompleted;

export async function uploadFile(file: File | Blob, fieldName = 'file') {
  const form = new FormData();
  form.append(fieldName, file);

  try {
    const res = await fetch(`${API_URL}/upload`, { method: 'POST', body: form });
    if (!res.ok) {
      const message = await safeReadText(res);
      logFail('POST /upload');
      throw new Error(message || getLocalizedText(getCurrentLanguage(), 'apiUploadFailed'));
    }
    logSuccess('POST /upload');
    return (await res.json()) as UploadResult;
  } catch (error) {
    logFail('POST /upload');
    throw error;
  }
}

async function safeReadText(res: Response) {
  try {
    return await res.text();
  } catch (err) {
    return '';
  }
}
