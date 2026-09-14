import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTermIdToInternships1760000000007 implements MigrationInterface {
  name = 'AddTermIdToInternships1760000000007';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS term_id uuid NULL REFERENCES academic_calendars(id) ON DELETE SET NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_internships_term_id ON internships(term_id)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_internships_term_id`);
    await queryRunner.query(`ALTER TABLE internships DROP COLUMN IF EXISTS term_id`);
  }
}
