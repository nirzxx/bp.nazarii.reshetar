import { Course } from 'src/types/Course';
import { Lesson } from 'src/types/Module';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

export type LoginResponse = {
  role: 'student' | 'teacher';
  email?: string | null;
  fullName?: string | null;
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
  const headers = new Headers(options.headers || {});
  if (body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      body: body ? JSON.stringify(body) : options.body,
    });

    if (!response.ok) {
      const message = await safeReadText(response);
      throw new Error(message || `Request failed (${response.status})`);
    }

    const text = await response.text();
    const result = text ? (JSON.parse(text) as T) : (undefined as unknown as T);
    return result;
  } catch (error) {
    throw error;
  }
}

export async function login(email: string, password: string) {
  return apiJson<LoginResponse>('/auth/login', { method: 'POST' }, { email, password });
}

export const listCourses = () => apiJson<Course[]>('/courses');
export const getCourses = listCourses; // Alias for student screens
export const getCourse = (id: string | number) => apiJson<Course>(`/courses/${id}`);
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

export async function uploadFile(file: File | Blob, fieldName = 'file') {
  const form = new FormData();
  form.append(fieldName, file);

  const res = await fetch(`${API_URL}/upload`, { method: 'POST', body: form });
  if (!res.ok) {
    const message = await safeReadText(res);
    throw new Error(message || 'Upload failed');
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
