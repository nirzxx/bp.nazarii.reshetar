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
  return apiUpdateCourse(id, patch as any);
};

export const removeCourse = async (id: string) => {
  await apiDeleteCourse(id);
};

// Lessons
export const addLesson = async (courseId: string | number, lesson: { title: string; content: string; attachment_url?: string | null }) => {
  return apiCreateLesson(courseId, lesson);
};

export const updateLesson = async (id: string | number, patch: any) => {
  return apiUpdateLesson(id, patch);
};

export const deleteLesson = async (id: string | number) => {
  await apiDeleteLesson(id);
};

export const login = async (email: string, password: string) => {
  const data = await apiLogin(email, password);
  setRole(data.role);
  return data;
};
