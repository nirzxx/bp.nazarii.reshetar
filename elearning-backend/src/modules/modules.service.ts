import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

@Injectable()
export class ModulesService {
  // Створити модуль
  async create(title: string, courseId: number) {
    return prisma.module.create({
      data: { title, courseId }
    });
  }

  // Отримати всі модулі курсу
  async getModulesByCourse(courseId: number) {
    return prisma.module.findMany({
      where: { courseId }
    });
  }
}
