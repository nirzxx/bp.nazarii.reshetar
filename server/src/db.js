import pg from 'pg';
import dotenv from 'dotenv';
import { initDb as initSchemaDb } from './schema.js';
import { createUserRepository } from './repositories/users.js';
import { createCourseRepository } from './repositories/courses.js';
import { createQuizRepository } from './repositories/quizzes.js';

dotenv.config();

// Set client encoding to UTF-8
process.env.PGCLIENTENCODING = 'UTF8';

const pool = new pg.Pool({ 
  connectionString: process.env.DATABASE_URL,
  application_name: 'tech-elearn',
  statement_timeout: 30000
});

const userRepository = createUserRepository(pool);
const courseRepository = createCourseRepository(pool, userRepository);
const quizRepository = createQuizRepository(pool);

// Set UTF-8 for all connections
pool.on('connect', (client) => {
  client.query('SET client_encoding = UTF8');
});

export async function initDb() {
  return initSchemaDb(pool);
}

export const db = {
  ...userRepository,
  ...courseRepository,
  ...quizRepository,
}
