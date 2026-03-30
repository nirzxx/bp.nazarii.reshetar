import { Course } from 'src/types/Course';
import { Lesson } from 'src/types/Module';
import { logFail, logSuccess } from 'src/utils/actionLogger';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

export type LoginResponse = {
  role: 'student' | 'teacher';
  userId?: number;
  email?: string;
  fullName?: string;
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

export async function apiJson<T>(path: string, options: RequestInit = {}, body?: JsonBody): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const action = `${method} ${path}`;

  try {
    const headers = new Headers(options.headers || {});
    if (body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      body: body ? JSON.stringify(body) : options.body,
    });

    if (!response.ok) {
      const message = await safeReadText(response);
      logFail(action);
      throw new Error(message || `Request failed (${response.status})`);
    }

    const text = await response.text();
    logSuccess(action);
    return text ? (JSON.parse(text) as T) : (undefined as unknown as T);
  } catch (error) {
    logFail(action);
    throw error;
  }
}

export async function login(email: string, password: string) {
  return apiJson<LoginResponse>('/auth/login', { method: 'POST' }, { email, password });
}

export const listCourses = () => apiJson<Course[]>('/courses');
export const getCourses = listCourses; // Alias for student screens
export const getEnrolledCourses = (userId: number) => apiJson<Course[]>(`/enrollments/user/${userId}`);
export const isEnrolled = (userId: number, courseId: string | number) => 
  apiJson<{ enrolled: boolean }>(`/enrollments/user/${userId}/${courseId}`);
export const enrollCourse = (userId: number, courseId: string | number, password?: string) =>
  apiJson<any>('/enrollments', { method: 'POST' }, { userId, courseId, password });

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
      throw new Error(message || 'Upload failed');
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
