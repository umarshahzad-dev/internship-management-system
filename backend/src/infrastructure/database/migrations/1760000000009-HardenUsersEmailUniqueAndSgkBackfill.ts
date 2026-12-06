import { MigrationInterface, QueryRunner } from 'typeorm';

export class HardenUsersEmailUniqueAndSgkBackfill1760000000009
  implements MigrationInterface
{
  name = 'HardenUsersEmailUniqueAndSgkBackfill1760000000009';

  async up(queryRunner: QueryRunner): Promise<void> {
    const ownTx = !queryRunner.isTransactionActive;
    if (ownTx) {
      await queryRunner.startTransaction();
    }

    try {
      const duplicates = (await queryRunner.query(`
        SELECT LOWER(email) AS normalized_email, COUNT(*)::int AS cnt
        FROM users
        GROUP BY LOWER(email)
        HAVING COUNT(*) > 1
        LIMIT 5;
      `)) as Array<{ normalized_email: string; cnt: number }>;

      if (duplicates.length > 0) {
        const list = duplicates.map((d) => `${d.normalized_email} (${d.cnt})`).join(', ');
        throw new Error(
          `Cannot enforce case-insensitive unique users.email index; resolve duplicate emails manually first: ${list}`,
        );
      }

      await queryRunner.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS "UQ_users_email_lower"
        ON "users" (LOWER("email"));
      `);

      // Non-destructive backfill for approved internships missing an sgk_tracking row
      // (replaces the removed read-side auto-heal INSERT in SgkTrackingRepository).
      await queryRunner.query(`
        INSERT INTO sgk_tracking (id, internship_id, status, created_at, updated_at)
        SELECT gen_random_uuid(), i.id, 'PENDING', NOW(), NOW()
        FROM internships i
        WHERE i.status IN (
          'APPROVED_PENDING_SGK',
          'ONGOING',
          'COMPLETED',
          'PENDING_EVALUATION',
          'EVALUATION',
          'GRADED'
        )
          AND NOT EXISTS (
            SELECT 1 FROM sgk_tracking s WHERE s.internship_id = i.id
          )
        ON CONFLICT (internship_id) DO NOTHING;
      `);

      if (ownTx) {
        await queryRunner.commitTransaction();
      }
    } catch (error) {
      if (ownTx) {
        await queryRunner.rollbackTransaction();
      }
      throw error;
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_users_email_lower";`);
  }
}
