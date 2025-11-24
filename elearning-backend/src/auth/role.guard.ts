import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class RoleGuard implements CanActivate {
  constructor(private requiredRole: string) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'];

    if (!authHeader) {
      console.error('No authorization header');
      throw new UnauthorizedException('No token');
    }

    const token = authHeader.replace('Bearer ', '');
    let user;

    try {
      user = jwt.verify(token, process.env.JWT_SECRET || 'secret') as any;
      console.log('Decoded token:', user);  
      console.log('Required role:', this.requiredRole);  
      console.log('User role:', user.role); 
    } catch (error) {
      console.error('Token verification failed:', error);
      throw new UnauthorizedException('Invalid token');
    }

    // Перевірка ролі (без урахування регістру)
    if (user.role?.toUpperCase() !== this.requiredRole?.toUpperCase()) {
      console.error(`Role mismatch: ${user.role} !== ${this.requiredRole}`);
      throw new ForbiddenException('Access denied');
    }

    request.user = user;  // Передаємо весь объект користувача
    console.log('Guard passed, user:', request.user);  
    
    return true;
  }
}
