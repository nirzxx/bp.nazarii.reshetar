import { Course } from 'src/types/Course';
import { getCurrentLanguage, getLocalizedText } from './LanguageContext';
import { logFail, logSuccess } from 'src/utils/actionLogger';

export type Role = 'student' | 'teacher';


let role: Role = 'student';

export const getRole = () => role;
export const setRole = (r: Role) => (role = r);

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

export const listCourses = async () => {
  try {
    const res = await fetch(`${API_URL}/courses`);
    if (!res.ok) {
      logFail('LIST_COURSES');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('LIST_COURSES');
    return res.json();
  } catch (error) {
    logFail('LIST_COURSES');
    throw error;
  }
};
export const getCourse = async (id: string) => {
  try {
    const res = await fetch(`${API_URL}/courses/${id}`);
    if (!res.ok) {
      logFail('GET_COURSE');
      return null;
    }
    logSuccess('GET_COURSE');
    return res.json();
  } catch (error) {
    logFail('GET_COURSE');
    throw error;
  }
};

export const addCourse = async (course: Omit<Course, 'id'>) => {
  try {
    const res = await fetch(`${API_URL}/courses`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(course) });
    if (!res.ok) {
      logFail('ADD_COURSE');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('ADD_COURSE');
    return res.json();
  } catch (error) {
    logFail('ADD_COURSE');
    throw error;
  }
};

export const updateCourse = async (id: string, patch: Partial<Omit<Course, 'id'>>) => {
  try {
    const res = await fetch(`${API_URL}/courses/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
    if (!res.ok) {
      logFail('UPDATE_COURSE');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('UPDATE_COURSE');
    return res.json();
  } catch (error) {
    logFail('UPDATE_COURSE');
    throw error;
  }
};

export const removeCourse = async (id: string) => {
  try {
    const res = await fetch(`${API_URL}/courses/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      logFail('REMOVE_COURSE');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('REMOVE_COURSE');
  } catch (error) {
    logFail('REMOVE_COURSE');
    throw error;
  }
};

// Lessons
export const addLesson = async (courseId: string | number, lesson: { title: string; content: string; attachment_url?: string | null }) => {
  try {
    const res = await fetch(`${API_URL}/courses/${courseId}/lessons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lesson)
    });
    if (!res.ok) {
      const error = await res.text();
      logFail('ADD_LESSON');
      throw new Error(`HTTP ${res.status}: ${error}`);
    }
    const data = await res.json();
    logSuccess('ADD_LESSON');
    return data;
  } catch (err) {
    logFail('ADD_LESSON');
    throw err;
  }
};

export const updateLesson = async (id: string | number, patch: any) => {
  try {
    const res = await fetch(`${API_URL}/lessons/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch)
    });
    if (!res.ok) {
      logFail('UPDATE_LESSON');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('UPDATE_LESSON');
    return res.json();
  } catch (err) {
    logFail('UPDATE_LESSON');
    throw err;
  }
};

export const deleteLesson = async (id: string | number) => {
  try {
    const res = await fetch(`${API_URL}/lessons/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      logFail('DELETE_LESSON');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('DELETE_LESSON');
  } catch (err) {
    logFail('DELETE_LESSON');
    throw err;
  }
};

export const login = async (email: string, password: string) => {
  try {
    const res = await fetch(`${API_URL}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    if (!res.ok) {
      logFail('LOGIN');
      throw new Error(getLocalizedText(getCurrentLanguage(), 'authInvalidCredentials'));
    }
    const data = await res.json();
    setRole(data.role);
    logSuccess('LOGIN');
    return data;
  } catch (error) {
    logFail('LOGIN');
    throw error;
  }
};
