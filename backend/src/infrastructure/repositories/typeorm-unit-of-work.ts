import { Injectable, Optional } from '@nestjs/common';
import { DataSource, EntityManager, In, IsNull, MoreThanOrEqual } from 'typeorm';
import {
  AuditLogEntryInput,
  IUnitOfWork,
  IUnitOfWorkContext,
  OutboxNotificationInput,
  ScannedSicilFisiDocumentInput,
} from '../../application/ports/unit-of-work.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { Company } from '../../domain/entities/company.entity';
import { EmployerEvaluation } from '../../domain/entities/employer-evaluation.entity';
import { EmployerToken } from '../../domain/entities/employer-token.entity';
import { InternshipStatusHistory } from '../../domain/entities/internship-status-history.entity';
import { Internship } from '../../domain/entities/internship.entity';
import { SgkTracking } from '../../domain/entities/sgk-tracking.entity';
import { ApplicationDocumentStatus } from '../../domain/enums/application-document-status.enum';
import { DocumentSource } from '../../domain/enums/document-source.enum';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { ACTIVE_INTERNSHIP_STATUSES } from '../../domain/policies/active-internship-statuses';
import { UserRole } from '../../domain/value-objects/role.vo';
import { ApplicationDocumentEntity } from '../database/entities/application-document.entity';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { CompanyEntity } from '../database/entities/company.entity';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { DepartmentEntity } from '../database/entities/department.entity';
import { DocumentTypeEntity } from '../database/entities/document-type.entity';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { HolidayEntity } from '../database/entities/holiday.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import {
  NotificationOutboxEntity,
  OutboxStatus,
} from '../database/entities/notification-outbox.entity';
import { SgkTrackingEntity } from '../database/entities/sgk-tracking.entity';
import { UserEntity } from '../database/entities/user.entity';
import { CompanyMapper } from '../mappers/company.mapper';
import { DocumentTypeMapper } from '../mappers/document-type.mapper';
import { EmployerEvaluationMapper } from '../mappers/employer-evaluation.mapper';
import { EmployerTokenMapper } from '../mappers/employer-token.mapper';
import { InternshipStatusHistoryMapper } from '../mappers/internship-status-history.mapper';
import { InternshipMapper } from '../mappers/internship.mapper';
import { SgkTrackingMapper } from '../mappers/sgk-tracking.mapper';

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === '23505'
  );
}

@Injectable()
export class TypeOrmUnitOfWork extends IUnitOfWork {
  constructor(@Optional() private readonly dataSource?: DataSource) {
    super();
  }

  async runInTransaction<T>(
    work: (uow: IUnitOfWorkContext) => Promise<T>,
  ): Promise<T> {
    if (!this.dataSource) {
      throw new Error('DataSource is required for TypeOrmUnitOfWork');
    }
    return this.dataSource.transaction(async (manager) =>
      work(this.createContext(manager)),
    );
  }

