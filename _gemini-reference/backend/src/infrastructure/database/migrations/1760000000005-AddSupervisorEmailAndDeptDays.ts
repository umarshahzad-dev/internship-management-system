import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSupervisorEmailAndDeptDays1760000000005 implements MigrationInterface {
  name = 'AddSupervisorEmailAndDeptDays1760000000005';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS supervisor_email character varying(255) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE departments ADD COLUMN IF NOT EXISTS min_internship_days integer NOT NULL DEFAULT 20`,
    );
    await queryRunner.query(
      `ALTER TABLE departments ADD COLUMN IF NOT EXISTS max_internship_days integer NOT NULL DEFAULT 60`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE departments DROP COLUMN IF EXISTS max_internship_days`,
    );
    await queryRunner.query(
      `ALTER TABLE departments DROP COLUMN IF EXISTS min_internship_days`,
    );
    await queryRunner.query(
      `ALTER TABLE internships DROP COLUMN IF EXISTS supervisor_email`,
    );
  }
}
