import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import { UnifyInternshipLifecycleAndEvaluation1760000000008 } from './1760000000008-UnifyInternshipLifecycleAndEvaluation';
import { AcademicCalendarEntity } from '../entities/academic-calendar.entity';
import { AcademicResourceEntity } from '../entities/academic-resource.entity';
import { AnnouncementEntity } from '../entities/announcement.entity';
import { ApplicationDocumentEntity } from '../entities/application-document.entity';
import { AuditLogEntity } from '../entities/audit-log.entity';
import { CompanyEntity } from '../entities/company.entity';
import { DailyLogEntity } from '../entities/daily-log.entity';
import { DepartmentConfigEntity } from '../entities/department-config.entity';
import { DepartmentEntity } from '../entities/department.entity';
import { DocumentTypeEntity } from '../entities/document-type.entity';
import { EmployerEvaluationEntity } from '../entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../entities/employer-token.entity';
import { FinalGradeEntity } from '../entities/final-grade.entity';
import { HolidayEntity } from '../entities/holiday.entity';
import { InternshipStatusHistoryEntity } from '../entities/internship-status-history.entity';
import { InternshipEntity } from '../entities/internship.entity';
import { NotificationOutboxEntity } from '../entities/notification-outbox.entity';
import { PasswordResetTokenEntity } from '../entities/password-reset-token.entity';
import { RefreshTokenEntity } from '../entities/refresh-token.entity';
import { SessionEntity } from '../entities/session.entity';
import { SgkStatusHistoryEntity } from '../entities/sgk-status-history.entity';
import { SgkTrackingEntity } from '../entities/sgk-tracking.entity';
import { SystemConfigEntity } from '../entities/system-config.entity';
import { UserSecurityStateEntity } from '../entities/user-security-state.entity';
import { UserEntity } from '../entities/user.entity';

const DB_CONFIG = {
  host: process.env.TEST_DB_HOST || '127.0.0.1',
  port: Number(process.env.TEST_DB_PORT || 15442),
  username: process.env.TEST_DB_USER || 'imas_test_user',
  password: process.env.TEST_DB_PASSWORD || 'imas_test_pass_only',
  database: process.env.TEST_DB_NAME || 'imas_test',
};

