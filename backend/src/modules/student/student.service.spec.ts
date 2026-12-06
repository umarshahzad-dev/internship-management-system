import { describe, expect, it, vi } from 'vitest';
import { DeleteApplicationDocumentUseCase } from '../../application/use-cases/application-document/delete-application-document.use-case';
import { UploadApplicationDocumentUseCase } from '../../application/use-cases/application-document/upload-application-document.use-case';
import { CreateDailyLogUseCase } from '../../application/use-cases/daily-log/create-daily-log.use-case';
import { DeleteDailyLogUseCase } from '../../application/use-cases/daily-log/delete-daily-log.use-case';
import { UpdateDailyLogUseCase } from '../../application/use-cases/daily-log/update-daily-log.use-case';
import { ResendEmployerEvaluationLinkUseCase } from '../../application/use-cases/employer-evaluation/resend-employer-evaluation-link.use-case';
import { CreateDraftInternshipUseCase } from '../../application/use-cases/internship/create-draft-internship.use-case';
import { SubmitInternshipUseCase } from '../../application/use-cases/internship/submit-internship.use-case';
import { UpdateDraftInternshipUseCase } from '../../application/use-cases/internship/update-draft-internship.use-case';
import { WithdrawInternshipUseCase } from '../../application/use-cases/internship/withdraw-internship.use-case';
import { TypeOrmUnitOfWork } from '../../infrastructure/repositories/typeorm-unit-of-work';
import { ApplicationDocument } from '../../domain/entities/application-document.entity';
import { DailyLog } from '../../domain/entities/daily-log.entity';
import { Internship } from '../../domain/entities/internship.entity';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { StudentDashboardService } from './student-dashboard.service';
import { TypeOrmStudentDashboardQueryRepository } from '../../infrastructure/repositories/typeorm-student-dashboard-query.repository';
import { TypeOrmStudentLogbookSubmissionRepository } from '../../infrastructure/repositories/typeorm-student-logbook-submission.repository';
import { TypeOrmStudentApplicationDraftRepository } from '../../infrastructure/repositories/typeorm-student-application-draft.repository';
import { StudentInternshipQueryService } from './student-internship-query.service';
import { StudentLogbookQueryService } from './student-logbook-query.service';
import { CompanyEntity } from '../../infrastructure/database/entities/company.entity';
import { DepartmentEntity } from '../../infrastructure/database/entities/department.entity';
import { HolidayEntity } from '../../infrastructure/database/entities/holiday.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { EmployerTokenEntity } from '../../infrastructure/database/entities/employer-token.entity';
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity';
import { DocumentTypeEntity } from '../../infrastructure/database/entities/document-type.entity';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';
import { NotificationOutboxEntity } from '../../infrastructure/database/entities/notification-outbox.entity';
import { StudentDailyLogMaintenanceService } from './student-daily-log-maintenance.service';
import { StudentApplicationDocumentService } from './student-application-document.service';
import { StudentApplicationDraftService } from './student-application-draft.service';
import { StudentEmployerLinkService } from './student-employer-link.service';
import { StudentLogbookSubmissionService } from './student-logbook-submission.service';
import { StudentPdfService } from './student-pdf.service';
import { DocumentSource } from '../../domain/enums/document-source.enum';
import { ApplicationDocumentStatus } from '../../domain/enums/application-document-status.enum';
import { UserRole } from '../../domain/value-objects/role.vo';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';

