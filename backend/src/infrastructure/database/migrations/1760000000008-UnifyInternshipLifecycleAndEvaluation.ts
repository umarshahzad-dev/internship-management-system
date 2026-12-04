import { MigrationInterface, QueryRunner } from 'typeorm';

export class UnifyInternshipLifecycleAndEvaluation1760000000008
  implements MigrationInterface
{
  name = 'UnifyInternshipLifecycleAndEvaluation1760000000008';

  async up(queryRunner: QueryRunner): Promise<void> {
    const ownTx = !queryRunner.isTransactionActive;
    if (ownTx) {
      await queryRunner.startTransaction();
    }

    try {
      // 1. Add non-destructive supersession tracking to employer_evaluations
      await queryRunner.query(`
        ALTER TABLE employer_evaluations
        ADD COLUMN IF NOT EXISTS superseded_at timestamptz NULL,
        ADD COLUMN IF NOT EXISTS superseded_by uuid NULL,
        ADD COLUMN IF NOT EXISTS superseded_reason text NULL;
      `);

      // Drop legacy full unique constraint on internship_id (named or auto-generated)
      await queryRunner.query(`
        ALTER TABLE employer_evaluations
        DROP CONSTRAINT IF EXISTS uq_employer_evaluation_internship;
      `);
      await queryRunner.query(`
        DO $$
        DECLARE c_name text;
        BEGIN
          FOR c_name IN
            SELECT con.conname
            FROM pg_constraint con
            JOIN pg_class rel ON rel.oid = con.conrelid
            JOIN pg_attribute att ON att.attrelid = rel.oid AND att.attnum = ANY(con.conkey)
            WHERE rel.relname = 'employer_evaluations'
              AND con.contype = 'u'
            GROUP BY con.conname
            HAVING array_agg(att.attname::text ORDER BY att.attname) = ARRAY['internship_id']
          LOOP
            EXECUTE format('ALTER TABLE employer_evaluations DROP CONSTRAINT %I', c_name);
          END LOOP;
        END $$;
      `);

      await queryRunner.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS uq_employer_evaluation_active_internship
        ON employer_evaluations(internship_id)
        WHERE superseded_at IS NULL;
      `);

      // 2. Evidence-based non-destructive normalization of legacy internship statuses
      // 2a. Pre-commission REVISION -> REVISION_REQUESTED
      await queryRunner.query(`
        WITH updated AS (
          UPDATE internships i
          SET status = 'REVISION_REQUESTED', locked = false
          WHERE i.status = 'REVISION'
            AND i.commission_approval_timestamp IS NULL
            AND NOT EXISTS (SELECT 1 FROM sgk_tracking s WHERE s.internship_id = i.id)
          RETURNING i.id
        )
        INSERT INTO internship_status_history (id, internship_id, from_status, to_status, reason, changed_by, changed_at)
        SELECT gen_random_uuid(), id, 'REVISION', 'REVISION_REQUESTED', 'F-06 lifecycle normalization', NULL, NOW()
        FROM updated;
      `);

      // 2b. Pre-commission APPLIED -> PENDING_COMMISSION
      await queryRunner.query(`
        WITH updated AS (
          UPDATE internships i
          SET status = 'PENDING_COMMISSION'
          WHERE i.status = 'APPLIED'
            AND i.commission_approval_timestamp IS NULL
          RETURNING i.id
        )
        INSERT INTO internship_status_history (id, internship_id, from_status, to_status, reason, changed_by, changed_at)
        SELECT gen_random_uuid(), id, 'APPLIED', 'PENDING_COMMISSION', 'F-06 lifecycle normalization', NULL, NOW()
        FROM updated;
      `);

      // 2c. APPROVED -> APPROVED_PENDING_SGK (+ ensure pending sgk_tracking row exists)
      await queryRunner.query(`
        WITH updated AS (
          UPDATE internships i
          SET status = 'APPROVED_PENDING_SGK'
          WHERE i.status = 'APPROVED'
          RETURNING i.id
        )
        INSERT INTO internship_status_history (id, internship_id, from_status, to_status, reason, changed_by, changed_at)
        SELECT gen_random_uuid(), id, 'APPROVED', 'APPROVED_PENDING_SGK', 'F-06 lifecycle normalization', NULL, NOW()
        FROM updated;
      `);
      await queryRunner.query(`
        INSERT INTO sgk_tracking (id, internship_id, status, created_at, updated_at)
        SELECT gen_random_uuid(), i.id, 'PENDING', NOW(), NOW()
        FROM internships i
        WHERE i.status = 'APPROVED_PENDING_SGK'
          AND NOT EXISTS (SELECT 1 FROM sgk_tracking s WHERE s.internship_id = i.id);
      `);

      // 2d. Confirm pre-approval CANCELLED -> WITHDRAWN (skip anomalous post-approval CANCELLED rows)
      await queryRunner.query(`
        WITH updated AS (
          UPDATE internships i
          SET status = 'WITHDRAWN', locked = true
          WHERE i.status = 'CANCELLED'
            AND i.commission_approval_timestamp IS NULL
            AND NOT EXISTS (SELECT 1 FROM sgk_tracking s WHERE s.internship_id = i.id)
          RETURNING i.id
        )
        INSERT INTO internship_status_history (id, internship_id, from_status, to_status, reason, changed_by, changed_at)
        SELECT gen_random_uuid(), id, 'CANCELLED', 'WITHDRAWN', 'F-06 withdrawal normalization', NULL, NOW()
        FROM updated;
      `);

      // 2e. Classify post-start logbook REVISION_REQUESTED -> ONGOING (and supersede active evaluations/tokens)
      await queryRunner.query(`
        WITH logbook_revs AS (
          UPDATE internships i
          SET status = 'ONGOING',
              locked = false,
              employer_logs_approved_at = NULL
          WHERE i.status = 'REVISION_REQUESTED'
            AND (
              i.commission_approval_timestamp IS NOT NULL
              OR EXISTS (
                SELECT 1 FROM sgk_tracking s
                WHERE s.internship_id = i.id AND s.status = 'ACTIVE'
              )
            )
            AND (
              EXISTS (
                SELECT 1 FROM daily_logs d
                WHERE d.internship_id = i.id
                  AND (d.revision_requested = true OR d.revision_flagged = true)
              )
              OR COALESCE(
                (
                  SELECT h.from_status::text
                  FROM internship_status_history h
                  WHERE h.internship_id = i.id
                  ORDER BY h.changed_at DESC
                  LIMIT 1
                ),
                ''
              ) IN ('PENDING_EVALUATION', 'EVALUATION')
            )
          RETURNING i.id
        ),
        superseded AS (
          UPDATE employer_evaluations ee
          SET superseded_at = NOW(),
              superseded_reason = 'F-06 legacy logbook revision normalization'
          FROM logbook_revs lr
          WHERE ee.internship_id = lr.id
            AND ee.superseded_at IS NULL
        ),
        revoked_tokens AS (
          UPDATE employer_tokens et
          SET is_used = true,
              used_at = COALESCE(et.used_at, NOW()),
              consumed_at = COALESCE(et.consumed_at, NOW())
          FROM logbook_revs lr
          WHERE et.internship_id = lr.id
            AND et.is_used = false
            AND et."tokenType" = 'EVALUATION'
        )
        INSERT INTO internship_status_history (id, internship_id, from_status, to_status, reason, changed_by, changed_at)
        SELECT gen_random_uuid(), id, 'REVISION_REQUESTED', 'ONGOING', 'F-06 logbook revision classification', NULL, NOW()
        FROM logbook_revs;
      `);

      // 2f. PENDING_EVALUATION rows that already have an active evaluation -> EVALUATION
      await queryRunner.query(`
        WITH evaluated AS (
          UPDATE internships i
          SET status = 'EVALUATION'
          WHERE i.status = 'PENDING_EVALUATION'
            AND EXISTS (
              SELECT 1 FROM employer_evaluations ee
              WHERE ee.internship_id = i.id AND ee.superseded_at IS NULL
            )
          RETURNING i.id
        )
        INSERT INTO internship_status_history (id, internship_id, from_status, to_status, reason, changed_by, changed_at)
        SELECT gen_random_uuid(), id, 'PENDING_EVALUATION', 'EVALUATION', 'F-06 active evaluation sync', NULL, NOW()
        FROM evaluated;
      `);

      // 2g. Ensure terminal and GRADED internships are locked
      await queryRunner.query(`
        UPDATE internships
        SET locked = true
        WHERE status IN ('COMPLETED', 'REJECTED', 'WITHDRAWN', 'CANCELLED', 'GRADED')
          AND locked = false;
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
    const ownTx = !queryRunner.isTransactionActive;
    if (ownTx) {
      await queryRunner.startTransaction();
    }
    try {
      const supersededRows = (await queryRunner.query(`
        SELECT 1 FROM employer_evaluations WHERE superseded_at IS NOT NULL LIMIT 1;
      `)) as Array<unknown>;
      if (supersededRows.length > 0) {
        throw new Error(
          'Cannot safely revert 1760000000008: historical superseded employer_evaluations rows exist. Restore from pre-migration backup or migrate forward.',
        );
      }

      const multiEvalRows = (await queryRunner.query(`
        SELECT internship_id FROM employer_evaluations GROUP BY internship_id HAVING COUNT(*) > 1 LIMIT 1;
      `)) as Array<unknown>;
      if (multiEvalRows.length > 0) {
        throw new Error(
          'Cannot safely revert 1760000000008: multiple employer_evaluations rows exist for the same internship_id.',
        );
      }

      await queryRunner.query(`
        DROP INDEX IF EXISTS uq_employer_evaluation_active_internship;
      `);
      await queryRunner.query(`
        ALTER TABLE employer_evaluations
        DROP COLUMN IF EXISTS superseded_reason,
        DROP COLUMN IF EXISTS superseded_by,
        DROP COLUMN IF EXISTS superseded_at;
      `);
      await queryRunner.query(`
        ALTER TABLE employer_evaluations
        ADD CONSTRAINT uq_employer_evaluation_internship UNIQUE (internship_id);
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
}
