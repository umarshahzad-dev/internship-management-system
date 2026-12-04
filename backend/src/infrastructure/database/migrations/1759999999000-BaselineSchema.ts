import { MigrationInterface, QueryRunner } from 'typeorm';

export class BaselineSchema1759999999000 implements MigrationInterface {
  name = 'BaselineSchema1759999999000';

  async up(queryRunner: QueryRunner): Promise<void> {
    const hasUsers = await queryRunner.hasTable('users');
    if (hasUsers) {
      return;
    }

    await queryRunner.connection.synchronize(false);
  }

  async down(_queryRunner: QueryRunner): Promise<void> {
    // Baseline schema is intentionally non-destructive on rollback.
  }
}
