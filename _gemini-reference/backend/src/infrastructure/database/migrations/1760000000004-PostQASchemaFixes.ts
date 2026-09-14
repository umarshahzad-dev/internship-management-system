import { MigrationInterface, QueryRunner } from 'typeorm';

export class PostQASchemaFixes1760000000004 implements MigrationInterface {
  name = 'PostQASchemaFixes1760000000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE notification_outbox ADD COLUMN IF NOT EXISTS recipient_user_id uuid NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE notification_outbox ADD COLUMN IF NOT EXISTS link_route text NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE notification_outbox DROP COLUMN IF EXISTS link_route`,
    );
    await queryRunner.query(
      `ALTER TABLE notification_outbox DROP COLUMN IF EXISTS recipient_user_id`,
    );
    await queryRunner.query(
      `ALTER TABLE users DROP COLUMN IF EXISTS must_change_password`,
    );
  }
}
