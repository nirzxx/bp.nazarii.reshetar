import { Controller, Get, Post, Body, Param, Req, UseGuards } from '@nestjs/common';
import { ModulesService } from './modules.service';
import { RoleGuard } from '../auth/role.guard';

@Controller('modules')
export class ModulesController {
  constructor(private modulesService: ModulesService) {}

  // Створити модуль — тільки TEACHER
  @Post()
  @UseGuards(new RoleGuard('TEACHER'))
  async create(@Body() body: { title: string; courseId: number }) {
    return this.modulesService.create(body.title, body.courseId);
  }

  // Отримати всі модулі певного курсу (наприклад, для студента або вчителя)
  @Get(':courseId')
  async getModules(@Param('courseId') courseId: string) {
    return this.modulesService.getModulesByCourse(Number(courseId));
  }
}
