import 'reflect-metadata';
import { join } from 'path';
import { DataSource } from 'typeorm';
import { DATABASE_MIGRATIONS } from './migrations';

const password = process.env.DB_PASSWORD;
if (process.env.NODE_ENV === 'production' && (!password || !password.trim())) {
  throw new Error('DB_PASSWORD must be set in production');
}

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  username: process.env.DB_USER || 'postgres',
  password: password || 'postgres',
  database: process.env.DB_NAME || 'imas',
  entities: [join(__dirname, 'entities', '*.entity{.ts,.js}')],
  migrations: DATABASE_MIGRATIONS,
  synchronize: false,
});
