import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddStudentPortalSchema1760000000003 implements MigrationInterface {
  name = 'AddStudentPortalSchema1760000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Columns on internships
    await queryRunner.query(
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS is_remote boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS scope text[] NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS scope_other_note text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS employer_token_status_cache text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS academic_note text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS academic_finalized_at timestamptz NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS supervisor jsonb NULL`,
    );

    // 2. Columns on daily_logs
    await queryRunner.query(
      `ALTER TABLE daily_logs ADD COLUMN IF NOT EXISTS attachment_storage_key text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE daily_logs ADD COLUMN IF NOT EXISTS revision_flagged boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE daily_logs ADD COLUMN IF NOT EXISTS revision_note text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE daily_logs ADD COLUMN IF NOT EXISTS department text NULL`,
    );

    // 3. Columns on companies
    await queryRunner.query(
      `ALTER TABLE companies ADD COLUMN IF NOT EXISTS created_by_student_id uuid NULL REFERENCES users(id) ON DELETE SET NULL`,
    );

    // 4. Columns on users
    await queryRunner.query(
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS phone varchar(30) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS address text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS tc_kimlik varchar(11) NULL`,
    );

    // 5. Columns on notification_outbox
    await queryRunner.query(
      `ALTER TABLE notification_outbox ADD COLUMN IF NOT EXISTS read_at timestamptz NULL`,
    );

    // 6. Indexes
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_internships_student_created ON internships(student_id, created_at DESC)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_daily_logs_internship_revision ON daily_logs(internship_id, revision_flagged)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_companies_verified_city ON companies(is_verified, city)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_companies_verified_city`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_daily_logs_internship_revision`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_internships_student_created`);

    await queryRunner.query(`ALTER TABLE notification_outbox DROP COLUMN IF EXISTS read_at`);

    await queryRunner.query(`ALTER TABLE users DROP COLUMN IF EXISTS tc_kimlik`);
    await queryRunner.query(`ALTER TABLE users DROP COLUMN IF EXISTS address`);
    await queryRunner.query(`ALTER TABLE users DROP COLUMN IF EXISTS phone`);

    await queryRunner.query(`ALTER TABLE companies DROP COLUMN IF EXISTS created_by_student_id`);

    await queryRunner.query(`ALTER TABLE daily_logs DROP COLUMN IF EXISTS department`);
    await queryRunner.query(`ALTER TABLE daily_logs DROP COLUMN IF EXISTS revision_note`);
    await queryRunner.query(`ALTER TABLE daily_logs DROP COLUMN IF EXISTS revision_flagged`);
    await queryRunner.query(`ALTER TABLE daily_logs DROP COLUMN IF EXISTS attachment_storage_key`);

    await queryRunner.query(`ALTER TABLE internships DROP COLUMN IF EXISTS supervisor`);
    await queryRunner.query(`ALTER TABLE internships DROP COLUMN IF EXISTS academic_note`);
    await queryRunner.query(`ALTER TABLE internships DROP COLUMN IF EXISTS employer_token_status_cache`);
    await queryRunner.query(`ALTER TABLE internships DROP COLUMN IF EXISTS scope_other_note`);
    await queryRunner.query(`ALTER TABLE internships DROP COLUMN IF EXISTS scope`);
    await queryRunner.query(`ALTER TABLE internships DROP COLUMN IF EXISTS is_remote`);
  }
}
