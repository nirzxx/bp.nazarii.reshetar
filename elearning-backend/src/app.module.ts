import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';

import { AuthModule } from './auth/auth.module';
import { CoursesModule } from './courses/courses.module';
import { ModulesModule } from './modules/modules.module';
import { AttachmentsController } from './attachments/attachments.controller';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'), // абсолютний шлях ВІД кореня, а не від dist
      serveRoot: '/uploads',
    }),
    AuthModule,
    CoursesModule,
    ModulesModule,
  ],
  controllers: [AttachmentsController],
})
export class AppModule {}
