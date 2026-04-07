import { Course } from 'src/types/Course';
import {
  createCourse as apiCreateCourse,
  createLesson as apiCreateLesson,
  deleteCourse as apiDeleteCourse,
  deleteLesson as apiDeleteLesson,
  getCourse as apiGetCourse,
  listCourses as apiListCourses,
  login as apiLogin,
  updateCourse as apiUpdateCourse,
  updateLesson as apiUpdateLesson,
} from 'src/services/api';

export type Role = 'student' | 'teacher';


let role: Role = 'student';

export const getRole = () => role;
export const setRole = (r: Role) => (role = r);

export const listCourses = async () => {
  return apiListCourses();
};
export const getCourse = async (id: string) => {
  try {
    return await apiGetCourse(id);
  } catch (_err) {
    return null;
  }
};

export const addCourse = async (course: Omit<Course, 'id'>) => {
  return apiCreateCourse(course);
};

export const updateCourse = async (id: string, patch: Partial<Omit<Course, 'id'>>) => {
  return apiUpdateCourse(id, patch);
};

export const removeCourse = async (id: string) => {
  await apiDeleteCourse(id);
};

// Lessons
export const addLesson = async (courseId: string | number, lesson: { title: string; content: string; attachment_url?: string | null }) => {
  try {
    const data = await apiCreateLesson(courseId, lesson);
    console.log('[Courses] Lesson added:', data);
    return data;
  } catch (err) {
    console.error('[Courses] addLesson error:', err);
    throw err;
  }
};

export const updateLesson = async (id: string | number, patch: any) => {
  try {
    return apiUpdateLesson(id, patch);
  } catch (err) {
    console.error('[Courses] updateLesson error:', err);
    throw err;
  }
};

export const deleteLesson = async (id: string | number) => {
  try {
    await apiDeleteLesson(id);
    console.log('[Courses] Lesson deleted');
  } catch (err) {
    console.error('[Courses] deleteLesson error:', err);
    throw err;
  }
};

export const login = async (email: string, password: string) => {
  const data = await apiLogin(email, password);
  setRole(data.role);
  return data;
};
