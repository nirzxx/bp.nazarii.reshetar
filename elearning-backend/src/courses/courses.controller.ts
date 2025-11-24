import { Controller, Get, Post, Body, Param, Req, UseGuards, Delete} from '@nestjs/common';
import { CoursesService } from './courses.service';
import { RoleGuard } from '../auth/role.guard';

@Controller('courses')
export class CoursesController {

  constructor(private coursesService: CoursesService) {}

  // ⚠️ СПЕЦИФІЧНІ МАРШРУТИ ПЕРШИМИ!
  
  // Список курсів для студента (GET /courses/my)
  @Get('my')
  @UseGuards(new RoleGuard('STUDENT'))
  async myCourses(@Req() req) {
    console.log('=== GET /courses/my ===');
    console.log('User from request:', req.user);
    return this.coursesService.getStudentCourses(req.user.userId);
  }

  // Список курсів, створених вчителем (GET /courses/created)
  @Get('created')
  @UseGuards(new RoleGuard('TEACHER'))
  async createdCourses(@Req() req) {
    console.log('=== GET /courses/created ===');
    console.log('User from request:', req.user);
    return this.coursesService.getTeacherCourses(req.user.userId);
  }

  // ⚠️ ЗАГАЛЬНІ МАРШРУТИ ПОТІМ

  // Список всіх курсів (GET /courses)
  @Get()
  async getAll() {
    return this.coursesService.getAll();
  }

  // Створити курс (POST /courses) — тільки TEACHER
  @Post()
  @UseGuards(new RoleGuard('TEACHER'))
  async create(@Body() body: { title: string }, @Req() req) {
    return this.coursesService.create(body.title, req.user.userId);
  }

  // Записати студента на курс (POST /courses/:id/enroll) — тільки STUDENT
  @Post(':id/enroll')
  @UseGuards(new RoleGuard('STUDENT'))
  async enroll(@Param('id') id: string, @Req() req) {
    return this.coursesService.enroll(Number(id), req.user.userId);
  }
  
   // Видалити курс (DELETE /courses/:id) — тільки TEACHER
  @Delete(':id')
  @UseGuards(new RoleGuard('TEACHER'))
  async deleteCourse(@Param('id') id: string, @Req() req) {
    console.log('=== DELETE /courses/:id ===');
    console.log('Deleting course:', id, 'by user:', req.user.userId);
    return this.coursesService.deleteCourse(Number(id), req.user.userId);
  }

}
