import { Injectable, ConflictException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

@Injectable()
export class CoursesService {

  // Отримати ВСІ доступні курси (кнопка "Завантажити курси")
  async getAll() {
    return prisma.course.findMany({
      include: {
        creator: { select: { id: true, name: true } },
        modules: true,
        enrollments: true
      }
    });
  }

  // Створити курс (POST /courses)
  async create(title: string, creatorId: number) {
    return prisma.course.create({
      data: { title, creatorId }
    });
  }

  // Записати студента на курс (POST /courses/:id/enroll)
  async enroll(courseId: number, userId: number) {
    // Перевірка чи існує курс
    const course = await prisma.course.findUnique({
      where: { id: courseId }
    });

    if (!course) {
      throw new NotFoundException('Курс не знайдено');
    }

    // Перевірка чи студент вже записаний
    const existingEnrollment = await prisma.courseEnrollment.findFirst({
      where: {
        userId: userId,
        courseId: courseId
      }
    });

    if (existingEnrollment) {
      throw new ConflictException('Ви вже записані на цей курс');
    }

    // Створення нового запису
    return prisma.courseEnrollment.create({
      data: { userId, courseId },
      include: {
        course: true
      }
    });
  }

  // Список курсів для студента (GET /courses/my)
async getStudentCourses(userId: number) {
  console.log('getStudentCourses - userId:', userId);  // 👈 ДОДАЙ ЛОГ
  
  const enrollments = await prisma.courseEnrollment.findMany({
    where: { userId },
    include: { 
      course: {
        include: {
          modules: true,
          creator: { select: { id: true, name: true } }
        }
      }
    }
  });
  
  console.log('Found enrollments:', enrollments.length);  // 👈 ДОДАЙ ЛОГ
  return enrollments;
}


  // Список курсів, створених вчителем (GET /courses/created)
  async getTeacherCourses(userId: number) {
    return prisma.course.findMany({
      where: { creatorId: userId },
      include: { 
        modules: true,
        enrollments: true
      }
    });
  }

  // Видалити курс (DELETE /courses/:id)
  async deleteCourse(courseId: number, userId: number) {
    // Крок 1: Перевірити, чи існує курс
    const course = await prisma.course.findUnique({
      where: { id: courseId }
    });

    if (!course) {
      throw new NotFoundException('Курс не знайдено');
    }

    // Крок 2: Перевірити, чи це власний курс
    if (course.creatorId !== userId) {
      throw new ForbiddenException('Це не ваш курс. Ви не можете його видалити.');
    }

    // Крок 3: Видалити всі записи студентів на цей курс
    await prisma.courseEnrollment.deleteMany({
      where: { courseId: courseId }
    });

    // Крок 4: Видалити всі модулі курсу
    await prisma.module.deleteMany({
      where: { courseId: courseId }
    });

    // Крок 5: Видалити сам курс
    const deletedCourse = await prisma.course.delete({
      where: { id: courseId }
    });

    console.log('Course deleted:', deletedCourse);
    return { message: 'Курс успішно видалено', course: deletedCourse };
  }

}
