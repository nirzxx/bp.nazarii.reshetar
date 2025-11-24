import { Controller,Get,Param,Post,UploadedFile,UseInterceptors,Body,} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';

import { Express } from 'express';

const prisma = new PrismaClient();

@Controller('attachments')
export class AttachmentsController {
  @Post('upload')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads',
      filename: (req, file, cb) => {
        const filename = `${Date.now()}-${file.originalname}`;
        cb(null, filename);
      }
    }),
    limits: { fileSize: 50 * 1024 * 1024 }
  }))
  async upload(
    @UploadedFile() file: any, 
    @Body() body: { moduleId: number }
  ) {
    
    const type = file.mimetype.startsWith('video')
      ? 'video'
      : file.mimetype === 'application/pdf'
      ? 'pdf'
      : 'other';
    const url = `/uploads/${file.filename}`;
    const attachment = await prisma.attachment.create({
      data: {
        filename: file.originalname,
        url,
        type,
        moduleId: Number(body.moduleId)
      }
    });
    return { ...attachment, url };
  }
  @Get('by-module/:moduleId')
  async getByModule(@Param('moduleId') moduleId: string) {
    return prisma.attachment.findMany({ where: { moduleId: Number(moduleId) } });
  }
}

