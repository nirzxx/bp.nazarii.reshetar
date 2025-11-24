import { Injectable } from '@nestjs/common';
import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

@Injectable()
export class AuthService {
  async register(email: string, password: string, role: string, name?: string) {
    // Перевіряємо, чи існує користувач
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new Error('Email already taken');

    // Хешування пароля
    const hash = await bcrypt.hash(password, 10);

    // Створюємо юзера, конвертуємо роль у Prisma enum
    const user = await prisma.user.create({
      data: {
        email,
        password: hash,
        role: role as Role, // Ключовий момент!
        name
      },
    });

    return { id: user.id, email: user.email, role: user.role };
  }

  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !await bcrypt.compare(password, user.password)) {
      throw new Error('Invalid credentials');
    }

    // Створюємо JWT токен
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '2h' }
    );

    return { token, role: user.role };
  }
}
