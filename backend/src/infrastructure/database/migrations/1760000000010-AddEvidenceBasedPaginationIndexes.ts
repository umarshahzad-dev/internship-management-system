import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddEvidenceBasedPaginationIndexes1760000000010
  implements MigrationInterface
{
  name = 'AddEvidenceBasedPaginationIndexes1760000000010';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_users_department_role_lastname ON users (department_id, role, last_name ASC, id ASC)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_internships_department_created_id ON internships (department_id, created_at DESC, id DESC)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS idx_internships_department_created_id`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS idx_users_department_role_lastname`,
    );
  }
}
