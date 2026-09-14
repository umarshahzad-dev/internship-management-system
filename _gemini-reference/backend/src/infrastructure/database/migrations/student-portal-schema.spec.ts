import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { DataSource } from 'typeorm';
import { AddStudentPortalSchema1760000000003 } from './1760000000003-AddStudentPortalSchema';

describe('Migration: AddStudentPortalSchema1760000000003 Reversibility', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'postgres',
      host: process.env.DB_HOST || 'db',
      port: Number(process.env.DB_PORT) || 5432,
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'secure_postgres_password',
      database: process.env.DB_NAME || 'imas',
    });
    await dataSource.initialize();
  });

  afterAll(async () => {
    if (dataSource && dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('should run up -> down -> up cleanly without errors', async () => {
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    const migration = new AddStudentPortalSchema1760000000003();

    try {
      // 1. Run UP
      await migration.up(queryRunner);

      // Verify columns exist after UP
      const checkUp = await queryRunner.query(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_name = 'internships' AND column_name IN ('is_remote', 'scope', 'supervisor')
      `);
      expect(checkUp.length).toBe(3);

      // 2. Run DOWN
      await migration.down(queryRunner);

      // Verify columns removed after DOWN
      const checkDown = await queryRunner.query(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_name = 'internships' AND column_name IN ('is_remote', 'scope', 'supervisor')
      `);
      expect(checkDown.length).toBe(0);

      // 3. Run UP again
      await migration.up(queryRunner);

      const checkUpAgain = await queryRunner.query(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_name = 'internships' AND column_name IN ('is_remote', 'scope', 'supervisor')
      `);
      expect(checkUpAgain.length).toBe(3);
    } finally {
      await queryRunner.release();
    }
  });
});