  private createContext(manager: EntityManager): IUnitOfWorkContext {
    return {
      internships: {
        findByIdForUpdate: async (id: string) => {
          const entity = await manager.findOne(InternshipEntity, {
            where: { id },
            lock: { mode: 'pessimistic_write' },
          });
          return entity ? InternshipMapper.toDomain(entity) : null;
        },
        findActiveByStudent: async (studentId: string) => {
          const entities = await manager.find(InternshipEntity, {
            where: {
              studentId,
              status: In([...ACTIVE_INTERNSHIP_STATUSES]),
            },
          });
          return entities.map((row) => InternshipMapper.toDomain(row));
        },
        findContactEmails: async (internshipId: string, companyId: string) => {
          const [internshipRow, companyRow] = await Promise.all([
            manager.findOne(InternshipEntity, { where: { id: internshipId } }),
            manager.findOne(CompanyEntity, { where: { id: companyId } }),
          ]);
          const supervisorEmail =
            internshipRow?.supervisorEmail?.trim() ||
            internshipRow?.supervisor?.email?.trim() ||
            null;
          return {
            supervisorEmail,
            companyContactEmail: companyRow?.contactEmail ?? null,
          };
        },
        create: async (internship: Internship) => {
          const entity = manager.create(
            InternshipEntity,
            InternshipMapper.toPersistence(internship),
          );
          const saved = await manager.save(InternshipEntity, entity);
          return InternshipMapper.toDomain(saved);
        },
        update: async (internship: Internship) => {
          const entity = InternshipMapper.toPersistence(internship);
          await manager.update(
            InternshipEntity,
            { id: internship.id },
            {
              departmentId: entity.departmentId,
              studentId: entity.studentId,
              companyId: entity.companyId,
              status: entity.status,
              startDate: entity.startDate,
              endDate: entity.endDate,
              isRemote: entity.isRemote,
              isPaidInternship: entity.isPaidInternship,
              scope: entity.scope,
              scopeOtherNote: entity.scopeOtherNote,
              supervisor: entity.supervisor,
              supervisorEmail: entity.supervisorEmail,
              academicNote: entity.academicNote,
              gradingData: entity.gradingData,
              locked: entity.locked,
              approvedAt: entity.approvedAt,
              approvedBy: entity.approvedBy,
              employerApprovalIp: entity.employerApprovalIp,
              employerApprovalTimestamp: entity.employerApprovalTimestamp,
              commissionApprovalUserId: entity.commissionApprovalUserId,
              commissionApprovalTimestamp: entity.commissionApprovalTimestamp,
              employerLogsApprovedAt: entity.employerLogsApprovedAt,
              academicFinalizedAt: entity.academicFinalizedAt,
              academicFinalizedBy: entity.academicFinalizedBy,
              updatedAt: entity.updatedAt,
            },
          );
          return internship;
        },
      },
      statusHistory: {
        create: async (history: InternshipStatusHistory) => {
          const entity = manager.create(
            InternshipStatusHistoryEntity,
            InternshipStatusHistoryMapper.toPersistence(history),
          );
          const saved = await manager.save(InternshipStatusHistoryEntity, entity);
          return InternshipStatusHistoryMapper.toDomain(saved);
        },
      },
      documentTypes: {
        findByDepartment: async (departmentId: string) => {
          const rows = await manager.find(DocumentTypeEntity, {
            where: { departmentId },
          });
          return rows.map((row) => DocumentTypeMapper.toDomain(row));
        },
      },
      applicationDocuments: {
        findUploadedDocumentTypeIds: async (
          internshipId: string,
          documentTypeIds: string[],
        ) => {
          if (documentTypeIds.length === 0) return [];
          const rows = await manager
            .createQueryBuilder(ApplicationDocumentEntity, 'ad')
            .where('ad.internship_id = :internshipId', { internshipId })
            .andWhere('ad.document_type_id IN (:...typeIds)', {
              typeIds: documentTypeIds,
            })
            .getMany();
          return rows.map((row) => row.documentTypeId);
        },
        findAcceptedDocumentTypeIds: async (internshipId: string) => {
          const rows = await manager.find(ApplicationDocumentEntity, {
            where: {
              internshipId,
              status: ApplicationDocumentStatus.ACCEPTED,
            },
          });
          return rows.map((row) => row.documentTypeId);
        },
        recordScannedSicilFisi: async (input: ScannedSicilFisiDocumentInput) => {
          let docType = await manager.findOne(DocumentTypeEntity, {
            where: {
              departmentId: input.departmentId,
              name: 'Staj Sicil Fişi (Taranmış)',
            },
          });
          if (!docType) {
            docType = manager.create(DocumentTypeEntity, {
              departmentId: input.departmentId,
              name: 'Staj Sicil Fişi (Taranmış)',
              description:
                'Elden teslim alınan ve komisyon tarafından taranıp yüklenen sicil fişi.',
              source: DocumentSource.SYSTEM_GENERATED,
              allowedFileTypes: ['pdf'],
              maxFileSize: 10,
              isRequired: false,
              displayOrder: 99,
            });
            docType = await manager.save(docType);
          }
          const appDoc = manager.create(ApplicationDocumentEntity, {
            internshipId: input.internshipId,
            documentTypeId: docType.id,
            filePath: input.filePath,
            originalFilename: input.originalFilename,
            status: ApplicationDocumentStatus.ACCEPTED,
            versionNumber: 1,
          });
          await manager.save(appDoc);
        },
      },
      dailyLogs: {
        countOutsideDateRange: async (
          internshipId: string,
          startDate: Date,
          endDate: Date,
        ) => {
          return manager
            .createQueryBuilder(DailyLogEntity, 'log')
            .where('log.internship_id = :internshipId', { internshipId })
            .andWhere('(log.log_date < :start OR log.log_date > :end)', {
              start: startDate.toISOString().slice(0, 10),
              end: endDate.toISOString().slice(0, 10),
            })
            .getCount();
        },
      },
      holidays: {
        findDatesByDepartment: async (departmentId: string) => {
          const rows = await manager.find(HolidayEntity, {
            where: [{ departmentId }, { departmentId: IsNull() }],
          });
          return rows.map((row) => row.holidayDate);
        },
      },
      departments: {
        findRulesById: async (id: string) => {
          const row = await manager.findOne(DepartmentEntity, { where: { id } });
          if (!row) return null;
          return {
            minInternshipDays: row.minInternshipDays ?? 20,
            maxInternshipDays: row.maxInternshipDays ?? 60,
          };
        },
      },
      users: {
        lockById: async (id: string) => {
          await manager.findOne(UserEntity, {
            where: { id },
            lock: { mode: 'pessimistic_write' },
          });
        },
        findContactById: async (id: string) => {
          const row = await manager.findOne(UserEntity, { where: { id } });
          if (!row) return null;
          return {
            id: row.id,
            email: row.email,
            firstName: row.firstName,
            lastName: row.lastName,
          };
        },
        findActiveContactsByDepartmentAndRole: async (
          departmentId: string,
          role: UserRole,
        ) => {
          const rows = await manager.find(UserEntity, {
            where: { departmentId, role, isActive: true },
          });
          return rows.map((row) => ({
            id: row.id,
            email: row.email,
            firstName: row.firstName,
            lastName: row.lastName,
          }));
        },
      },
      sgkTracking: {
        findByInternship: async (internshipId: string) => {
          const row = await manager.findOne(SgkTrackingEntity, {
            where: { internshipId },
          });
          return row ? SgkTrackingMapper.toDomain(row) : null;
        },
        createIfNotExists: async (sgk: SgkTracking) => {
          await manager
            .createQueryBuilder()
            .insert()
            .into(SgkTrackingEntity)
            .values({
              id: sgk.id,
              internshipId: sgk.internshipId,
              status: sgk.status,
              documentPath: sgk.documentPath,
              createdAt: sgk.createdAt,
              updatedAt: sgk.updatedAt,
            })
            .orIgnore()
            .execute();
        },
      },
      employerTokens: {
        findByTokenHashForUpdate: async (tokenHash: string) => {
          const row = await manager.findOne(EmployerTokenEntity, {
            where: { tokenHash },
            lock: { mode: 'pessimistic_write' },
          });
          return row ? EmployerTokenMapper.toDomain(row) : null;
        },
        countCreatedOnOrAfter: async (internshipId: string, since: Date) => {
          return manager.count(EmployerTokenEntity, {
            where: {
              internshipId,
              createdAt: MoreThanOrEqual(since),
            },
          });
        },
        create: async (token: EmployerToken) => {
          const entity = manager.create(EmployerTokenEntity, {
            tokenHash: token.tokenHash,
            internshipId: token.internshipId,
            tokenType: token.type,
            expiresAt: token.expiresAt,
            isUsed: token.isUsed,
            usedAt: token.usedAt,
            consumedAt: token.usedAt,
            createdAt: token.createdAt,
          });
          await manager.save(EmployerTokenEntity, entity);
        },
        consumeByTokenHash: async (tokenHash: string, now: Date) => {
          await manager.update(
            EmployerTokenEntity,
            { tokenHash },
            { isUsed: true, usedAt: now, consumedAt: now },
          );
        },
        consumeUnusedForInternship: async (
          internshipId: string,
          now: Date,
          tokenType?: EmployerTokenType,
        ) => {
          await manager.update(
            EmployerTokenEntity,
            tokenType
              ? { internshipId, isUsed: false, tokenType }
              : { internshipId, isUsed: false },
            { isUsed: true, usedAt: now, consumedAt: now },
          );
        },
      },
      companies: {
        findByIdForUpdate: async (id: string) => {
          const row = await manager.findOne(CompanyEntity, {
            where: { id },
            lock: { mode: 'pessimistic_write' },
          });
          return row ? CompanyMapper.toDomain(row) : null;
        },
        findContactEmail: async (id: string) => {
          const row = await manager.findOne(CompanyEntity, { where: { id } });
          return row?.contactEmail ?? null;
        },
        update: async (company: Company) => {
          const entity = CompanyMapper.toPersistence(company);
          await manager.update(
            CompanyEntity,
            { id: company.id },
            {
              sgkNumber: entity.sgkNumber,
              iban: entity.iban,
              updatedAt: entity.updatedAt,
            },
          );
          return company;
        },
      },
      employerEvaluations: {
        findActiveByInternship: async (internshipId: string) => {
          const row = await manager.findOne(EmployerEvaluationEntity, {
            where: { internshipId, supersededAt: IsNull() },
          });
          return row ? EmployerEvaluationMapper.toDomain(row) : null;
        },
        supersede: async (
          id: string,
          supersededBy: string,
          reason: string,
          now: Date,
        ) => {
          await manager.update(
            EmployerEvaluationEntity,
            { id, supersededAt: IsNull() },
            {
              supersededAt: now,
              supersededBy,
              supersededReason: reason,
              updatedAt: now,
            },
          );
        },
        create: async (evaluation: EmployerEvaluation) => {
          try {
            const entity = manager.create(EmployerEvaluationEntity, {
              id: evaluation.id,
              internshipId: evaluation.internshipId,
              method: evaluation.method,
              employerName: evaluation.employerName,
              enteredBy: evaluation.enteredBy,
              grades: JSON.parse(JSON.stringify(evaluation.grades)),
              comments: evaluation.comments,
              scannedSicilFisiPath: evaluation.scannedSicilFisiPath,
              submittedAt: evaluation.submittedAt,
              updatedAt: evaluation.updatedAt,
              supersededAt: null,
              supersededBy: null,
              supersededReason: null,
            });
            const saved = await manager.save(EmployerEvaluationEntity, entity);
            return EmployerEvaluationMapper.toDomain(saved);
          } catch (error) {
            if (isUniqueViolation(error)) {
              throw new DomainException(
                'CONFLICT',
                'Evaluation already exists for this internship',
              );
            }
            throw error;
          }
        },
      },
      outbox: {
        enqueue: async (notification: OutboxNotificationInput) => {
          const outbox = manager.create(NotificationOutboxEntity, {
            recipientUserId: notification.recipientUserId ?? null,
            recipientEmail: notification.recipientEmail,
            subject: notification.subject,
            body: notification.body,
            linkRoute: notification.linkRoute ?? null,
            status: OutboxStatus.PENDING,
            retryCount: 0,
            lastError: null,
          });
          await manager.save(NotificationOutboxEntity, outbox);
        },
      },
      auditLogs: {
        create: async (entry: AuditLogEntryInput) => {
          const audit = manager.create(AuditLogEntity, entry);
          await manager.save(AuditLogEntity, audit);
        },
      },
    };
  }
}
