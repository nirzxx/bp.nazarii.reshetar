import { Course } from 'src/types/Course';

export type Role = 'student' | 'teacher';


let role: Role = 'student';

export const getRole = () => role;
export const setRole = (r: Role) => (role = r);

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

export const listCourses = async () => {
  const res = await fetch(`${API_URL}/courses`);
  return res.json();
};
export const getCourse = async (id: string) => {
  const res = await fetch(`${API_URL}/courses/${id}`);
  if (!res.ok) return null;
  return res.json();
};

export const addCourse = async (course: Omit<Course, 'id'>) => {
  const res = await fetch(`${API_URL}/courses`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(course) });
  return res.json();
};

export const updateCourse = async (id: string, patch: Partial<Omit<Course, 'id'>>) => {
  const res = await fetch(`${API_URL}/courses/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
  return res.json();
};

export const removeCourse = async (id: string) => {
  await fetch(`${API_URL}/courses/${id}`, { method: 'DELETE' });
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
      console.error('❌ Error adding lesson:', res.status, error);
      throw new Error(`HTTP ${res.status}: ${error}`);
    }
    const data = await res.json();
    console.log('✅ Lesson added:', data);
    return data;
  } catch (err) {
    console.error('❌ addLesson error:', err);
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
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  } catch (err) {
    console.error('❌ updateLesson error:', err);
    throw err;
  }
};

export const deleteLesson = async (id: string | number) => {
  try {
    await fetch(`${API_URL}/lessons/${id}`, { method: 'DELETE' });
    console.log('✅ Lesson deleted');
  } catch (err) {
    console.error('❌ deleteLesson error:', err);
    throw err;
  }
};

export const login = async (username: string, password: string) => {
  const res = await fetch(`${API_URL}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
  if (!res.ok) throw new Error('Invalid credentials');
  const data = await res.json();
  setRole(data.role);
  return data;
};