describe('Migration 1760000000008 on isolated imas_test', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    if (DB_CONFIG.database !== 'imas_test') {
      throw new Error(`Refusing migration test on non-isolated database: ${DB_CONFIG.database}`);
    }

    dataSource = new DataSource({
      type: 'postgres',
      ...DB_CONFIG,
      entities: [
        AcademicCalendarEntity,
        AcademicResourceEntity,
        AnnouncementEntity,
        ApplicationDocumentEntity,
        AuditLogEntity,
        CompanyEntity,
        DailyLogEntity,
        DepartmentConfigEntity,
        DepartmentEntity,
        DocumentTypeEntity,
        EmployerEvaluationEntity,
        EmployerTokenEntity,
        FinalGradeEntity,
        HolidayEntity,
        InternshipStatusHistoryEntity,
        InternshipEntity,
        NotificationOutboxEntity,
        PasswordResetTokenEntity,
        RefreshTokenEntity,
        SessionEntity,
        SgkStatusHistoryEntity,
        SgkTrackingEntity,
        SystemConfigEntity,
        UserSecurityStateEntity,
        UserEntity,
      ],
      synchronize: true,
      dropSchema: true,
    });
    await dataSource.initialize();

    const identity = await dataSource.query('SELECT current_database() AS db');
    if (identity[0]?.db !== 'imas_test') {
      throw new Error(`Unexpected connected database: ${identity[0]?.db}`);
    }
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('normalizes legacy statuses safely, preserves ambiguous/legacy records, and is idempotent', async () => {
    const deptId = randomUUID();
    const companyId = randomUUID();
    const studentId = randomUUID();
    const academicId = randomUUID();

    await dataSource.query(
      `INSERT INTO departments (id, name, faculty_name, min_internship_days, max_internship_days) VALUES ($1, 'Yazılım Müh.', 'Mühendislik ve Doğa Bilimleri Fakültesi', 40, 60)`,
      [deptId],
    );
    await dataSource.query(
      `INSERT INTO users (id, email, password_hash, first_name, last_name, role, department_id, is_active, created_at, updated_at)
       VALUES ($1, 'stu@test.local', 'hash', 'Stu', 'One', 'STUDENT', $2, true, NOW(), NOW()),
              ($3, 'acad@test.local', 'hash', 'Acad', 'One', 'ACADEMIC', $2, true, NOW(), NOW())`,
      [studentId, deptId, academicId],
    );
    await dataSource.query(
      `INSERT INTO companies (id, name, tax_number, city, is_verified, is_active, created_at, updated_at)
       VALUES ($1, 'Test Corp', '1234567890', 'Konya', true, true, NOW(), NOW())`,
      [companyId],
    );

    const ids = {
      rev: randomUUID(),
      applied: randomUUID(),
      approved: randomUUID(),
      cancelledPre: randomUUID(),
      cancelledPost: randomUUID(),
      appRev: randomUUID(),
      logRev: randomUUID(),
      pendingEvalWithEval: randomUUID(),
      legacyCompletedNoGrade: randomUUID(),
    };

    const insertInternship = async (
      id: string,
      status: string,
      locked: boolean,
      commissionTs: string | null = null,
    ) => {
      await dataSource.query(
        `INSERT INTO internships (id, department_id, student_id, company_id, status, start_date, end_date, locked, commission_approval_timestamp, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, '2026-06-01', '2026-07-30', $6, $7, NOW(), NOW())`,
        [id, deptId, studentId, companyId, status, locked, commissionTs],
      );
    };

    await insertInternship(ids.rev, 'REVISION', false, null);
    await insertInternship(ids.applied, 'APPLIED', false, null);
    await insertInternship(ids.approved, 'APPROVED', false, '2026-05-01T00:00:00Z');
    await insertInternship(ids.cancelledPre, 'CANCELLED', true, null);
    await insertInternship(ids.cancelledPost, 'CANCELLED', false, '2026-05-01T00:00:00Z');
    await insertInternship(ids.appRev, 'REVISION_REQUESTED', false, null);
    await insertInternship(ids.logRev, 'REVISION_REQUESTED', false, '2026-05-01T00:00:00Z');
    await insertInternship(ids.pendingEvalWithEval, 'PENDING_EVALUATION', false, '2026-05-01T00:00:00Z');
    await insertInternship(ids.legacyCompletedNoGrade, 'COMPLETED', false, '2026-05-01T00:00:00Z');

    await dataSource.query(
      `INSERT INTO daily_logs (id, internship_id, log_date, content, revision_requested, created_at, updated_at)
       VALUES ($1, $2, '2026-06-05', 'work', true, NOW(), NOW())`,
      [randomUUID(), ids.logRev],
    );
    await dataSource.query(
      `INSERT INTO employer_evaluations (id, internship_id, method, employer_name, grades, submitted_at, updated_at)
       VALUES ($1, $2, 'DIGITAL', 'Boss', '{"attendance":{"letter":"A","score":5}}', NOW(), NOW()),
              ($3, $4, 'DIGITAL', 'Boss', '{"attendance":{"letter":"A","score":5}}', NOW(), NOW())`,
      [randomUUID(), ids.logRev, randomUUID(), ids.pendingEvalWithEval],
    );
    await dataSource.query(
      `INSERT INTO employer_tokens (token_hash, internship_id, "tokenType", expires_at, is_used, created_at)
       VALUES ($1, $2, 'EVALUATION', NOW() + INTERVAL '5 days', false, NOW())`,
      ['a'.repeat(64), ids.logRev],
    );

    const migration = new UnifyInternshipLifecycleAndEvaluation1760000000008();
    const runner = dataSource.createQueryRunner();
    await runner.connect();
    try {
      await migration.up(runner);
      await migration.up(runner);
    } finally {
      await runner.release();
    }

    const rows = await dataSource.query(
      `SELECT id, status::text AS status, locked FROM internships`,
    );
    const byId = new Map(rows.map((r: { id: string; status: string; locked: boolean }) => [r.id, r]));

    expect(byId.get(ids.rev)).toMatchObject({ status: 'REVISION_REQUESTED', locked: false });
    expect(byId.get(ids.applied)).toMatchObject({ status: 'PENDING_COMMISSION' });
    expect(byId.get(ids.approved)).toMatchObject({ status: 'APPROVED_PENDING_SGK' });
    expect(byId.get(ids.cancelledPre)).toMatchObject({ status: 'WITHDRAWN', locked: true });
    expect(byId.get(ids.cancelledPost)).toMatchObject({ status: 'CANCELLED', locked: true });
    expect(byId.get(ids.appRev)).toMatchObject({ status: 'REVISION_REQUESTED', locked: false });
    expect(byId.get(ids.logRev)).toMatchObject({ status: 'ONGOING', locked: false });
    expect(byId.get(ids.pendingEvalWithEval)).toMatchObject({ status: 'EVALUATION' });
    expect(byId.get(ids.legacyCompletedNoGrade)).toMatchObject({ status: 'COMPLETED', locked: true });

    const fabricatedGrades = await dataSource.query(
      `SELECT COUNT(*)::int AS cnt FROM final_grades WHERE internship_id = $1`,
      [ids.legacyCompletedNoGrade],
    );
    expect(fabricatedGrades[0].cnt).toBe(0);

    const logRevEval = await dataSource.query(
      `SELECT superseded_at, superseded_reason FROM employer_evaluations WHERE internship_id = $1`,
      [ids.logRev],
    );
    expect(logRevEval[0].superseded_at).not.toBeNull();

    const logRevToken = await dataSource.query(
      `SELECT is_used FROM employer_tokens WHERE internship_id = $1`,
      [ids.logRev],
    );
    expect(logRevToken[0].is_used).toBe(true);

    await expect(
      dataSource.query(
        `INSERT INTO employer_evaluations (id, internship_id, method, employer_name, grades, submitted_at, updated_at)
         VALUES ($1, $2, 'DIGITAL', 'New Boss', '{"attendance":{"letter":"A","score":5}}', NOW(), NOW())`,
        [randomUUID(), ids.logRev],
      ),
    ).resolves.toBeDefined();

    await expect(
      dataSource.query(
        `INSERT INTO employer_evaluations (id, internship_id, method, employer_name, grades, submitted_at, updated_at)
         VALUES ($1, $2, 'DIGITAL', 'Dup Boss', '{"attendance":{"letter":"A","score":5}}', NOW(), NOW())`,
        [randomUUID(), ids.logRev],
      ),
    ).rejects.toThrow();

    const sgkRows = await dataSource.query(
      `SELECT status::text AS status FROM sgk_tracking WHERE internship_id = $1`,
      [ids.approved],
    );
    expect(sgkRows[0].status).toBe('PENDING');

    // Rollback must refuse to drop supersession history while superseded/duplicate records exist
    const downRunner = dataSource.createQueryRunner();
    await downRunner.connect();
    try {
      await expect(migration.down(downRunner)).rejects.toThrow(
        /superseded employer_evaluations/,
      );
    } finally {
      await downRunner.release();
    }
  });
});
