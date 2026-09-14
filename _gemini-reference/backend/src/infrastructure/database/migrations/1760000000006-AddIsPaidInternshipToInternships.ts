import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddIsPaidInternshipToInternships1760000000006 implements MigrationInterface {
  name = 'AddIsPaidInternshipToInternships1760000000006';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS is_paid_internship boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE internships DROP COLUMN IF EXISTS is_paid_internship`,
    );
  }
}
