import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import { HardenUsersEmailUniqueAndSgkBackfill1760000000009 } from './1760000000009-HardenUsersEmailUniqueAndSgkBackfill';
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
  port: Number(process.env.TEST_DB_PORT || 15443),
  username: process.env.TEST_DB_USER || 'imas_test_user',
  password: process.env.TEST_DB_PASSWORD || 'imas_test_pass_only',
  database: process.env.TEST_DB_NAME || 'imas_test',
};

describe('Migration 1760000000009 on isolated imas_test', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    if (DB_CONFIG.database !== 'imas_test') {
      throw new Error(`Refusing migration test on non-isolated database: ${DB_CONFIG.database}`);
    }
    dataSource = new DataSource({
      type: 'postgres',
      ...DB_CONFIG,
      synchronize: true,
      dropSchema: true,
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
        InternshipEntity,
        InternshipStatusHistoryEntity,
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
    });
    await dataSource.initialize();
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('creates UQ_users_email_lower, backfills missing sgk_tracking rows, and supports down/up', async () => {
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    const migration = new HardenUsersEmailUniqueAndSgkBackfill1760000000009();

    try {
      const deptId = randomUUID();
      const studentId = randomUUID();
      const companyId = randomUUID();
      const internshipId = randomUUID();

      await queryRunner.query(
        `INSERT INTO departments (id, name, faculty_name) VALUES ($1, 'Dept', 'Fac')`,
        [deptId],
      );
      await queryRunner.query(
        `INSERT INTO users (id, department_id, email, password_hash, role, first_name, last_name, student_number)
         VALUES ($1, $2, 'Legacy.Student@Example.com', 'hash', 'STUDENT', 'Ada', 'Test', 'S001')`,
        [studentId, deptId],
      );
      await queryRunner.query(
        `INSERT INTO companies (id, name, tax_number, city, industry) VALUES ($1, 'Comp', '9999999991', 'Konya', 'Tech')`,
        [companyId],
      );
      await queryRunner.query(
        `INSERT INTO internships (id, department_id, student_id, company_id, status, start_date, end_date)
         VALUES ($1, $2, $3, $4, 'APPROVED_PENDING_SGK', '2026-07-01', '2026-08-01')`,
        [internshipId, deptId, studentId, companyId],
      );

      await migration.up(queryRunner);

      const indexes = await queryRunner.query(
        `SELECT indexname FROM pg_indexes WHERE tablename = 'users' AND indexname = 'UQ_users_email_lower'`,
      );
      expect(indexes).toHaveLength(1);

      const sgk = await queryRunner.query(
        `SELECT status FROM sgk_tracking WHERE internship_id = $1`,
        [internshipId],
      );
      expect(sgk).toEqual([{ status: 'PENDING' }]);

      await expect(
        queryRunner.query(
          `INSERT INTO users (id, department_id, email, password_hash, role, first_name, last_name, student_number)
           VALUES ($1, $2, 'legacy.student@example.com', 'hash', 'STUDENT', 'Dup', 'Test', 'S002')`,
          [randomUUID(), deptId],
        ),
      ).rejects.toThrow();

      await migration.down(queryRunner);
      const indexesAfterDown = await queryRunner.query(
        `SELECT indexname FROM pg_indexes WHERE tablename = 'users' AND indexname = 'UQ_users_email_lower'`,
      );
      expect(indexesAfterDown).toHaveLength(0);

      await migration.up(queryRunner);
      const indexesAfterReUp = await queryRunner.query(
        `SELECT indexname FROM pg_indexes WHERE tablename = 'users' AND indexname = 'UQ_users_email_lower'`,
      );
      expect(indexesAfterReUp).toHaveLength(1);
    } finally {
      await queryRunner.release();
    }
  });
});