describe('Student Focused Services & Unified Workflow UseCases', () => {
  const studentId = 'student-1';
  const departmentId = 'department-1';
  const now = new Date('2026-11-11T10:00:00.000Z');

  function createService() {
    const userRepo = { findOne: vi.fn() };
    const internshipRepo = {
      findOne: vi.fn(),
      find: vi.fn(),
      findAndCount: vi.fn(),
      create: vi.fn().mockImplementation((internship) => ({ ...internship })),
      save: vi.fn().mockImplementation(async (internship) => {
        internship.id ??= 'internship-new';
        return internship;
      }),
    };
    const companyRepo = {
      findOne: vi.fn(),
      create: vi.fn().mockImplementation((company) => ({ ...company })),
      save: vi.fn().mockImplementation(async (company) => ({ ...company, id: 'company-new' })),
    };
    const documentRepo = {
      find: vi.fn().mockResolvedValue([]),
      findOne: vi.fn(),
      create: vi.fn().mockImplementation((document) => ({ ...document })),
      save: vi.fn().mockImplementation(async (document) => {
        document.id ??= 'document-1';
        return document;
      }),
      delete: vi.fn().mockResolvedValue({ affected: 1 }),
    };
    const documentTypeRepo = { find: vi.fn().mockResolvedValue([]), findOne: vi.fn() };
    const holidayRepo = { find: vi.fn().mockResolvedValue([]) };
    const dailyLogRepo = {
      count: vi.fn().mockResolvedValue(0),
      find: vi.fn().mockResolvedValue([]),
      findOne: vi.fn(),
      create: vi.fn().mockImplementation((log) => ({ ...log })),
      save: vi.fn().mockImplementation(async (log) => log),
      delete: vi.fn().mockResolvedValue({ affected: 1 }),
      createQueryBuilder: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        getCount: vi.fn().mockResolvedValue(0),
      }),
    };
    const fileStorage = {
      save: vi.fn().mockResolvedValue('daily-logs/new-file.pdf'),
      delete: vi.fn().mockRejectedValue(new Error('Storage unavailable')),
    };
    const evaluationRepo = { findOne: vi.fn().mockResolvedValue(null) };
    const historyRepo = { findOne: vi.fn().mockResolvedValue(null), find: vi.fn().mockResolvedValue([]) };
    const tokenRepo = { findOne: vi.fn().mockResolvedValue(null), count: vi.fn().mockResolvedValue(0) };
    const employerLinkQueryRepository = {
      findInternshipWithContactDetails: vi.fn().mockImplementation((id) => internshipRepo.findOne({
        where: { id },
        relations: { company: true },
      })),
      countTokensCreatedAfter: vi.fn().mockResolvedValue(0),
    };
    const announcementRepo = { find: vi.fn().mockResolvedValue([]) };
    const calendarRepo = { find: vi.fn().mockResolvedValue([]) };
    const workingDaysCalc = {
      calculate: vi.fn().mockReturnValue({ workingDays: [], workingDaysCount: 0 }),
      validateWorkingDays: vi.fn(),
    };
    const dateProvider = { now: vi.fn().mockReturnValue(now) };
    const tokenGenerator = { generateRandomToken: vi.fn().mockReturnValue('plain-token') };
    const configProvider = {
      get: vi.fn().mockResolvedValue('https://portal.example.test,https://other.example.test'),
    };
    const departmentRepo = {
      findOne: vi.fn().mockResolvedValue({ minInternshipDays: 20, maxInternshipDays: 60 }),
    };
    const transactionManager = {
      save: vi.fn().mockImplementation(async (entityType, entity) => {
        const target = entity ?? entityType;
        if (entityType === InternshipEntity) {
          return internshipRepo.save(target);
        }
        return target;
      }),
      create: vi.fn().mockImplementation((entityType, data) => {
        if (entityType === InternshipEntity) {
          return internshipRepo.create(data);
        }
        return { ...data, __entityType: entityType };
      }),
      count: vi.fn().mockImplementation(async (entityType, opts) => {
        if (entityType === EmployerTokenEntity) {
          const createdAt = opts?.where?.createdAt;
          return employerLinkQueryRepository.countTokensCreatedAfter(
            opts?.where?.internshipId,
            createdAt?.value ?? createdAt,
          );
        }
        return 0;
      }),
      findOne: vi.fn().mockImplementation(async (entityType, opts) => {
        if (entityType === InternshipEntity) {
          const found = await employerLinkQueryRepository.findInternshipWithContactDetails(
            opts?.where?.id,
          );
          return found
            ? {
                departmentId,
                companyId: 'company-1',
                startDate: '2026-03-02T00:00:00.000Z',
                endDate: '2026-04-03T00:00:00.000Z',
                gradingData: {},
                locked: false,
                approvedAt: null,
                approvedBy: null,
                isPaidInternship: true,
                createdAt: now,
                updatedAt: now,
                ...found,
              }
            : null;
        }
        if (entityType === CompanyEntity) {
          const current = internshipRepo.findOne.mock.results[internshipRepo.findOne.mock.results.length - 1]?.value;
          const resolved = await current;
          return resolved?.company ?? null;
        }
        if (entityType === DepartmentEntity) {
          return departmentRepo.findOne(opts);
        }
        return null;
      }),
      find: vi.fn().mockImplementation(async (entityType, opts) => {
        if (entityType === InternshipEntity) {
          const existing = await internshipRepo.findOne(opts);
          if (!existing) return [];
          return [
            {
              departmentId,
              studentId,
              companyId: 'company-1',
              status: InternshipStatus.DRAFT,
              startDate: '2026-03-02T00:00:00.000Z',
              endDate: '2026-04-03T00:00:00.000Z',
              gradingData: {},
              locked: false,
              approvedAt: null,
              approvedBy: null,
              createdAt: now,
              updatedAt: now,
              ...existing,
            },
          ];
        }
        if (entityType === DocumentTypeEntity) {
          const rows = await documentTypeRepo.find(opts);
          return rows.map((row: any) => ({
            departmentId,
            description: null,
            templatePath: null,
            isRequired: row.isRequired ?? true,
            source: row.source ?? DocumentSource.EXTERNAL_UPLOAD,
            createdAt: now,
            updatedAt: now,
            ...row,
          }));
        }
        if (entityType === HolidayEntity) {
          return holidayRepo.find(opts);
        }
        return [];
      }),
      update: vi.fn().mockImplementation(async (entityType, _criteria, patch) => {
        if (entityType === InternshipEntity) {
          const current = internshipRepo.findOne.mock.results[internshipRepo.findOne.mock.results.length - 1]?.value;
          const resolved = await current;
          if (resolved && patch) {
            Object.assign(resolved, patch);
          }
        }
        return { affected: 1 };
      }),
      createQueryBuilder: vi.fn().mockImplementation(() => ({
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        getMany: () => documentRepo.find(),
      })),
    };
    const dataSource = {
      transaction: vi.fn().mockImplementation(async (callback) => callback(transactionManager)),
      getRepository: vi.fn().mockReturnValue(departmentRepo),
    };
    const completeInternshipUseCase = { execute: vi.fn().mockResolvedValue(undefined) };
    const generateApplicationFormUseCase = {
      execute: vi.fn().mockResolvedValue(Buffer.from('application pdf')),
    };
    const generateStajDefteriUseCase = { execute: vi.fn().mockResolvedValue(Buffer.from('pdf')) };
    const generateSicilFisiUseCase = { execute: vi.fn().mockResolvedValue(Buffer.from('sicil pdf')) };
    const generateZorunluStajBelgesiUseCase = {
      execute: vi.fn().mockResolvedValue(Buffer.from('certificate pdf')),
    };
    const dashboardService = new StudentDashboardService(
      new TypeOrmStudentDashboardQueryRepository(
        userRepo as any,
        internshipRepo as any,
        holidayRepo as any,
        dailyLogRepo as any,
        evaluationRepo as any,
        historyRepo as any,
        tokenRepo as any,
        announcementRepo as any,
        calendarRepo as any,
      ),
      workingDaysCalc as any,
      dateProvider as any,
    );
    const internshipQueryRepository = {
      findForCompanyName: (id: string) => internshipRepo.findOne({
        where: { id }, relations: { company: true },
      }),
      findPage: async (id: string, skip: number, take: number) => {
        const [items, total] = await internshipRepo.findAndCount({
          where: { studentId: id }, relations: { company: true }, order: { createdAt: 'DESC' }, skip, take,
        });
        return { items, total };
      },
      findDetail: (id: string) => internshipRepo.findOne({
        where: { id }, relations: { company: true, student: true, department: true },
      }),
      findHolidays: (id: string) => holidayRepo.find({
        where: [{ departmentId: id }, { departmentId: expect.anything() }],
      }),
      findDocuments: (id: string) => documentRepo.find({
        where: { internshipId: id }, relations: { documentType: true }, order: { uploadedAt: 'DESC' },
      }),
      findStatusHistory: (id: string) => historyRepo.find({
        where: { internshipId: id }, order: { changedAt: 'ASC' },
      }),
      findEvaluation: (id: string) => evaluationRepo.findOne({ where: { internshipId: id } }),
      findLatestEvaluationToken: (id: string, tokenType: EmployerTokenType) => tokenRepo.findOne({
        where: { internshipId: id, tokenType }, order: { createdAt: 'DESC' },
      }),
    };
    const internshipQueryService = new StudentInternshipQueryService(
      internshipQueryRepository as any,
      workingDaysCalc as any,
      dateProvider as any,
    );
    const logbookQueryRepository = {
      findInternship: (id: string) => internshipRepo.findOne({ where: { id } }),
      findHolidays: (departmentId: string | null) => holidayRepo.find({
        where: departmentId
          ? [{ departmentId }, { departmentId: expect.anything() }]
          : [{ departmentId: expect.anything() }],
      }),
      findDailyLogs: (id: string) => dailyLogRepo.find({
        where: { internshipId: id }, order: { logDate: 'ASC' },
      }),
    };
    const logbookQueryService = new StudentLogbookQueryService(
      logbookQueryRepository as any,
      workingDaysCalc as any,
    );
    const unitOfWork = new TypeOrmUnitOfWork(dataSource as any);
    const submitInternshipUseCase = new SubmitInternshipUseCase(
      unitOfWork,
      dateProvider as any,
      { log: vi.fn(), warn: vi.fn(), error: vi.fn() } as any,
    );
    const withdrawInternshipUseCase = new WithdrawInternshipUseCase(
      unitOfWork,
      dateProvider as any,
    );
    const toDomainInternship = (row: any): Internship =>
      new Internship(
        row.id ?? 'internship-1',
        row.departmentId ?? departmentId,
        row.studentId ?? studentId,
        row.companyId ?? 'company-1',
        row.status ?? InternshipStatus.DRAFT,
        new Date(row.startDate ?? '2026-03-01T00:00:00.000Z'),
        new Date(row.endDate ?? '2026-04-01T00:00:00.000Z'),
        row.gradingData ?? {},
        row.locked ?? false,
        row.approvedAt ?? null,
        row.approvedBy ?? null,
        row.createdAt ?? now,
        row.updatedAt ?? now,
        row.employerApprovalIp ?? null,
        row.employerApprovalTimestamp ?? null,
        row.commissionApprovalUserId ?? null,
        row.commissionApprovalTimestamp ?? null,
        row.employerLogsApprovedAt ?? null,
        row.academicFinalizedAt ?? null,
        row.academicFinalizedBy ?? null,
        row.isRemote ?? false,
        row.scope ?? null,
        row.scopeOtherNote ?? null,
        row.supervisor ?? null,
        row.academicNote ?? null,
        row.isPaidInternship !== false,
      );

    let lastLoadedLogInternship: any = null;
    const domainInternshipRepo = {
      findById: vi.fn(async (id: string) => {
        const found = await internshipRepo.findOne({ where: { id } });
        if (found) return toDomainInternship(found);
        if (lastLoadedLogInternship) {
          const fallback = lastLoadedLogInternship;
          lastLoadedLogInternship = null;
          return toDomainInternship({ id, ...fallback });
        }
        return null;
      }),
      update: vi.fn(async (updated: Internship) => {
        const current = internshipRepo.findOne.mock.results[internshipRepo.findOne.mock.results.length - 1]?.value;
        const resolved = await current;
        if (resolved) {
          resolved.status = updated.status;
          resolved.scope = updated.scope;
          resolved.scopeOtherNote = updated.scopeOtherNote;
          resolved.companyId = updated.companyId;
          resolved.startDate = updated.startDate;
          resolved.endDate = updated.endDate;
          await internshipRepo.save(resolved);
        }
        return updated;
      }),
    };

    const dailyLogMaintenanceRepository = {
      isInLogbookRevision: vi.fn().mockResolvedValue(false),
    };
    const domainDailyLogRepo = {
      findById: vi.fn(async (id: string) => {
        const row = await dailyLogRepo.findOne({ where: { id }, relations: { internship: true } });
        if (!row) return null;
        if (row.internship) lastLoadedLogInternship = row.internship;
        return new DailyLog(
          row.id,
          row.internshipId ?? 'internship-1',
          new Date(row.logDate ?? '2026-03-04T00:00:00.000Z'),
          row.content ?? 'Content',
          row.createdAt ?? now,
          row.updatedAt ?? now,
          Boolean(row.revisionRequested),
          row.department ?? null,
          row.attachmentStorageKey ?? null,
          Boolean(row.revisionFlagged),
          row.revisionNote ?? null,
        );
      }),
      create: vi.fn(async (log: DailyLog) => {
        const existing = await dailyLogRepo.findOne({
          where: { internshipId: log.internshipId, logDate: log.logDate },
        });
        if (existing) {
          throw { code: '23505' };
        }
        const created = dailyLogRepo.create({
          internshipId: log.internshipId,
          logDate: log.logDate,
          department: log.department,
          content: log.content,
          attachmentStorageKey: log.attachmentStorageKey,
          revisionFlagged: log.revisionFlagged,
          revisionRequested: log.revisionRequested,
        });
        const saved = await dailyLogRepo.save(created);
        return new DailyLog(
          saved.id,
          saved.internshipId,
          new Date(saved.logDate),
          saved.content,
          log.createdAt,
          log.updatedAt,
          Boolean(saved.revisionRequested),
          saved.department ?? null,
          saved.attachmentStorageKey ?? null,
          Boolean(saved.revisionFlagged),
          null,
        );
      }),
      update: vi.fn(async (log: DailyLog) => {
        const current = dailyLogRepo.findOne.mock.results[dailyLogRepo.findOne.mock.results.length - 1]?.value;
        const resolved = await current;
        if (resolved) {
          resolved.content = log.content;
          resolved.department = log.department;
          resolved.attachmentStorageKey = log.attachmentStorageKey;
          resolved.revisionFlagged = log.revisionFlagged;
          resolved.revisionRequested = log.revisionRequested;
          await dailyLogRepo.save(resolved);
        }
        return log;
      }),
      delete: vi.fn(async (id: string) => {
        await dailyLogRepo.delete({ id });
      }),
      isInLogbookRevision: (id: string) => dailyLogMaintenanceRepository.isInLogbookRevision(id),
    };
    const dailyLogMaintenanceService = new StudentDailyLogMaintenanceService(
      new CreateDailyLogUseCase(
        domainDailyLogRepo as any,
        domainInternshipRepo as any,
        dateProvider as any,
        fileStorage as any,
      ),
      new UpdateDailyLogUseCase(
        domainDailyLogRepo as any,
        domainInternshipRepo as any,
        dateProvider as any,
        fileStorage as any,
      ),
      new DeleteDailyLogUseCase(
        domainDailyLogRepo as any,
        domainInternshipRepo as any,
        fileStorage as any,
      ),
    );
    const domainAppDocRepo = {
      findById: vi.fn(async (id: string) => {
        const row = await documentRepo.findOne({ where: { id } });
        if (!row) return null;
        return new ApplicationDocument(
          row.id,
          row.internshipId ?? 'internship-24',
          row.documentTypeId ?? 'doc-type-1',
          row.filePath,
          row.originalFilename ?? 'doc.pdf',
          row.status ?? ApplicationDocumentStatus.PENDING,
          row.rejectionReason ?? null,
          row.versionNumber ?? 1,
          row.uploadedAt ?? now,
          row.updatedAt ?? now,
        );
      }),
      findLatestByInternshipAndType: vi.fn(async (iId: string, docTypeId: string) => {
        const row = await documentRepo.findOne({
          where: { internshipId: iId, documentTypeId: docTypeId },
          order: { versionNumber: 'DESC' },
        });
        if (!row) return null;
        return new ApplicationDocument(
          row.id ?? 'document-1',
          row.internshipId ?? iId,
          row.documentTypeId ?? docTypeId,
          row.filePath ?? 'old.pdf',
          row.originalFilename ?? 'old.pdf',
          row.status ?? ApplicationDocumentStatus.PENDING,
          row.rejectionReason ?? null,
          row.versionNumber ?? 1,
          row.uploadedAt ?? now,
          row.updatedAt ?? now,
        );
      }),
      create: vi.fn(async (doc: ApplicationDocument) => {
        const created = documentRepo.create({
          internshipId: doc.internshipId,
          documentTypeId: doc.documentTypeId,
          filePath: doc.filePath,
          originalFilename: doc.originalFilename,
          status: doc.status,
          rejectionReason: doc.rejectionReason,
          versionNumber: doc.versionNumber,
          uploadedAt: doc.uploadedAt,
        });
        const saved = await documentRepo.save(created);
        return new ApplicationDocument(
          saved.id,
          doc.internshipId,
          doc.documentTypeId,
          doc.filePath,
          doc.originalFilename,
          doc.status,
          doc.rejectionReason,
          doc.versionNumber,
          doc.uploadedAt,
          doc.updatedAt,
        );
      }),
      update: vi.fn(async (doc: ApplicationDocument) => {
        const created = documentRepo.create({
          internshipId: doc.internshipId,
          documentTypeId: doc.documentTypeId,
          filePath: doc.filePath,
          originalFilename: doc.originalFilename,
          status: doc.status,
          rejectionReason: doc.rejectionReason,
          versionNumber: doc.versionNumber,
          uploadedAt: doc.uploadedAt,
        });
        await documentRepo.save(created);
        return doc;
      }),
      delete: vi.fn(async (id: string) => {
        await documentRepo.delete({ id });
      }),
    };
    const domainDocTypeRepo = {
      findById: vi.fn(async (id: string) => {
        const row = await documentTypeRepo.findOne({ where: { id } });
        if (!row) return null;
        return { source: DocumentSource.EXTERNAL_UPLOAD, ...row };
      }),
    };
    const applicationDocumentService = new StudentApplicationDocumentService(
      new UploadApplicationDocumentUseCase(
        domainAppDocRepo as any,
        domainInternshipRepo as any,
        domainDocTypeRepo as any,
        fileStorage as any,
        dateProvider as any,
      ),
      new DeleteApplicationDocumentUseCase(
        domainAppDocRepo as any,
        domainInternshipRepo as any,
        fileStorage as any,
      ),
    );
    const applicationDraftService = new StudentApplicationDraftService(
      new TypeOrmStudentApplicationDraftRepository(
        internshipRepo as any,
        userRepo as any,
        companyRepo as any,
        holidayRepo as any,
        dailyLogRepo as any,
        departmentRepo as any,
      ),
      new CreateDraftInternshipUseCase(unitOfWork, dateProvider as any, workingDaysCalc as any),
      new UpdateDraftInternshipUseCase(
        domainInternshipRepo as any,
        dateProvider as any,
        unitOfWork,
        workingDaysCalc as any,
      ),
      dateProvider as any,
    );
    const employerLinkService = new StudentEmployerLinkService(
      new ResendEmployerEvaluationLinkUseCase(
        unitOfWork,
        tokenGenerator as any,
        configProvider as any,
        dateProvider as any,
        { log: vi.fn(), warn: vi.fn(), error: vi.fn() } as any,
      ),
    );

    const logbookSubmissionService = new StudentLogbookSubmissionService(
      new TypeOrmStudentLogbookSubmissionRepository(
        internshipRepo as any,
        holidayRepo as any,
        dailyLogRepo as any,
      ),
      workingDaysCalc as any,
      completeInternshipUseCase as any,
      generateStajDefteriUseCase as any,
      { log: vi.fn(), warn: vi.fn(), error: vi.fn() } as any,
    );
    const studentPdfService = new StudentPdfService(
      generateApplicationFormUseCase as any,
      generateStajDefteriUseCase as any,
      generateSicilFisiUseCase as any,
      generateZorunluStajBelgesiUseCase as any,
    );
    const service = {
      getDashboard: (id: string) => dashboardService.getDashboard(id),
      listInternships: (id: string, page = 1, limit = 20) =>
        internshipQueryService.listInternships(id, page, limit),
      getInternshipDetail: (id: string, sId: string) =>
        internshipQueryService.getInternshipDetail(id, sId),
      createDraft: async (sId: string, dto: any) => {
        const id = await applicationDraftService.createDraft(sId, dto);
        return service.getInternshipDetail(id, sId);
      },
      updateDraft: async (id: string, sId: string, dto: any) => {
        const updatedId = await applicationDraftService.updateDraft(id, sId, dto);
        return service.getInternshipDetail(updatedId, sId);
      },
      uploadDocument: (id: string, sId: string, docTypeId: string, file: any) =>
        applicationDocumentService.uploadDocument(id, sId, docTypeId, file),
      deleteDocument: (id: string, sId: string, docId: string) =>
        applicationDocumentService.deleteDocument(id, sId, docId),
      submitInternship: async (id: string, sId: string) => {
        await submitInternshipUseCase.execute({ internshipId: id, currentUserId: sId });
        return service.getInternshipDetail(id, sId);
      },
      withdrawInternship: async (id: string, sId: string) => {
        await withdrawInternshipUseCase.execute(id, sId);
        return { success: true, status: InternshipStatus.WITHDRAWN };
      },
      getDailyLogs: (id: string, sId: string) => logbookQueryService.getDailyLogs(id, sId),
      createDailyLog: (id: string, sId: string, dto: any, file?: any) =>
        dailyLogMaintenanceService.createDailyLog(id, sId, dto, file),
      updateDailyLog: (id: string, sId: string, dto: any, file?: any) =>
        dailyLogMaintenanceService.updateDailyLog(id, sId, dto, file),
      deleteDailyLog: (id: string, sId: string) =>
        dailyLogMaintenanceService.deleteDailyLog(id, sId),
      submitLogbook: (id: string, sId: string) =>
        logbookSubmissionService.submitLogbook(id, sId),
      resendEmployerLink: (id: string, sId: string) =>
        employerLinkService.resendEmployerLink(id, sId),
      getBasvuruFormuPdf: (id: string, sId: string) =>
        studentPdfService.generateApplicationForm(id, sId),
      getStajDefteriPdf: (id: string, sId: string) =>
        studentPdfService.generateLogbook(id, sId),
      getSicilFisiPdf: (id: string, sId: string) =>
        studentPdfService.generateSicilFisi(id, sId),
      getZorunluStajBelgesiPdf: async (id: string, sId: string) => {
        const companyName = await internshipQueryService.getCompanyNameForInternship(id, sId);
        return studentPdfService.generateMandatoryLetter(sId, companyName);
      },
      getPreApplicationZorunluStajBelgesiPdf: (sId: string) =>
        studentPdfService.generatePreApplicationMandatoryLetter(sId),
    };
    return {
      service,
      userRepo,
      internshipRepo,
      companyRepo,
      dataSource,
      completeInternshipUseCase,
      generateApplicationFormUseCase,
      generateStajDefteriUseCase,
      generateSicilFisiUseCase,
      generateZorunluStajBelgesiUseCase,
      transactionManager,
      departmentRepo,
      documentRepo,
      documentTypeRepo,
      holidayRepo,
      dailyLogRepo,
      dailyLogMaintenanceRepository,
      fileStorage,
      evaluationRepo,
      historyRepo,
      tokenRepo,
      employerLinkQueryRepository,
      tokenGenerator,
      configProvider,
      announcementRepo,
      calendarRepo,
      workingDaysCalc,
      dashboardService,
      internshipQueryService,
      logbookQueryService,
      dailyLogMaintenanceService,
    };
  }

  it('returns the existing not-found response when the student record is missing', async () => {
    const { service, userRepo, internshipRepo } = createService();
    userRepo.findOne.mockResolvedValue(null);

    await expect(service.getDashboard(studentId)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Öğrenci bulunamadı',
    });
    expect(internshipRepo.findOne).not.toHaveBeenCalled();
  });

  it('returns the student history, announcements, calendar, and matching term unchanged', async () => {
    const {
      service,
      userRepo,
      internshipRepo,
      announcementRepo,
      calendarRepo,
      holidayRepo,
    } = createService();
    userRepo.findOne.mockResolvedValue({ departmentId });
    internshipRepo.findOne.mockResolvedValue(null);
    internshipRepo.find.mockResolvedValue([
      {
        id: 'completed-1',
        status: InternshipStatus.COMPLETED,
        company: { name: 'Company A' },
        startDate: '2026-06-01',
        endDate: '2026-06-20',
      },
      {
        id: 'rejected-1',
        status: InternshipStatus.REJECTED,
        company: null,
        startDate: '2026-07-01',
        endDate: '2026-07-10',
      },
    ]);
    announcementRepo.find.mockResolvedValue([
      { id: 'announcement-1', title: 'Notice', content: 'Content', createdAt: now },
    ]);
    calendarRepo.find.mockResolvedValue([
      {
        id: 'term-1',
        termName: 'Fall',
        applicationStart: '2026-11-01T00:00:00.000Z',
        applicationEnd: '2026-11-20T00:00:00.000Z',
        internshipStart: '2027-01-01T00:00:00.000Z',
        internshipEnd: '2027-02-01T00:00:00.000Z',
      },
    ]);
    holidayRepo.find.mockResolvedValue([
      { id: 'holiday-1', name: 'Holiday', holidayDate: '2026-11-15' },
    ]);

    await expect(service.getDashboard(studentId)).resolves.toMatchObject({
      activeInternship: null,
      history: [
        {
          id: 'completed-1',
          status: InternshipStatus.COMPLETED,
          companyName: 'Company A',
          startDate: '2026-06-01',
          endDate: '2026-06-20',
          outcome: 'PASS',
        },
        {
          id: 'rejected-1',
          status: InternshipStatus.REJECTED,
          companyName: 'Belirtilmedi',
          startDate: '2026-07-01',
          endDate: '2026-07-10',
          outcome: 'FAIL',
        },
      ],
      announcements: [{ id: 'announcement-1', title: 'Notice', content: 'Content', createdAt: now }],
      upcomingCalendar: {
        terms: [
          {
            id: 'term-1',
            termName: 'Fall',
            applicationStart: '2026-11-01',
            applicationEnd: '2026-11-20',
            internshipStart: '2027-01-01',
            internshipEnd: '2027-02-01',
          },
        ],
        holidays: [{ id: 'holiday-1', name: 'Holiday', date: '2026-11-15' }],
        activeWindow: {
          termName: 'Fall',
          applicationStart: '2026-11-01',
          applicationEnd: '2026-11-20',
        },
      },
    });
    expect(internshipRepo.find).toHaveBeenCalledWith(
      expect.objectContaining({ order: { createdAt: 'DESC' } }),
    );
    expect(announcementRepo.find).toHaveBeenCalledWith(
      expect.objectContaining({ take: 5, order: { createdAt: 'DESC' } }),
    );
  });

  it('marks an ongoing internship ready when logged days meet calculated working days', async () => {
    const {
      service,
      userRepo,
      internshipRepo,
      dailyLogRepo,
      workingDaysCalc,
    } = createService();
    const startDate = '2026-11-02';
    const endDate = '2026-11-04';
    userRepo.findOne.mockResolvedValue({ departmentId });
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-1',
      studentId,
      departmentId,
      status: InternshipStatus.ONGOING,
      startDate,
      endDate,
      company: { name: 'Company B', isVerified: true },
    });
    internshipRepo.find.mockResolvedValue([]);
    workingDaysCalc.calculate.mockReturnValue({ workingDays: [], workingDaysCount: 2 });
    dailyLogRepo.count.mockResolvedValue(2);

    const dashboard = await service.getDashboard(studentId);

    expect(dashboard.activeInternship).toMatchObject({
      id: 'internship-1',
      status: InternshipStatus.ONGOING,
      totalWorkingDays: 2,
      companyName: 'Company B',
      companyIsVerified: true,
      nextAction: 'LOGBOOK_READY',
      revisionNote: null,
      employerEvaluationStatus: null,
      employerTokenExpiresAt: null,
    });
    expect(dailyLogRepo.count).toHaveBeenCalledWith({ where: { internshipId: 'internship-1' } });
  });

  it('clamps internship pagination and preserves the list response mapping', async () => {
    const { service, internshipRepo } = createService();
    const createdAt = new Date('2026-03-01T12:00:00.000Z');
    internshipRepo.findAndCount.mockResolvedValue([
      [
        {
          id: 'internship-2',
          status: InternshipStatus.ONGOING,
          company: { name: 'Company C', isVerified: 1 },
          startDate: '2026-03-01T00:00:00.000Z',
          endDate: '2026-03-20T00:00:00.000Z',
          isRemote: true,
          createdAt,
        },
      ],
      1,
    ]);

    await expect(service.listInternships(studentId, 0, 500)).resolves.toEqual({
      data: [
        {
          id: 'internship-2',
          status: InternshipStatus.ONGOING,
          companyName: 'Company C',
          companyIsVerified: true,
          startDate: '2026-03-01',
          endDate: '2026-03-20',
          isRemote: true,
          createdAt,
        },
      ],
      meta: { total: 1, page: 1, limit: 100, totalPages: 1 },
    });
    expect(internshipRepo.findAndCount).toHaveBeenCalledWith({
      where: { studentId },
      relations: { company: true },
      order: { createdAt: 'DESC' },
      skip: 0,
      take: 100,
    });
  });

  it('checks internship ownership before reading related detail data', async () => {
    const { service, internshipRepo, holidayRepo } = createService();
    internshipRepo.findOne.mockResolvedValue({ id: 'internship-3', studentId: 'other-student' });

    await expect(service.getInternshipDetail('internship-3', studentId)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Bu staj kaydına erişim izniniz yok',
    });
    expect(holidayRepo.find).not.toHaveBeenCalled();
  });

  it('returns not found before reading related data when an internship does not exist', async () => {
    const { service, internshipRepo, holidayRepo } = createService();
    internshipRepo.findOne.mockResolvedValue(null);

    await expect(service.getInternshipDetail('missing-internship', studentId)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Staj kaydı bulunamadı',
    });
    expect(holidayRepo.find).not.toHaveBeenCalled();
  });

  it('maps internship detail, related documents/history, evaluation, and token status', async () => {
    const {
      service,
      internshipRepo,
      documentRepo,
      historyRepo,
      evaluationRepo,
      tokenRepo,
      workingDaysCalc,
    } = createService();
    const createdAt = new Date('2026-03-01T12:00:00.000Z');
    const submittedAt = new Date('2026-03-22T12:00:00.000Z');
    const expiresAt = new Date('2026-04-01T00:00:00.000Z');
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-4',
      studentId,
      departmentId,
      status: InternshipStatus.COMPLETED,
      startDate: '2026-03-01T00:00:00.000Z',
      endDate: '2026-03-20T00:00:00.000Z',
      isRemote: false,
      isPaidInternship: false,
      scope: ['software'],
      scopeOtherNote: 'Existing note',
      academicNote: 'Reviewed',
      supervisor: 'Supervisor A',
      company: { id: 'company-1', name: 'Company D', isVerified: true },
      createdAt,
    });
    workingDaysCalc.calculate.mockReturnValue({ workingDays: [], workingDaysCount: 14 });
    documentRepo.find.mockResolvedValue([
      {
        id: 'document-1',
        documentTypeId: 'type-1',
        documentType: { name: 'Application' },
        originalFilename: 'application.pdf',
        filePath: 'internships/application.pdf',
        status: 'APPROVED',
        rejectionReason: null,
        versionNumber: 1,
        uploadedAt: createdAt,
      },
    ]);
    historyRepo.find.mockResolvedValue([
      {
        id: 'history-1',
        fromStatus: InternshipStatus.PENDING_EVALUATION,
        toStatus: InternshipStatus.COMPLETED,
        reason: 'PASS',
        changedAt: submittedAt,
      },
    ]);
    evaluationRepo.findOne.mockResolvedValue({
      employerName: 'Employer A',
      submittedAt,
      grades: { quality: 90 },
      comments: 'Good work',
    });
    tokenRepo.findOne.mockResolvedValue({ isUsed: false, expiresAt });

    await expect(service.getInternshipDetail('internship-4', studentId)).resolves.toMatchObject({
      id: 'internship-4',
      status: InternshipStatus.COMPLETED,
      startDate: '2026-03-01',
      endDate: '2026-03-20',
      totalWorkingDays: 14,
      hasInvalidDates: false,
      isRemote: false,
      isPaidInternship: false,
      scope: ['software'],
      academicNote: 'Reviewed',
      company: { id: 'company-1', name: 'Company D', isVerified: true },
      documents: [{ id: 'document-1', documentTypeName: 'Application', status: 'APPROVED' }],
      statusHistory: [{ id: 'history-1', toStatus: InternshipStatus.COMPLETED }],
      evaluation: {
        employerName: 'Employer A',
        submittedAt,
        grades: { quality: 90 },
        comments: 'Good work',
        academicOutcome: 'PASS',
      },
      employerEvaluationStatus: 'SUBMITTED',
      employerTokenExpiresAt: expiresAt.toISOString(),
      availablePdfs: {
        basvuruFormu: true,
        zorunluStajBelgesi: true,
        stajDefteri: true,
        sicilFisi: true,
      },
      createdAt,
    });
    expect(documentRepo.find).toHaveBeenCalledWith({
      where: { internshipId: 'internship-4' },
      relations: { documentType: true },
      order: { uploadedAt: 'DESC' },
    });
    expect(historyRepo.find).toHaveBeenCalledWith({
      where: { internshipId: 'internship-4' },
      order: { changedAt: 'ASC' },
    });
    expect(evaluationRepo.findOne).toHaveBeenCalledWith({ where: { internshipId: 'internship-4' } });
    expect(tokenRepo.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-4', tokenType: 'EVALUATION' },
      order: { createdAt: 'DESC' },
    });
  });

  it('marks invalid internship dates when working-day calculation throws', async () => {
    const { service, internshipRepo, workingDaysCalc } = createService();
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-5',
      studentId,
      status: InternshipStatus.ONGOING,
      startDate: '2026-03-01T00:00:00.000Z',
      endDate: '2026-03-20T00:00:00.000Z',
      company: {},
    });
    workingDaysCalc.calculate.mockImplementation(() => {
      throw new Error('Existing calculator failure');
    });

    const detail = await service.getInternshipDetail('internship-5', studentId);

    expect(detail).toMatchObject({ hasInvalidDates: true, totalWorkingDays: 0 });
  });

  it('reports an unused expired employer token as expired', async () => {
    const { service, internshipRepo, tokenRepo } = createService();
    const expiresAt = new Date('2026-10-01T00:00:00.000Z');
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-6',
      studentId,
      status: InternshipStatus.ONGOING,
      startDate: '2026-03-01T00:00:00.000Z',
      endDate: '2026-03-20T00:00:00.000Z',
      company: {},
    });
    tokenRepo.findOne.mockResolvedValue({ isUsed: false, expiresAt });

    const detail = await service.getInternshipDetail('internship-6', studentId);

    expect(detail).toMatchObject({
      employerEvaluationStatus: 'EXPIRED',
      employerTokenExpiresAt: expiresAt.toISOString(),
    });
  });

  it('does not treat a revoked isUsed token without active evaluation as SUBMITTED', async () => {
    const { service, internshipRepo, evaluationRepo, tokenRepo } = createService();
    const expiresAt = new Date('2026-10-01T00:00:00.000Z');
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-6b',
      studentId,
      status: InternshipStatus.ONGOING,
      startDate: '2026-03-01T00:00:00.000Z',
      endDate: '2026-03-20T00:00:00.000Z',
      company: {},
    });
    evaluationRepo.findOne.mockResolvedValue(null);
    tokenRepo.findOne.mockResolvedValue({ isUsed: true, expiresAt });

    const detail = await service.getInternshipDetail('internship-6b', studentId);

    expect(detail).toMatchObject({
      employerEvaluationStatus: null,
      employerTokenExpiresAt: expiresAt.toISOString(),
    });
  });

  it('checks logbook internship ownership before reading holidays or logs', async () => {
    const { service, internshipRepo, holidayRepo, dailyLogRepo } = createService();
    internshipRepo.findOne.mockResolvedValue({ id: 'internship-7', studentId: 'other-student' });

    await expect(service.getDailyLogs('internship-7', studentId)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Erişim reddedildi',
    });
    expect(holidayRepo.find).not.toHaveBeenCalled();
    expect(dailyLogRepo.find).not.toHaveBeenCalled();
  });

  it('maps scheduled workdays to filled and empty logbook entries', async () => {
    const { service, internshipRepo, dailyLogRepo, workingDaysCalc } = createService();
    const dayOne = new Date('2026-03-02T00:00:00.000Z');
    const dayTwo = new Date('2026-03-03T00:00:00.000Z');
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-8',
      studentId,
      departmentId,
      startDate: '2026-03-02T00:00:00.000Z',
      endDate: '2026-03-03T00:00:00.000Z',
    });
    workingDaysCalc.calculate.mockReturnValue({
      workingDays: [dayOne, dayTwo],
      workingDaysCount: 2,
    });
    dailyLogRepo.find.mockResolvedValue([
      {
        id: 'log-1',
        logDate: dayTwo,
        revisionFlagged: false,
        revisionRequested: true,
        revisionNote: 'Please clarify the work performed',
        department: 'Engineering',
        content: 'Implemented a report',
        attachmentStorageKey: 'daily-logs/log-1.pdf',
      },
    ]);

    await expect(service.getDailyLogs('internship-8', studentId)).resolves.toEqual([
      {
        dayNumber: 1,
        date: '2026-03-02',
        id: null,
        isFilled: false,
        isRevisionFlagged: false,
        revisionNote: null,
        department: null,
        content: '',
        attachmentStorageKey: null,
        attachmentUrl: null,
      },
      {
        dayNumber: 2,
        date: '2026-03-03',
        id: 'log-1',
        isFilled: true,
        isRevisionFlagged: true,
        revisionNote: 'Please clarify the work performed',
        department: 'Engineering',
        content: 'Implemented a report',
        attachmentStorageKey: 'daily-logs/log-1.pdf',
        attachmentUrl: '/api/v1/daily-logs/log-1/attachment',
      },
    ]);
    expect(dailyLogRepo.find).toHaveBeenCalledWith({
      where: { internshipId: 'internship-8' },
      order: { logDate: 'ASC' },
    });
  });

  it('returns no scheduled logbook days for reversed internship dates', async () => {
    const { service, internshipRepo, dailyLogRepo, workingDaysCalc } = createService();
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-9',
      studentId,
      startDate: '2026-03-20T00:00:00.000Z',
      endDate: '2026-03-01T00:00:00.000Z',
    });

    await expect(service.getDailyLogs('internship-9', studentId)).resolves.toEqual([]);
    expect(workingDaysCalc.calculate).not.toHaveBeenCalled();
    expect(dailyLogRepo.find).toHaveBeenCalledWith({
      where: { internshipId: 'internship-9' },
      order: { logDate: 'ASC' },
    });
  });

  it('rejects withdrawal when the internship does not exist or belongs to another student', async () => {
    const { service, internshipRepo, transactionManager } = createService();
    internshipRepo.findOne.mockResolvedValue(null);
    await expect(service.withdrawInternship('missing', studentId)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });

    internshipRepo.findOne.mockResolvedValue({ id: 'foreign', studentId: 'other-student', status: InternshipStatus.DRAFT });
    await expect(service.withdrawInternship('foreign', studentId)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(transactionManager.update).not.toHaveBeenCalled();
  });

  it('rejects withdrawal outside allowed pre-approval states before mutating state', async () => {
    const { service, internshipRepo, transactionManager } = createService();
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-10',
      studentId,
      status: InternshipStatus.ONGOING,
    });

    await expect(service.withdrawInternship('internship-10', studentId)).rejects.toMatchObject({
      code: 'INVALID_STATE_TRANSITION',
    });
    expect(transactionManager.update).not.toHaveBeenCalled();
  });

  it.each([
    InternshipStatus.DRAFT,
    InternshipStatus.PENDING_EMPLOYER,
    InternshipStatus.PENDING_COMMISSION,
    InternshipStatus.REVISION_REQUESTED,
  ])(
    'withdraws a %s internship to WITHDRAWN, revokes unused tokens, and writes history in one transaction',
    async (oldStatus) => {
      const { service, internshipRepo, dataSource, transactionManager } = createService();
      const internship = {
        id: 'internship-11',
        studentId,
        status: oldStatus,
        locked: false,
      };
      internshipRepo.findOne.mockResolvedValue(internship);

      await expect(service.withdrawInternship('internship-11', studentId)).resolves.toEqual({
        success: true,
        status: InternshipStatus.WITHDRAWN,
      });

      expect(internship).toMatchObject({ status: InternshipStatus.WITHDRAWN, locked: true });
      expect(dataSource.transaction).toHaveBeenCalledTimes(1);
      expect(transactionManager.update).toHaveBeenCalledWith(
        InternshipEntity,
        { id: 'internship-11' },
        expect.objectContaining({ status: InternshipStatus.WITHDRAWN, locked: true }),
      );
      expect(transactionManager.update).toHaveBeenCalledWith(
        EmployerTokenEntity,
        { internshipId: 'internship-11', isUsed: false },
        { isUsed: true, usedAt: now, consumedAt: now },
      );
      expect(transactionManager.create).toHaveBeenCalledWith(
        InternshipStatusHistoryEntity,
        expect.objectContaining({
          internshipId: 'internship-11',
          fromStatus: oldStatus,
          toStatus: InternshipStatus.WITHDRAWN,
          reason: 'Başvuru öğrenci tarafından geri çekildi.',
          changedBy: studentId,
          changedAt: now,
        }),
      );
      expect(transactionManager.save).toHaveBeenCalledWith(
        InternshipStatusHistoryEntity,
        expect.objectContaining({ __entityType: InternshipStatusHistoryEntity }),
      );
    },
  );

  it('updates an owned log in logbook-revision ONGOING mode and clears existing revision flags', async () => {
    const { service, dailyLogRepo, fileStorage } = createService();
    const logDate = new Date('2026-03-03T00:00:00.000Z');
    const log = {
      id: 'log-2',
      internshipId: 'internship-12',
      logDate,
      department: 'Old department',
      content: 'Old content',
      attachmentStorageKey: 'daily-logs/old.pdf',
      revisionFlagged: true,
      revisionRequested: false,
      internship: { studentId, status: InternshipStatus.ONGOING },
    };
    dailyLogRepo.findOne.mockResolvedValue(log);

    await expect(
      service.updateDailyLog('log-2', studentId, {
        content: 'Updated content',
        department: 'New department',
      } as any),
    ).resolves.toEqual({
      id: 'log-2',
      date: '2026-03-03',
      department: 'New department',
      content: 'Updated content',
      attachmentStorageKey: 'daily-logs/old.pdf',
    });
    expect(dailyLogRepo.findOne).toHaveBeenCalledWith({
      where: { id: 'log-2' },
      relations: { internship: true },
    });
    expect(log).toMatchObject({
      content: 'Updated content',
      department: 'New department',
      revisionFlagged: false,
      revisionRequested: false,
    });
    expect(fileStorage.save).not.toHaveBeenCalled();
  });

  it('creates an owned log on an allowed weekday and preserves its response fields', async () => {
    const { service, internshipRepo, dailyLogRepo, fileStorage } = createService();
    const internship = {
      id: 'internship-13',
      studentId,
      status: InternshipStatus.ONGOING,
      startDate: '2026-03-01T00:00:00.000Z',
      endDate: '2026-03-10T00:00:00.000Z',
    };
    const savedLog = {
      id: 'log-6',
      internshipId: 'internship-13',
      logDate: new Date('2026-03-02T00:00:00.000Z'),
      department: null,
      content: 'Completed a task',
      attachmentStorageKey: 'daily-logs/new-file.pdf',
    };
    internshipRepo.findOne.mockResolvedValue(internship);
    dailyLogRepo.findOne.mockResolvedValue(null);
    dailyLogRepo.save.mockResolvedValue(savedLog);
    const file = {
      originalname: 'Daily Log.PDF',
      mimetype: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\nfile contents'),
    } as Express.Multer.File;

    await expect(
      service.createDailyLog(
        'internship-13',
        studentId,
        { date: '2026-03-02', department: '', content: 'Completed a task' } as any,
        file,
      ),
    ).resolves.toEqual({
      id: 'log-6',
      internshipId: 'internship-13',
      date: '2026-03-02',
      department: null,
      content: 'Completed a task',
      attachmentStorageKey: 'daily-logs/new-file.pdf',
    });
    expect(dailyLogRepo.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-13', logDate: new Date('2026-03-02T00:00:00.000Z') },
    });
    expect(dailyLogRepo.create).toHaveBeenCalledWith({
      internshipId: 'internship-13',
      logDate: new Date('2026-03-02T00:00:00.000Z'),
      department: null,
      content: 'Completed a task',
      attachmentStorageKey: 'daily-logs/new-file.pdf',
      revisionFlagged: false,
      revisionRequested: false,
    });
    expect(fileStorage.save).toHaveBeenCalledWith(
      file.buffer,
      'daily-logs',
      expect.stringMatching(/^[0-9a-f-]+\.pdf$/i),
    );
  });

  it('rejects a weekend daily-log date before looking for a duplicate', async () => {
    const { service, internshipRepo, dailyLogRepo } = createService();
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-14',
      studentId,
      status: InternshipStatus.ONGOING,
      startDate: '2026-03-01T00:00:00.000Z',
      endDate: '2026-03-10T00:00:00.000Z',
    });

    await expect(
      service.createDailyLog('internship-14', studentId, { date: '2026-03-07', content: 'Weekend' } as any),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Hafta sonu günlerine staj günlüğü girilemez',
    });
    expect(dailyLogRepo.findOne).not.toHaveBeenCalled();
    expect(dailyLogRepo.save).not.toHaveBeenCalled();
  });

  it('rejects a duplicate daily-log date after date and weekday validation', async () => {
    const { service, internshipRepo, dailyLogRepo } = createService();
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-15',
      studentId,
      status: InternshipStatus.ONGOING,
      startDate: '2026-03-01T00:00:00.000Z',
      endDate: '2026-03-10T00:00:00.000Z',
    });
    dailyLogRepo.findOne.mockResolvedValue({ id: 'existing-log' });

    await expect(
      service.createDailyLog('internship-15', studentId, { date: '2026-03-02', content: 'Duplicate' } as any),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
    });
    expect(dailyLogRepo.save).not.toHaveBeenCalled();
  });

  it('deletes an owned ongoing log even when stored attachment deletion fails', async () => {
    const { service, dailyLogRepo, fileStorage } = createService();
    dailyLogRepo.findOne.mockResolvedValue({
      id: 'log-3',
      attachmentStorageKey: 'daily-logs/old.pdf',
      internship: { studentId, status: InternshipStatus.ONGOING },
    });

    await expect(service.deleteDailyLog('log-3', studentId)).resolves.toEqual({ success: true });

    expect(fileStorage.delete).toHaveBeenCalledWith('daily-logs/old.pdf');
    expect(dailyLogRepo.delete).toHaveBeenCalledWith({ id: 'log-3' });
  });

  it('stores a replacement attachment and returns the new storage key', async () => {
    const { service, dailyLogRepo, fileStorage } = createService();
    const log = {
      id: 'log-5',
      logDate: new Date('2026-03-05T00:00:00.000Z'),
      content: 'Existing content',
      attachmentStorageKey: 'daily-logs/old.pdf',
      revisionFlagged: false,
      revisionRequested: false,
      internship: { studentId, status: InternshipStatus.ONGOING },
    };
    const file = {
      originalname: 'Updated.PDF',
      mimetype: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\nfile contents'),
    } as Express.Multer.File;
    dailyLogRepo.findOne.mockResolvedValue(log);

    await expect(service.updateDailyLog('log-5', studentId, {} as any, file)).resolves.toMatchObject({
      id: 'log-5',
      date: '2026-03-05',
      attachmentStorageKey: 'daily-logs/new-file.pdf',
    });
    expect(fileStorage.save).toHaveBeenCalledWith(
      file.buffer,
      'daily-logs',
      expect.stringMatching(/^[0-9a-f-]+\.pdf$/i),
    );
  });

  it('rejects daily-log edits when the internship is not ongoing and no revision is flagged', async () => {
    const { service, dailyLogRepo } = createService();
    dailyLogRepo.findOne.mockResolvedValue({
      id: 'log-4',
      internship: {
        studentId,
        status: InternshipStatus.PENDING_EVALUATION,
      },
      revisionFlagged: false,
      revisionRequested: false,
    });

    await expect(service.updateDailyLog('log-4', studentId, {} as any)).rejects.toMatchObject({
      code: 'INVALID_STATE_TRANSITION',
    });
    expect(dailyLogRepo.save).not.toHaveBeenCalled();
  });

  it('blocks unflagged edits, deletes, and new log creation during ONGOING logbook revision (D4)', async () => {
    const { service, internshipRepo, dailyLogRepo, dailyLogMaintenanceRepository } = createService();
    const log = {
      id: 'log-unflagged',
      internshipId: 'internship-rev-1',
      logDate: new Date('2026-03-04T00:00:00.000Z'),
      revisionFlagged: false,
      revisionRequested: false,
      internship: { studentId, status: InternshipStatus.ONGOING },
    };
    dailyLogRepo.findOne.mockResolvedValueOnce(log);
    dailyLogMaintenanceRepository.isInLogbookRevision.mockResolvedValueOnce(true);
    await expect(service.updateDailyLog('log-unflagged', studentId, { content: 'Edit' } as any))
      .rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });

    dailyLogRepo.findOne.mockResolvedValueOnce(log);
    dailyLogMaintenanceRepository.isInLogbookRevision.mockResolvedValueOnce(true);
    await expect(service.deleteDailyLog('log-unflagged', studentId))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });

    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-rev-1',
      studentId,
      status: InternshipStatus.ONGOING,
      startDate: '2026-03-01T00:00:00.000Z',
      endDate: '2026-03-10T00:00:00.000Z',
    });
    dailyLogMaintenanceRepository.isInLogbookRevision.mockResolvedValueOnce(true);
    await expect(
      service.createDailyLog('internship-rev-1', studentId, { date: '2026-03-05', content: 'New' } as any),
    ).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });
  });

  it('blocks logbook submission and reports the existing missing-day list', async () => {
    const { service, internshipRepo, workingDaysCalc, dailyLogRepo, completeInternshipUseCase } = createService();
    const workingDays = [
      new Date('2026-03-02T00:00:00.000Z'),
      new Date('2026-03-03T00:00:00.000Z'),
      new Date('2026-03-04T00:00:00.000Z'),
    ];
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-16',
      studentId,
      departmentId,
      status: InternshipStatus.ONGOING,
      startDate: '2026-03-02T00:00:00.000Z',
      endDate: '2026-03-04T00:00:00.000Z',
    });
    workingDaysCalc.calculate.mockReturnValue({ workingDays, workingDaysCount: 3 });
    dailyLogRepo.find.mockResolvedValue([{ logDate: workingDays[1] }]);

    await expect(service.submitLogbook('internship-16', studentId)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Defter teslim edilemedi. Eksik günler var: 2026-03-02, 2026-03-04',
    });
    expect(completeInternshipUseCase.execute).not.toHaveBeenCalled();
  });

  it('completes logbook submission then reports whether the student PDF was generated', async () => {
    const {
      service,
      internshipRepo,
      workingDaysCalc,
      dailyLogRepo,
      completeInternshipUseCase,
      generateStajDefteriUseCase,
    } = createService();
    const workingDays = [
      new Date('2026-03-02T00:00:00.000Z'),
      new Date('2026-03-03T00:00:00.000Z'),
    ];
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-17',
      studentId,
      departmentId,
      status: InternshipStatus.ONGOING,
      startDate: '2026-03-02T00:00:00.000Z',
      endDate: '2026-03-03T00:00:00.000Z',
    });
    workingDaysCalc.calculate.mockReturnValue({ workingDays, workingDaysCount: 2 });
    dailyLogRepo.find.mockResolvedValue(workingDays.map((logDate) => ({ logDate })));

    await expect(service.submitLogbook('internship-17', studentId)).resolves.toEqual({
      success: true,
      status: InternshipStatus.PENDING_EVALUATION,
      stajDefteriGenerated: true,
    });
    expect(completeInternshipUseCase.execute).toHaveBeenCalledWith('internship-17', studentId);
    expect(generateStajDefteriUseCase.execute).toHaveBeenCalledWith(
      'internship-17',
      studentId,
      'STUDENT',
    );
    expect(completeInternshipUseCase.execute.mock.invocationCallOrder[0]).toBeLessThan(
      generateStajDefteriUseCase.execute.mock.invocationCallOrder[0],
    );
  });

  it('reports PDF compilation failures accurately after committing completion and allows safe idempotent retry without duplicate workflow transition', async () => {
    const {
      service,
      internshipRepo,
      workingDaysCalc,
      dailyLogRepo,
      completeInternshipUseCase,
      generateStajDefteriUseCase,
    } = createService();
    const workingDay = new Date('2026-03-02T00:00:00.000Z');
    internshipRepo.findOne.mockResolvedValueOnce({
      id: 'internship-18',
      studentId,
      status: InternshipStatus.ONGOING,
      startDate: '2026-03-02T00:00:00.000Z',
      endDate: '2026-03-02T00:00:00.000Z',
    });
    workingDaysCalc.calculate.mockReturnValue({ workingDays: [workingDay], workingDaysCount: 1 });
    dailyLogRepo.find.mockResolvedValue([{ logDate: workingDay }]);
    generateStajDefteriUseCase.execute.mockRejectedValueOnce(new Error('PDF compiler unavailable'));

    await expect(service.submitLogbook('internship-18', studentId)).rejects.toMatchObject({
      code: 'LOGBOOK_SUBMITTED_PDF_GENERATION_FAILED',
    });
    expect(completeInternshipUseCase.execute).toHaveBeenCalledTimes(1);
    expect(completeInternshipUseCase.execute).toHaveBeenCalledWith('internship-18', studentId);

    // Safe retry when already in PENDING_EVALUATION does not re-execute CompleteInternshipUseCase
    internshipRepo.findOne.mockResolvedValueOnce({
      id: 'internship-18',
      studentId,
      status: InternshipStatus.PENDING_EVALUATION,
      startDate: '2026-03-02T00:00:00.000Z',
      endDate: '2026-03-02T00:00:00.000Z',
    });
    generateStajDefteriUseCase.execute.mockResolvedValueOnce(Buffer.from('recovered pdf'));

    await expect(service.submitLogbook('internship-18', studentId)).resolves.toEqual({
      success: true,
      status: InternshipStatus.PENDING_EVALUATION,
      stajDefteriGenerated: true,
    });
    expect(completeInternshipUseCase.execute).toHaveBeenCalledTimes(1);
  });

  it.each([InternshipStatus.DRAFT, InternshipStatus.REVISION_REQUESTED])(
    'submits a complete %s application and records status history and academic notifications',
    async (sourceStatus) => {
      const {
        service,
        internshipRepo,
        dataSource,
        transactionManager,
        holidayRepo,
      } = createService();
      const internship = {
        id: 'internship-19',
        studentId,
        departmentId,
        status: sourceStatus,
        startDate: '2026-03-02T00:00:00.000Z',
        endDate: '2026-03-31T00:00:00.000Z',
      };
      internshipRepo.findOne.mockResolvedValue(internship);
      const baseFind = transactionManager.find.getMockImplementation()!;
      transactionManager.find.mockImplementation(async (entityType: unknown, opts: unknown) => {
        if (entityType === UserEntity) {
          return [{ email: 'academic@example.test' }];
        }
        return baseFind(entityType, opts);
      });
      vi.spyOn(service, 'getInternshipDetail').mockResolvedValue({} as any);

      await expect(service.submitInternship(internship.id, studentId)).resolves.toEqual({});

      expect(holidayRepo.find).toHaveBeenCalledOnce();
      expect(holidayRepo.find.mock.calls[0][0].where[0]).toEqual({ departmentId });
      expect(dataSource.transaction).toHaveBeenCalledOnce();
      expect(transactionManager.update).toHaveBeenCalledWith(
        InternshipEntity,
        { id: internship.id },
        expect.objectContaining({ status: InternshipStatus.PENDING_COMMISSION }),
      );
      expect(internship.status).toBe(InternshipStatus.PENDING_COMMISSION);
      expect(transactionManager.create).toHaveBeenCalledWith(
        InternshipStatusHistoryEntity,
        expect.objectContaining({
          internshipId: internship.id,
          fromStatus: sourceStatus,
          toStatus: InternshipStatus.PENDING_COMMISSION,
          changedBy: studentId,
          changedAt: now,
        }),
      );
      expect(transactionManager.find).toHaveBeenCalledWith(
        UserEntity,
        expect.objectContaining({
          where: { role: UserRole.ACADEMIC, departmentId, isActive: true },
        }),
      );
      expect(transactionManager.save).toHaveBeenCalledWith(
        NotificationOutboxEntity,
        expect.objectContaining({
          recipientEmail: 'academic@example.test',
          status: 'PENDING',
        }),
      );
    },
  );

  it('rejects submission when a required external document is missing', async () => {
    const { service, internshipRepo, documentTypeRepo, documentRepo, transactionManager } = createService();
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-20',
      studentId,
      departmentId,
      status: InternshipStatus.REVISION_REQUESTED,
      startDate: '2026-03-02T00:00:00.000Z',
      endDate: '2026-03-31T00:00:00.000Z',
    });
    documentTypeRepo.find.mockResolvedValue([
      {
        id: 'document-type-1',
        name: 'Zorunlu Belge',
        source: DocumentSource.EXTERNAL_UPLOAD,
        allowedFileTypes: ['application/pdf'],
        maxFileSize: 5 * 1024 * 1024,
      },
    ]);
    documentRepo.find.mockResolvedValue([]);

    await expect(service.submitInternship('internship-20', studentId)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Zorunlu belge eksik: Zorunlu Belge',
    });
    expect(transactionManager.update).not.toHaveBeenCalled();
  });

  it('preserves the student ownership check before submission side effects', async () => {
    const { service, internshipRepo, transactionManager } = createService();
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-21',
      studentId: 'another-student',
      status: InternshipStatus.DRAFT,
    });

    await expect(service.submitInternship('internship-21', studentId)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(transactionManager.update).not.toHaveBeenCalled();
  });

  it('uploads a new versioned application document and returns the stored document details', async () => {
    const { service, internshipRepo, documentTypeRepo, documentRepo, fileStorage } = createService();
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-22',
      studentId,
      status: InternshipStatus.REVISION_REQUESTED,
    });
    documentTypeRepo.findOne.mockResolvedValue({ id: 'document-type-1' });
    documentRepo.findOne.mockResolvedValue({ versionNumber: 3 });
    const file = {
      originalname: 'transcript.PDF',
      mimetype: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\npdf contents'),
    } as Express.Multer.File;

    await expect(service.uploadDocument('internship-22', studentId, 'document-type-1', file)).resolves.toEqual({
      id: 'document-1',
      filePath: 'daily-logs/new-file.pdf',
      originalFilename: 'transcript.PDF',
      versionNumber: 4,
      status: ApplicationDocumentStatus.PENDING,
    });
    expect(fileStorage.save).toHaveBeenCalledWith(
      file.buffer,
      'application-documents',
      expect.stringMatching(/^[0-9a-f-]+\.pdf$/i),
    );
    expect(documentRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        internshipId: 'internship-22',
        documentTypeId: 'document-type-1',
        filePath: 'daily-logs/new-file.pdf',
        originalFilename: 'transcript.PDF',
        status: ApplicationDocumentStatus.PENDING,
        rejectionReason: null,
        versionNumber: 4,
        uploadedAt: now,
      }),
    );
  });

  it('rejects application document upload before storage when the internship state does not allow it', async () => {
    const { service, internshipRepo, documentTypeRepo, fileStorage } = createService();
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-23',
      studentId,
      status: InternshipStatus.PENDING_EVALUATION,
    });

    await expect(
      service.uploadDocument('internship-23', studentId, 'document-type-1', {} as Express.Multer.File),
    ).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });
    expect(documentTypeRepo.findOne).not.toHaveBeenCalled();
    expect(fileStorage.save).not.toHaveBeenCalled();
  });

  it('rejects mismatched or disallowed file extensions on student uploads before writing storage', async () => {
    const { service, internshipRepo, documentTypeRepo, dailyLogRepo, fileStorage } = createService();
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-23b',
      studentId,
      status: InternshipStatus.ONGOING,
      startDate: '2026-03-01T00:00:00.000Z',
      endDate: '2026-03-10T00:00:00.000Z',
    });
    dailyLogRepo.findOne.mockResolvedValue(null);

    await expect(
      service.createDailyLog(
        'internship-23b',
        studentId,
        { date: '2026-03-02', content: 'Log entry' } as any,
        {
          originalname: 'payload.html',
          mimetype: 'application/pdf',
          buffer: Buffer.from('%PDF-1.4\nvalid-prefix'),
        } as Express.Multer.File,
      ),
    ).rejects.toMatchObject({ code: 'FILE_TYPE_NOT_ALLOWED' });

    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-23c',
      studentId,
      status: InternshipStatus.DRAFT,
    });
    documentTypeRepo.findOne.mockResolvedValue({ id: 'document-type-1' });

    await expect(
      service.uploadDocument('internship-23c', studentId, 'document-type-1', {
        originalname: 'payload.html',
        mimetype: 'application/pdf',
        buffer: Buffer.from('%PDF-1.4\nvalid-prefix'),
      } as Express.Multer.File),
    ).rejects.toMatchObject({ code: 'FILE_TYPE_NOT_ALLOWED' });

    expect(fileStorage.save).not.toHaveBeenCalled();
  });

  it('deletes the application document row even when stored-file deletion fails', async () => {
    const { service, internshipRepo, documentRepo, fileStorage } = createService();
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-24',
      studentId,
      status: InternshipStatus.DRAFT,
    });
    documentRepo.findOne.mockResolvedValue({
      id: 'document-24',
      filePath: 'application-documents/document-24.pdf',
    });

    await expect(service.deleteDocument('internship-24', studentId, 'document-24')).resolves.toEqual({
      success: true,
    });
    expect(fileStorage.delete).toHaveBeenCalledWith('application-documents/document-24.pdf');
    expect(documentRepo.delete).toHaveBeenCalledWith({ id: 'document-24' });
  });

  it('creates a draft with the current student department and existing defaults', async () => {
    const { service, userRepo, internshipRepo, companyRepo } = createService();
    userRepo.findOne.mockResolvedValue({ id: studentId, departmentId });
    vi.spyOn(service, 'getInternshipDetail').mockResolvedValue({ id: 'internship-new' } as any);

    await expect(
      service.createDraft(studentId, { companyId: 'company-1' } as any),
    ).resolves.toEqual({ id: 'internship-new' });

    expect(userRepo.findOne).toHaveBeenCalledWith({ where: { id: studentId } });
    expect(companyRepo.findOne).not.toHaveBeenCalled();
    expect(internshipRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        departmentId,
        studentId,
        companyId: 'company-1',
        status: InternshipStatus.DRAFT,
        isRemote: false,
        isPaidInternship: true,
        scope: [],
        scopeOtherNote: null,
        supervisor: null,
        locked: false,
      }),
    );
  });

  it('blocks creating a draft when the student already has an active internship', async () => {
    const { service, internshipRepo, userRepo } = createService();
    userRepo.findOne.mockResolvedValue({ id: studentId, departmentId });
    internshipRepo.findOne.mockResolvedValue({ id: 'active-internship' });

    await expect(service.createDraft(studentId, { companyId: 'company-1' } as any)).rejects.toMatchObject({
      code: 'DUPLICATE_APPLICATION',
    });
  });

  it('returns a revision-requested draft to DRAFT when the student edits it', async () => {
    const { service, internshipRepo, companyRepo } = createService();
    const internship = {
      id: 'internship-25',
      studentId,
      departmentId,
      status: InternshipStatus.REVISION_REQUESTED,
      scope: [],
      scopeOtherNote: null,
    };
    internshipRepo.findOne.mockResolvedValue(internship);
    vi.spyOn(service, 'getInternshipDetail').mockResolvedValue({ id: internship.id } as any);

    await expect(
      service.updateDraft(internship.id, studentId, {
        scope: ['software'],
        scopeOtherNote: 'Current note',
      } as any),
    ).resolves.toEqual({ id: internship.id });

    expect(companyRepo.findOne).not.toHaveBeenCalled();
    expect(internship.status).toBe(InternshipStatus.DRAFT);
    expect(internship.scope).toEqual(['software']);
    expect(internship.scopeOtherNote).toBe('Current note');
    expect(internshipRepo.save).toHaveBeenCalledWith(internship);
  });

  it('renews an employer token, invalidates older tokens, and queues the existing email', async () => {
    const {
      service,
      internshipRepo,
      employerLinkQueryRepository,
      tokenGenerator,
      configProvider,
      dataSource,
      transactionManager,
    } = createService();
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-26',
      studentId,
      status: InternshipStatus.PENDING_EVALUATION,
      supervisorEmail: null,
      supervisor: { email: '  ' },
      company: { contactEmail: 'company@example.test' },
    });

    await expect(service.resendEmployerLink('internship-26', studentId)).resolves.toEqual({
      success: true,
      expiresAt: '2026-11-26T10:00:00.000Z',
    });

    expect(employerLinkQueryRepository.findInternshipWithContactDetails).toHaveBeenCalledWith('internship-26');
    expect(employerLinkQueryRepository.countTokensCreatedAfter).toHaveBeenCalledWith(
      'internship-26',
      expect.any(Date),
    );
    expect(tokenGenerator.generateRandomToken).toHaveBeenCalledWith(32);
    expect(configProvider.get).toHaveBeenCalledWith('FRONTEND_URLS', 'http://localhost:5173');
    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(transactionManager.update).toHaveBeenCalledWith(
      EmployerTokenEntity,
      { internshipId: 'internship-26', isUsed: false },
      { isUsed: true, usedAt: now, consumedAt: now },
    );
    expect(transactionManager.create).toHaveBeenCalledWith(
      EmployerTokenEntity,
      expect.objectContaining({
        internshipId: 'internship-26',
        tokenType: EmployerTokenType.EVALUATION,
        expiresAt: new Date('2026-11-26T10:00:00.000Z'),
        isUsed: false,
        usedAt: null,
        consumedAt: null,
      }),
    );
    const createdToken = transactionManager.create.mock.calls.find(
      ([entityType]) => entityType === EmployerTokenEntity,
    )?.[1];
    expect(createdToken.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(createdToken.tokenHash).not.toBe('plain-token');
    expect(transactionManager.create).toHaveBeenCalledWith(
      NotificationOutboxEntity,
      expect.objectContaining({
        recipientEmail: 'company@example.test',
        status: 'PENDING',
        body: expect.stringContaining(
          'https://portal.example.test/employer/evaluate/plain-token',
        ),
      }),
    );
  });

  it('blocks employer-link resend after the existing hourly limit and rejects EVALUATION status', async () => {
    const { service, employerLinkQueryRepository, tokenGenerator, dataSource } = createService();
    employerLinkQueryRepository.findInternshipWithContactDetails.mockResolvedValue({
      id: 'internship-27',
      studentId,
      status: InternshipStatus.EVALUATION,
    });

    await expect(service.resendEmployerLink('internship-27', studentId)).rejects.toMatchObject({
      code: 'INVALID_STATE',
    });

    employerLinkQueryRepository.findInternshipWithContactDetails.mockResolvedValue({
      id: 'internship-27',
      studentId,
      status: InternshipStatus.PENDING_EVALUATION,
    });
    employerLinkQueryRepository.countTokensCreatedAfter.mockResolvedValue(3);

    await expect(service.resendEmployerLink('internship-27', studentId)).rejects.toMatchObject({
      code: 'TOO_MANY_REQUESTS',
    });
    expect(tokenGenerator.generateRandomToken).not.toHaveBeenCalled();
  });

  it('delegates student PDF requests with the existing requester role and fallback values', async () => {
    const {
      service,
      generateApplicationFormUseCase,
      generateStajDefteriUseCase,
      generateSicilFisiUseCase,
      generateZorunluStajBelgesiUseCase,
    } = createService();

    await expect(service.getBasvuruFormuPdf('internship-pdf', studentId)).resolves.toEqual(
      Buffer.from('application pdf'),
    );
    await expect(service.getStajDefteriPdf('internship-pdf', studentId)).resolves.toEqual(
      Buffer.from('pdf'),
    );
    await expect(service.getSicilFisiPdf('internship-pdf', studentId)).resolves.toEqual(
      Buffer.from('sicil pdf'),
    );
    await expect(service.getPreApplicationZorunluStajBelgesiPdf(studentId)).resolves.toEqual(
      Buffer.from('certificate pdf'),
    );

    expect(generateApplicationFormUseCase.execute).toHaveBeenCalledWith(
      'internship-pdf',
      studentId,
      'STUDENT',
    );
    expect(generateStajDefteriUseCase.execute).toHaveBeenCalledWith(
      'internship-pdf',
      studentId,
      'STUDENT',
    );
    expect(generateSicilFisiUseCase.execute).toHaveBeenCalledWith(
      'internship-pdf',
      studentId,
      'STUDENT',
    );
    expect(generateZorunluStajBelgesiUseCase.execute).toHaveBeenCalledWith(
      studentId,
      { role: 'STUDENT' },
      '...........................................',
    );
  });

  it('generates the required internship certificate for the owned internship company', async () => {
    const { service, internshipRepo, generateZorunluStajBelgesiUseCase } = createService();
    internshipRepo.findOne.mockResolvedValue({
      id: 'internship-28',
      studentId,
      company: { name: 'Example Company' },
    });

    await expect(service.getZorunluStajBelgesiPdf('internship-28', studentId)).resolves.toEqual(
      Buffer.from('certificate pdf'),
    );
    expect(internshipRepo.findOne).toHaveBeenCalledWith({
      where: { id: 'internship-28' },
      relations: { company: true },
    });
    expect(generateZorunluStajBelgesiUseCase.execute).toHaveBeenCalledWith(
      studentId,
      { role: 'STUDENT' },
      'Example Company',
    );
  });

  it('does not generate the required internship certificate for a missing or foreign internship', async () => {
    const { service, internshipRepo, generateZorunluStajBelgesiUseCase } = createService();
    internshipRepo.findOne.mockResolvedValue(null);

    await expect(service.getZorunluStajBelgesiPdf('internship-29', studentId)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Staj bulunamadı',
    });
    expect(generateZorunluStajBelgesiUseCase.execute).not.toHaveBeenCalled();

    internshipRepo.findOne.mockResolvedValue({ id: 'internship-29', studentId: 'another-student' });
    await expect(service.getZorunluStajBelgesiPdf('internship-29', studentId)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Erişim reddedildi',
    });
    expect(generateZorunluStajBelgesiUseCase.execute).not.toHaveBeenCalled();
  });
});
