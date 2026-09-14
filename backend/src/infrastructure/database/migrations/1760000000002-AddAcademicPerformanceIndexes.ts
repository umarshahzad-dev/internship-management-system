import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAcademicPerformanceIndexes1760000000002 implements MigrationInterface {
  name = 'AddAcademicPerformanceIndexes1760000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Ensure consumed_at column on employer_tokens
    await queryRunner.query(
      `ALTER TABLE employer_tokens ADD COLUMN IF NOT EXISTS consumed_at timestamptz NULL`,
    );
    await queryRunner.query(
      `UPDATE employer_tokens SET consumed_at = used_at WHERE used_at IS NOT NULL AND consumed_at IS NULL`,
    );

    // 2. Indexes on internships
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_internships_department_status ON internships(department_id, status)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_internships_department_student ON internships(department_id, student_id)`,
    );

    // 3. Partial active token index on employer_tokens
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_employer_tokens_internship_active ON employer_tokens(internship_id, expires_at) WHERE consumed_at IS NULL`,
    );

    // 4. Index on daily_logs
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_daily_logs_internship_date ON daily_logs(internship_id, log_date)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_daily_logs_internship_date`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_employer_tokens_internship_active`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_internships_department_student`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_internships_department_status`);
    await queryRunner.query(`ALTER TABLE employer_tokens DROP COLUMN IF EXISTS consumed_at`);
  }
}
