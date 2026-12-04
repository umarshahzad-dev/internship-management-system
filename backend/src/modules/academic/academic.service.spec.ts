import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MoreThanOrEqual } from 'typeorm';
import { AcademicOverviewQueryUseCase } from '../../application/use-cases/academic/academic-overview-query.use-case';
import { ApproveInternshipUseCase } from '../../application/use-cases/internship/approve-internship.use-case';
import { RejectInternshipUseCase } from '../../application/use-cases/internship/reject-internship.use-case';
import { RequestRevisionInternshipUseCase } from '../../application/use-cases/internship/request-revision-internship.use-case';
import { ReviewInternshipEvaluationUseCase } from '../../application/use-cases/internship/review-internship-evaluation.use-case';
import { CreateManualEvaluationUseCase } from '../../application/use-cases/employer-evaluation/create-manual-evaluation.use-case';
import { ResendEmployerEvaluationLinkUseCase } from '../../application/use-cases/employer-evaluation/resend-employer-evaluation-link.use-case';
import { TypeOrmUnitOfWork } from '../../infrastructure/repositories/typeorm-unit-of-work';
import { CompanyEntity } from '../../infrastructure/database/entities/company.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { DomainException } from '../../common/exceptions/domain.exception';
import { AcademicDocumentTypesService } from './academic-document-types.service';
import { AcademicResourcesService } from './academic-resources.service';
import { AcademicProfileService } from './academic-profile.service';
import { AcademicStudentHistoryService } from './academic-student-history.service';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { SgkTrackingEntity } from '../../infrastructure/database/entities/sgk-tracking.entity';
import { NotificationOutboxEntity } from '../../infrastructure/database/entities/notification-outbox.entity';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';
import { IAcademicEvaluationReviewQueryRepository } from '../../application/ports/academic-evaluation-review-query-repository.port';
import { TypeOrmAcademicEvaluationReviewPersistence } from '../../infrastructure/repositories/typeorm-academic-evaluation-review-persistence';
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity';
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity';
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity';
import { DocumentTypeEntity } from '../../infrastructure/database/entities/document-type.entity';
import { AuditLogEntity } from '../../infrastructure/database/entities/audit-log.entity';
import { ApplicationDocumentStatus } from '../../domain/enums/application-document-status.enum';
import { DocumentSource } from '../../domain/enums/document-source.enum';
import { EvaluationMethod } from '../../domain/enums/evaluation-method.enum';
import { AcademicApplicationQueryService } from './academic-application-query.service';
import { AcademicEvaluationQueryService } from './academic-evaluation-query.service';
import { AcademicManualEvaluationService } from './academic-manual-evaluation.service';
import { AcademicEmployerLinkService } from './academic-employer-link.service';
import { EmployerTokenEntity } from '../../infrastructure/database/entities/employer-token.entity';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { createHash } from 'crypto';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import { AcademicArchiveExcelService } from './academic-archive-excel.service';
import { AcademicArchiveZipService } from './academic-archive-zip.service';
import { ExcelJsAcademicArchiveWorkbookGenerator } from '../../infrastructure/services/exceljs-academic-archive-workbook-generator';
import { ArchiverZipArchiveFactory } from '../../infrastructure/services/archiver-zip-archive-factory';

describe('Academic Focused Services & Unified Workflow UseCases Unit Tests', () => {
  let service: any;
  let mockDataSource: any;
  let mockTransactionManager: any;
  let mockAcademicRepo: any;
  let mockFileStorage: any;
  let mockConfig: any;
  let mockDateProvider: any;
  let mockInternshipRepo: any;
  let mockHistoryRepo: any;
  let mockDocumentRepo: any;
  let mockDocumentTypeRepo: any;
  let mockDailyLogRepo: any;
  let mockEvaluationRepo: any;
  let mockTokenRepo: any;
  let mockResourceRepo: any;
  let mockAuditLogRepo: any;
  let mockOutboxRepo: any;
  let mockUserRepo: any;
  let mockAcademicHistoryRepo: any;
  let mockCompanyRepo: any;
  let mockEvaluationReviewQueryRepository: any;

  const deptA = '11111111-1111-1111-1111-111111111111';
  const deptB = '22222222-2222-2222-2222-222222222222';
  const academicId = '33333333-3333-3333-3333-333333333333';
  const internshipId = '44444444-4444-4444-4444-444444444444';

  beforeEach(() => {
    mockTransactionManager = {
      save: vi.fn().mockImplementation(async (arg1, arg2) => arg2 ?? arg1),
      create: vi.fn().mockImplementation((entityType, data) => ({ ...data, __entityType: entityType })),
      findOne: vi.fn().mockImplementation(async (entityType, opts) => {
        if (entityType === InternshipEntity) {
          const found = await mockInternshipRepo.findOne(opts);
          if (!found) return null;
          if (found.student) return found;
          return {
            studentId: 'student-1',
            companyId: 'company-1',
            status: InternshipStatus.PENDING_EVALUATION,
            startDate: new Date('2026-07-01T00:00:00Z'),
            endDate: new Date('2026-08-01T00:00:00Z'),
            gradingData: {},
            locked: false,
            approvedAt: null,
            approvedBy: null,
            createdAt: new Date('2026-06-01T00:00:00Z'),
            updatedAt: new Date('2026-06-01T00:00:00Z'),
            ...found,
          };
        }
        if (entityType === EmployerEvaluationEntity) {
          return (await mockEvaluationRepo.findOne(opts)) ?? null;
        }
        if (entityType === CompanyEntity) {
          const found = await mockInternshipRepo.findOne({ where: { id: internshipId } });
          return found?.company ?? null;
        }
        return null;
      }),
      find: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockImplementation((_entityType, opts) => mockTokenRepo.count(opts)),
      update: vi.fn().mockResolvedValue({ affected: 1 }),
      createQueryBuilder: vi.fn().mockReturnValue({
        update: vi.fn().mockReturnThis(),
        set: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        execute: vi.fn().mockResolvedValue({ affected: 1 }),
      }),
    };
    mockDataSource = {
      transaction: vi.fn().mockImplementation(async (cb: any) => {
        return cb(mockTransactionManager);
      }),
    };

    mockAcademicRepo = {
      getDashboardStats: vi.fn().mockResolvedValue({
        pendingApplications: 5,
        pendingEvaluations: 3,
        revisionRequested: 1,
        activeInternships: 8,
      }),
      findApplications: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20, totalPages: 0 }),
      findEvaluations: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20, totalPages: 0 }),
      findStudentsRoster: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20, totalPages: 0 }),
      findCompanies: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20, totalPages: 0 }),
      findArchive: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20, totalPages: 0 }),
      findArchiveForExport: vi.fn().mockResolvedValue([]),
    };

    mockFileStorage = {
      save: vi.fn().mockResolvedValue('resources/test.pdf'),
      get: vi.fn().mockResolvedValue(Buffer.from('dummy content')),
      delete: vi.fn().mockResolvedValue(undefined),
    };

    mockConfig = {
      get: vi.fn().mockResolvedValue('http://localhost:5183'),
    };

    mockDateProvider = {
      now: vi.fn().mockReturnValue(new Date('2026-09-11T12:00:00Z')),
    };

    mockInternshipRepo = {
      findOne: vi.fn(),
      find: vi.fn(),
      save: vi.fn(),
    };

    mockHistoryRepo = {
      find: vi.fn().mockResolvedValue([]),
    };

    mockDocumentRepo = {
      find: vi.fn().mockResolvedValue([]),
    };

    mockDocumentTypeRepo = {
      findByDepartment: vi.fn().mockResolvedValue([]),
      findByIdAndDepartment: vi.fn(),
      create: vi.fn().mockImplementation((d) => ({ ...d })),
      save: vi.fn().mockImplementation((d) => Promise.resolve({ id: 'doc-type-id', ...d })),
      deleteById: vi.fn().mockResolvedValue(undefined),
    };

    mockDailyLogRepo = {
      find: vi.fn().mockResolvedValue([]),
    };

    mockEvaluationRepo = {
      findOne: vi.fn(),
    };
    mockEvaluationReviewQueryRepository = {
      findInternshipWithStudent: (id: string) => mockInternshipRepo.findOne({
        where: { id },
        relations: { student: true },
      }),
      findEvaluation: (id: string) => mockEvaluationRepo.findOne({ where: { internshipId: id } }),
      findFinalGrade: vi.fn().mockResolvedValue(null),
    };

    mockTokenRepo = {
      count: vi.fn().mockResolvedValue(0),
    };

    mockResourceRepo = {
      findByDepartment: vi.fn().mockResolvedValue([]),
      findByIdAndDepartment: vi.fn(),
      create: vi.fn().mockImplementation((d) => ({ ...d })),
      save: vi.fn().mockImplementation((d) => Promise.resolve({ id: 'res-id', ...d })),
      deleteById: vi.fn().mockResolvedValue(undefined),
    };

    mockAuditLogRepo = {};
    mockOutboxRepo = {};
    mockUserRepo = {
      findOne: vi.fn(),
      findById: vi.fn(),
      findByIdWithDepartment: vi.fn(),
      save: vi.fn().mockImplementation(async (user) => user),
    };
    mockAcademicHistoryRepo = {
      findStudent: vi.fn(),
      findInternships: vi.fn().mockResolvedValue([]),
    };
    mockCompanyRepo = {};

    const overviewQueryUseCase = new AcademicOverviewQueryUseCase(mockAcademicRepo);
    const documentTypesService = new AcademicDocumentTypesService(mockDocumentTypeRepo);
    const resourcesService = new AcademicResourcesService(mockResourceRepo, mockFileStorage);
    const profileService = new AcademicProfileService(mockUserRepo);
    const studentHistoryService = new AcademicStudentHistoryService(mockAcademicHistoryRepo);
    const unitOfWork = new TypeOrmUnitOfWork(mockDataSource);
    const approveUseCase = new ApproveInternshipUseCase(
      unitOfWork,
      mockDateProvider,
    );
    const rejectUseCase = new RejectInternshipUseCase(
      unitOfWork,
      mockDateProvider,
    );
    const requestRevisionUseCase = new RequestRevisionInternshipUseCase(
      unitOfWork,
      mockDateProvider,
    );
    const evaluationReviewUseCase = new ReviewInternshipEvaluationUseCase(
      mockEvaluationReviewQueryRepository as IAcademicEvaluationReviewQueryRepository,
      new TypeOrmAcademicEvaluationReviewPersistence(mockDataSource),
      mockDateProvider,
    );
    const applicationQueryService = new AcademicApplicationQueryService({
      findInternshipWithDetails: (id: string) => mockInternshipRepo.findOne({
        where: { id },
        relations: { student: true, company: true, department: true },
      }),
      findDocuments: (internshipId: string) => mockDocumentRepo.find({
        where: { internshipId },
        relations: { documentType: true },
        order: { uploadedAt: 'DESC' },
      }),
      findStatusHistory: (internshipId: string) => mockHistoryRepo.find({
        where: { internshipId },
        order: { changedAt: 'ASC' },
      }),
    } as any);
    const evaluationQueryService = new AcademicEvaluationQueryService(
      {
        findInternshipWithDetails: (id: string) => mockInternshipRepo.findOne({
          where: { id },
          relations: { student: true, company: true, department: true },
        }),
        findInternship: (id: string) => mockInternshipRepo.findOne({ where: { id } }),
        findLogs: (internshipId: string) => mockDailyLogRepo.find({
          where: { internshipId },
          order: { logDate: 'ASC' },
        }),
        findEvaluation: (internshipId: string) => mockEvaluationRepo.findOne({ where: { internshipId } }),
        findDocuments: (internshipId: string) => mockDocumentRepo.find({
          where: { internshipId },
          relations: { documentType: true },
        }),
      } as any,
      mockFileStorage,
    );
    const manualEvaluationService = new AcademicManualEvaluationService(
      new CreateManualEvaluationUseCase(
        unitOfWork,
        mockFileStorage,
        mockDateProvider,
      ),
    );
    const employerLinkService = new AcademicEmployerLinkService(
      new ResendEmployerEvaluationLinkUseCase(
        unitOfWork,
        { generateRandomToken: vi.fn(() => 'a'.repeat(64)) } as any,
        mockConfig,
        mockDateProvider,
        { log: vi.fn(), warn: vi.fn(), error: vi.fn() },
      ),
    );
    const archiveExcelService = new AcademicArchiveExcelService(
      mockAcademicRepo,
      new ExcelJsAcademicArchiveWorkbookGenerator(),
    );
    const archiveZipService = new AcademicArchiveZipService(
      {
        findInternshipWithStudentAndCompany: (id: string) => mockInternshipRepo.findOne({
          where: { id },
          relations: { student: true, company: true },
        }),
        findDocuments: (internshipId: string) => mockDocumentRepo.find({
          where: { internshipId },
          relations: { documentType: true },
        }),
        findEvaluation: (internshipId: string) => mockEvaluationRepo.findOne({ where: { internshipId } }),
      } as any,
      mockAcademicRepo,
      mockFileStorage,
      archiveExcelService,
      new ArchiverZipArchiveFactory(),
    );

    service = {
      getDashboard: (deptId: string) => overviewQueryUseCase.getDashboard(deptId),
      listApplications: (deptId: string, params: any) => overviewQueryUseCase.listApplications(deptId, params),
      getApplicationDetail: (id: string, deptId: string) => applicationQueryService.getApplicationDetail(id, deptId),
      approveApplication: (id: string, deptId: string, acadId: string) => approveUseCase.execute(id, acadId, deptId),
      rejectApplication: (id: string, deptId: string, acadId: string, reason: string) =>
        rejectUseCase.execute({ internshipId: id, academicId: acadId, academicDepartmentId: deptId, reason }),
      requestRevisionApplication: (id: string, deptId: string, acadId: string, reason: string) =>
        requestRevisionUseCase.execute({ internshipId: id, academicId: acadId, academicDepartmentId: deptId, reason }),
      listEvaluations: (deptId: string, params: any) => overviewQueryUseCase.listEvaluations(deptId, params),
      getEvaluationDetail: (id: string, deptId: string) => evaluationQueryService.getEvaluationDetail(id, deptId),
      finalizeEvaluation: (id: string, deptId: string, acadId: string, body: any) =>
        evaluationReviewUseCase.finalizeEvaluation(id, deptId, acadId, body),
      requestRevisionEvaluation: (id: string, deptId: string, acadId: string, reason: string) =>
        evaluationReviewUseCase.requestRevisionEvaluation(id, deptId, acadId, reason),
      resendEmployerLink: (id: string, deptId: string) => employerLinkService.resendEmployerLink(id, deptId),
      manualEvaluation: (id: string, deptId: string, acadId: string, dto: any) =>
        manualEvaluationService.manualEvaluation(id, deptId, acadId, dto),
      getSicilFisiScan: (id: string, deptId: string) => evaluationQueryService.getSicilFisiScan(id, deptId),
      listDocumentTypes: (deptId: string) => documentTypesService.listDocumentTypes(deptId),
      createDocumentType: (deptId: string, dto: any) => documentTypesService.createDocumentType(deptId, dto),
      updateDocumentType: (id: string, deptId: string, dto: any) => documentTypesService.updateDocumentType(id, deptId, dto),
      deleteDocumentType: (id: string, deptId: string) => documentTypesService.deleteDocumentType(id, deptId),
      listResources: (deptId: string) => resourcesService.listResources(deptId),
      uploadResource: (deptId: string, acadId: string, title: string, desc: string | undefined, file: any) =>
        resourcesService.uploadResource(deptId, acadId, title, desc, file),
      deleteResource: (id: string, deptId: string) => resourcesService.deleteResource(id, deptId),
      downloadResource: (id: string, deptId: string) => resourcesService.downloadResource(id, deptId),
      listStudents: (deptId: string, params: any) => overviewQueryUseCase.listStudents(deptId, params),
      getStudentHistory: (studentId: string, deptId: string) => studentHistoryService.getStudentHistory(studentId, deptId),
      listCompanies: (deptId: string, params: any) => overviewQueryUseCase.listCompanies(deptId, params),
      getProfile: (userId: string) => profileService.getProfile(userId),
      updateProfile: (userId: string, dto: any) => profileService.updateProfile(userId, dto),
      getArchive: (deptId: string, params: any) => overviewQueryUseCase.getArchive(deptId, params),
      exportArchiveExcel: (deptId: string, params: any) => archiveExcelService.exportArchiveExcel(deptId, params),
      exportInternshipZip: (id: string, deptId: string) => archiveZipService.exportInternshipZip(id, deptId),
      exportArchiveBulkZip: (deptId: string, params: any) => archiveZipService.exportArchiveBulkZip(deptId, params),
    };
  });

  describe('Dashboard', () => {
    it('returns stats scoped to the department', async () => {
      const stats = await service.getDashboard(deptA);
      expect(mockAcademicRepo.getDashboardStats).toHaveBeenCalledWith(deptA);
      expect(stats.pendingApplications).toBe(5);
      expect(stats.activeInternships).toBe(8);
    });
  });

  describe('Archive Excel export', () => {
    it('preserves archive filters, spreadsheet columns, row labels, and filename format', async () => {
      mockAcademicRepo.findArchiveForExport.mockResolvedValue([
        {
          id: 'archive-pass',
          studentNumber: null,
          studentName: 'Ada Yılmaz',
          companyName: 'Example Inc',
          startDate: '2026-03-01',
          endDate: '2026-03-30',
          result: 'PASS',
          finalizedAt: '2026-04-05T10:11:12.000Z',
          academicNote: null,
        },
        {
          id: 'archive-fail',
          studentNumber: 'S-2',
          studentName: 'Grace Hopper',
          companyName: 'Compiler Co',
          startDate: '2026-04-01',
          endDate: '2026-04-30',
          result: 'FAIL',
          finalizedAt: null,
          academicNote: 'Resubmission required',
        },
      ]);

      const exported = await service.exportArchiveExcel(deptA, {
        search: 'Ada',
        result: 'PASS',
        termId: 'term-1',
      });
      expect(mockAcademicRepo.findArchiveForExport).toHaveBeenCalledWith(deptA, {
        search: 'Ada',
        result: 'PASS',
        termId: 'term-1',
        maxRows: 10000,
      });
      expect(exported.filename).toMatch(/^staj-arsivi-\d{8}\.xlsx$/u);

      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(exported.buffer);
      const sheet = workbook.getWorksheet('Staj Arşivi');
      expect(sheet).toBeDefined();
      expect(sheet!.getRow(1).values).toEqual([
        undefined,
        'Öğrenci No',
        'Öğrenci Adı Soyadı',
        'Firma Adı',
        'Başlangıç Tarihi',
        'Bitiş Tarihi',
        'Değerlendirme Sonucu',
        'Kesinleştirme Tarihi',
        'Komisyon Notu',
      ]);
      expect(sheet!.getRow(2).values).toEqual([
        undefined,
        '—',
        'Ada Yılmaz',
        'Example Inc',
        '2026-03-01',
        '2026-03-30',
        'BAŞARILI (GEÇTİ)',
        '2026-04-05',
        '—',
      ]);
      expect(sheet!.getRow(3).values).toEqual([
        undefined,
        'S-2',
        'Grace Hopper',
        'Compiler Co',
        '2026-04-01',
        '2026-04-30',
        'BAŞARISIZ (KALDI)',
        '—',
        'Resubmission required',
      ]);
    });
  });

  describe('Archive ZIP exports', () => {
    it('exports a department-owned internship with its summary, documents, and scanned evaluation', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.COMPLETED,
        startDate: new Date('2026-03-01T00:00:00.000Z'),
        endDate: new Date('2026-03-30T00:00:00.000Z'),
        academicFinalizedAt: null,
        academicNote: null,
        student: { firstName: 'Ada', lastName: 'Doe', studentNumber: 'S1' },
        company: { name: 'Example Inc' },
      });
      mockDocumentRepo.find.mockResolvedValue([
        {
          id: 'document-1',
          filePath: 'uploads/transcript.pdf',
          documentType: { name: 'Transcript' },
        },
      ]);
      mockEvaluationRepo.findOne.mockResolvedValue({
        internshipId,
        scannedSicilFisiPath: 'evaluations/sicil-fisi.pdf',
      });

      const exported = await service.exportInternshipZip(internshipId, deptA);
      expect(exported.filename).toBe('staj-arsiv-S1_Ada_Doe.zip');
      expect(mockInternshipRepo.findOne).toHaveBeenCalledWith({
        where: { id: internshipId },
        relations: { student: true, company: true },
      });
      expect(mockDocumentRepo.find).toHaveBeenCalledWith({
        where: { internshipId },
        relations: { documentType: true },
      });
      expect(mockEvaluationRepo.findOne).toHaveBeenCalledWith({ where: { internshipId } });
      expect(mockFileStorage.get.mock.calls.map(([path]: [string]) => path)).toEqual([
        'uploads/transcript.pdf',
        'evaluations/sicil-fisi.pdf',
      ]);

      const chunks: Buffer[] = [];
      await new Promise<void>((resolve, reject) => {
        exported.stream.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
        exported.stream.on('end', resolve);
        exported.stream.on('error', reject);
      });
      const zip = Buffer.concat(chunks);
      expect(zip.includes(Buffer.from('ozet.txt'))).toBe(true);
      expect(zip.includes(Buffer.from('belgeler/Transcript.pdf'))).toBe(true);
      expect(zip.includes(Buffer.from('sicil_fisi.pdf'))).toBe(true);

      const archiveContents = await JSZip.loadAsync(zip);
      expect(Object.keys(archiveContents.files)).toEqual([
        'ozet.txt',
        'belgeler/Transcript.pdf',
        'sicil_fisi.pdf',
      ]);
      const summary = await archiveContents.file('ozet.txt')!.async('string');
      expect(summary).toContain('Öğrenci: Ada Doe (S1)');
      expect(summary).toContain('Kurum: Example Inc');
      expect(await archiveContents.file('belgeler/Transcript.pdf')!.async('nodebuffer')).toEqual(
        Buffer.from('dummy content'),
      );
      expect(await archiveContents.file('sicil_fisi.pdf')!.async('nodebuffer')).toEqual(
        Buffer.from('dummy content'),
      );
    });

    it('denies single-internship archive export before reading documents or storage across departments', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({ id: internshipId, departmentId: deptB });

      await expect(service.exportInternshipZip(internshipId, deptA)).rejects.toMatchObject({
        code: 'FORBIDDEN',
      });
      expect(mockDocumentRepo.find).not.toHaveBeenCalled();
      expect(mockEvaluationRepo.findOne).not.toHaveBeenCalled();
      expect(mockFileStorage.get).not.toHaveBeenCalled();
    });

    it('preserves the bulk archive summary, top-50 query, and dated filename', async () => {
      mockAcademicRepo.findArchiveForExport.mockResolvedValue([]);
      mockAcademicRepo.findArchive.mockResolvedValue({ items: [], total: 0, page: 1, limit: 50, totalPages: 0 });

      const exported = await service.exportArchiveBulkZip(deptA, { result: 'PASS', termId: 'term-1' });
      expect(exported.filename).toMatch(/^toplu-staj-arsivi-\d{8}\.zip$/u);
      expect(mockAcademicRepo.findArchiveForExport).toHaveBeenCalledWith(deptA, {
        result: 'PASS',
        termId: 'term-1',
        maxRows: 10000,
      });
      expect(mockAcademicRepo.findArchive).toHaveBeenCalledWith(deptA, {
        result: 'PASS',
        termId: 'term-1',
        page: 1,
        limit: 50,
      });
      const chunks: Buffer[] = [];
      await new Promise<void>((resolve, reject) => {
        exported.stream.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
        exported.stream.on('end', resolve);
        exported.stream.on('error', reject);
      });
      expect(Buffer.concat(chunks).includes(Buffer.from('staj-arsivi-ozet.xlsx'))).toBe(true);
    });
  });

  describe('Application Detail Query', () => {
    it('returns the existing detail projection, document mapping, and ordered history', async () => {
      const internship = {
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.PENDING_COMMISSION,
        startDate: new Date('2026-03-01T00:00:00.000Z'),
        endDate: new Date('2026-03-31T00:00:00.000Z'),
        createdAt: new Date('2026-02-01T00:00:00.000Z'),
        updatedAt: new Date('2026-02-02T00:00:00.000Z'),
        student: { id: 'student-1', firstName: 'Ada', lastName: 'Yılmaz', studentNumber: 'S-1', email: 'ada@example.test' },
        company: { id: 'company-1', name: 'Example Inc', taxNumber: 'T-1', sgkNumber: 'SGK-1', city: 'Konya', contactEmail: 'hr@example.test' },
      };
      mockInternshipRepo.findOne.mockResolvedValue(internship);
      mockDocumentRepo.find.mockResolvedValue([
        {
          id: 'document-1',
          documentTypeId: 'type-1',
          documentType: { name: 'Transcript' },
          originalFilename: 'transcript.pdf',
          status: 'APPROVED',
          versionNumber: 2,
          rejectionReason: null,
        },
      ]);
      mockHistoryRepo.find.mockResolvedValue([
        {
          fromStatus: InternshipStatus.DRAFT,
          toStatus: InternshipStatus.PENDING_COMMISSION,
          reason: 'Submitted',
          changedAt: new Date('2026-02-03T00:00:00.000Z'),
        },
      ]);

      await expect(service.getApplicationDetail(internshipId, deptA)).resolves.toEqual({
        id: internshipId,
        status: InternshipStatus.PENDING_COMMISSION,
        startDate: '2026-03-01',
        endDate: '2026-03-31',
        createdAt: internship.createdAt,
        updatedAt: internship.updatedAt,
        student: { id: 'student-1', name: 'Ada Yılmaz', studentNumber: 'S-1', email: 'ada@example.test' },
        company: {
          id: 'company-1',
          name: 'Example Inc',
          taxNumber: 'T-1',
          sgkNumber: 'SGK-1',
          city: 'Konya',
          contactEmail: 'hr@example.test',
        },
        documents: [
          {
            id: 'document-1',
            documentTypeId: 'type-1',
            documentTypeName: 'Transcript',
            originalFilename: 'transcript.pdf',
            status: 'APPROVED',
            versionNumber: 2,
            rejectionReason: null,
            downloadUrl: `/internships/${internshipId}/documents/document-1/download`,
          },
        ],
        statusHistory: [
          {
            fromStatus: InternshipStatus.DRAFT,
            toStatus: InternshipStatus.PENDING_COMMISSION,
            reason: 'Submitted',
            changedAt: new Date('2026-02-03T00:00:00.000Z'),
          },
        ],
      });
      expect(mockInternshipRepo.findOne).toHaveBeenCalledWith({
        where: { id: internshipId },
        relations: { student: true, company: true, department: true },
      });
      expect(mockDocumentRepo.find).toHaveBeenCalledWith({
        where: { internshipId },
        relations: { documentType: true },
        order: { uploadedAt: 'DESC' },
      });
      expect(mockHistoryRepo.find).toHaveBeenCalledWith({
        where: { internshipId },
        order: { changedAt: 'ASC' },
      });
    });

    it('rejects cross-department application detail before reading child records', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({ id: internshipId, departmentId: deptB });

      await expect(service.getApplicationDetail(internshipId, deptA)).rejects.toMatchObject({
        code: 'FORBIDDEN',
      });
      expect(mockDocumentRepo.find).not.toHaveBeenCalled();
      expect(mockHistoryRepo.find).not.toHaveBeenCalled();
    });

    it('returns not found when the application does not exist', async () => {
      mockInternshipRepo.findOne.mockResolvedValue(null);

      await expect(service.getApplicationDetail(internshipId, deptA)).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
      expect(mockDocumentRepo.find).not.toHaveBeenCalled();
      expect(mockHistoryRepo.find).not.toHaveBeenCalled();
    });
  });

  describe('Applications Queue & Approval Flow', () => {
    function wireWorkflowTransaction(internship: any, options?: { docTypes?: any[]; acceptedDocs?: any[]; adminStaff?: any[] }) {
      const insertExecute = vi.fn().mockResolvedValue({});
      mockTransactionManager.findOne.mockImplementation(async (entityType: unknown) => {
        if (entityType === InternshipEntity) {
          return internship
            ? {
                studentId: internship.student?.id || 's-1',
                companyId: 'company-1',
                startDate: new Date('2026-03-02T00:00:00Z'),
                endDate: new Date('2026-03-31T00:00:00Z'),
                gradingData: {},
                locked: false,
                approvedAt: null,
                approvedBy: null,
                isPaidInternship: true,
                createdAt: new Date('2026-02-01T00:00:00Z'),
                updatedAt: new Date('2026-02-01T00:00:00Z'),
                ...internship,
              }
            : null;
        }
        if (entityType === UserEntity) {
          return internship?.student ?? null;
        }
        return null;
      });
      mockTransactionManager.find.mockImplementation(async (entityType: unknown) => {
        if (entityType === DocumentTypeEntity) {
          return options?.docTypes ?? [];
        }
        if (entityType === ApplicationDocumentEntity) {
          return options?.acceptedDocs ?? [];
        }
        if (entityType === UserEntity) {
          return options?.adminStaff ?? [];
        }
        return [];
      });
      mockTransactionManager.update.mockImplementation(async (entityType: unknown, _criteria: unknown, patch: Record<string, unknown>) => {
        if (entityType === InternshipEntity && internship) {
          Object.assign(internship, patch);
        }
        return { affected: 1 };
      });
      mockTransactionManager.save.mockImplementation(async (_entityOrType: unknown, maybeEntity?: unknown) => {
        return maybeEntity ?? _entityOrType;
      });
      mockTransactionManager.createQueryBuilder.mockReturnValue({
        insert: () => ({
          into: () => ({
            values: () => ({
              orIgnore: () => ({ execute: insertExecute }),
            }),
          }),
        }),
      });
      return { insertExecute };
    }

    it('approves application successfully when pending commission', async () => {
      const internship = {
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.PENDING_COMMISSION,
        student: { id: 's-1', firstName: 'Ali', lastName: 'Yılmaz', email: 'ali@ktun.edu.tr' },
        company: { name: 'Aselsan' },
      };
      const administrativeStaff = { id: 'admin-staff-1', email: 'admin@ktun.edu.tr' };
      const { insertExecute } = wireWorkflowTransaction(internship, { adminStaff: [administrativeStaff] });

      await expect(service.approveApplication(internshipId, deptA, academicId)).resolves.not.toThrow();
      expect(mockDataSource.transaction).toHaveBeenCalled();
      expect(internship).toMatchObject({
        status: InternshipStatus.APPROVED_PENDING_SGK,
        commissionApprovalTimestamp: mockDateProvider.now.mock.results[0].value,
        commissionApprovalUserId: academicId,
      });
      expect(insertExecute).toHaveBeenCalledOnce();
      expect(mockTransactionManager.find).toHaveBeenCalledWith(UserEntity, {
        where: { departmentId: deptA, role: 'ADMINISTRATIVE', isActive: true },
      });
      expect(mockTransactionManager.create).toHaveBeenNthCalledWith(1,
        InternshipStatusHistoryEntity,
        expect.objectContaining({
          internshipId,
          fromStatus: InternshipStatus.PENDING_COMMISSION,
          toStatus: InternshipStatus.APPROVED_PENDING_SGK,
          changedBy: academicId,
        }),
      );
      expect(mockTransactionManager.create).toHaveBeenNthCalledWith(2,
        NotificationOutboxEntity,
        expect.objectContaining({
          recipientUserId: administrativeStaff.id,
          recipientEmail: administrativeStaff.email,
          status: 'PENDING',
          retryCount: 0,
        }),
      );
    });

    it('rejects cross-department approval with FORBIDDEN', async () => {
      wireWorkflowTransaction({
        id: internshipId,
        departmentId: deptB,
        status: InternshipStatus.PENDING_COMMISSION,
      });

      await expect(service.approveApplication(internshipId, deptA, academicId)).rejects.toMatchObject({
        code: 'FORBIDDEN',
      });
    });

    it('fails to approve when status is not PENDING_COMMISSION (INVALID_STATE_TRANSITION)', async () => {
      wireWorkflowTransaction({
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.APPROVED_PENDING_SGK,
      });

      await expect(service.approveApplication(internshipId, deptA, academicId)).rejects.toMatchObject({
        code: 'INVALID_STATE_TRANSITION',
      });
    });

    it('blocks approval when required ACCEPTED external documents are missing (D6)', async () => {
      wireWorkflowTransaction(
        {
          id: internshipId,
          departmentId: deptA,
          status: InternshipStatus.PENDING_COMMISSION,
          isPaidInternship: true,
          student: { firstName: 'Ali', lastName: 'Yılmaz', email: 'ali@ktun.edu.tr' },
        },
        {
          docTypes: [{
            id: 'doc-type-1',
            departmentId: deptA,
            name: 'Zorunlu Başvuru Formu',
            description: null,
            templatePath: null,
            allowedFileTypes: ['application/pdf'],
            maxFileSize: 5 * 1024 * 1024,
            source: DocumentSource.EXTERNAL_UPLOAD,
            isRequired: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          }],
          acceptedDocs: [],
        },
      );

      await expect(service.approveApplication(internshipId, deptA, academicId)).rejects.toMatchObject({
        code: 'REQUIRED_DOCUMENTS_MISSING',
      });
      expect(mockTransactionManager.update).not.toHaveBeenCalled();
    });

    it('fails to approve missing internship with NOT_FOUND', async () => {
      wireWorkflowTransaction(null);
      await expect(service.approveApplication(internshipId, deptA, academicId)).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
    });

    it('uses idempotent orIgnore insert for SGK tracking record when one already exists', async () => {
      const { insertExecute } = wireWorkflowTransaction({
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.PENDING_COMMISSION,
        student: { firstName: 'Ali', lastName: 'Yılmaz' },
      });

      await service.approveApplication(internshipId, deptA, academicId);

      expect(insertExecute).toHaveBeenCalledOnce();
    });

    it.each(['rejectApplication', 'requestRevisionApplication'] as const)(
      'keeps %s department ownership checks before transaction writes',
      async (operation) => {
        wireWorkflowTransaction({
          id: internshipId,
          departmentId: deptB,
          status: InternshipStatus.PENDING_COMMISSION,
        });
        const reason = 'Yeterince uzun bir açıklama';

        const result = operation === 'rejectApplication'
          ? service.rejectApplication(internshipId, deptA, academicId, reason)
          : service.requestRevisionApplication(internshipId, deptA, academicId, reason);

        await expect(result).rejects.toMatchObject({ code: 'FORBIDDEN' });
        expect(mockTransactionManager.update).not.toHaveBeenCalled();
      },
    );

    it.each(['rejectApplication', 'requestRevisionApplication'] as const)(
      'keeps %s source-state validation before transaction writes',
      async (operation) => {
        wireWorkflowTransaction({
          id: internshipId,
          departmentId: deptA,
          status: InternshipStatus.ONGOING,
        });
        const reason = 'Yeterince uzun bir açıklama';

        const result = operation === 'rejectApplication'
          ? service.rejectApplication(internshipId, deptA, academicId, reason)
          : service.requestRevisionApplication(internshipId, deptA, academicId, reason);

        await expect(result).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });
        expect(mockTransactionManager.update).not.toHaveBeenCalled();
      },
    );

    it('rejects application with valid reason', async () => {
      const internship = {
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.PENDING_COMMISSION,
        student: { email: 'student@example.com' },
      };
      wireWorkflowTransaction(internship);

      await expect(
        service.rejectApplication(internshipId, deptA, academicId, 'Eksik staj evrakları ve uygunsuz firma alanı.'),
      ).resolves.not.toThrow();
      expect(internship.status).toBe(InternshipStatus.REJECTED);
      expect(mockTransactionManager.create).toHaveBeenNthCalledWith(1,
        InternshipStatusHistoryEntity,
        expect.objectContaining({
          fromStatus: InternshipStatus.PENDING_COMMISSION,
          toStatus: InternshipStatus.REJECTED,
          reason: 'Eksik staj evrakları ve uygunsuz firma alanı.',
          changedBy: academicId,
        }),
      );
      expect(mockTransactionManager.create).toHaveBeenNthCalledWith(2,
        NotificationOutboxEntity,
        expect.objectContaining({
          recipientEmail: 'student@example.com',
          subject: 'Staj Başvurunuz Reddedildi',
          status: 'PENDING',
        }),
      );
    });

    it('rejects application with short reason (<10 chars) with VALIDATION_ERROR', async () => {
      await expect(
        service.rejectApplication(internshipId, deptA, academicId, 'kısa'),
      ).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
      });
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('rejects a short revision reason before loading or writing the internship', async () => {
      await expect(
        service.requestRevisionApplication(internshipId, deptA, academicId, 'kısa'),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
      expect(mockInternshipRepo.findOne).not.toHaveBeenCalled();
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('requests revision with valid reason and unlocks draft', async () => {
      const internship = {
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.PENDING_COMMISSION,
        locked: true,
        student: { email: 'student@example.com' },
      };
      wireWorkflowTransaction(internship);

      await expect(
        service.requestRevisionApplication(
          internshipId,
          deptA,
          academicId,
          'Lütfen müstehaklık belgesini güncel tarihli olarak tekrar yükleyiniz.',
        ),
      ).resolves.not.toThrow();
      expect(internship).toMatchObject({
        status: InternshipStatus.REVISION_REQUESTED,
        locked: false,
      });
      expect(mockTransactionManager.create).toHaveBeenNthCalledWith(1,
        InternshipStatusHistoryEntity,
        expect.objectContaining({
          fromStatus: InternshipStatus.PENDING_COMMISSION,
          toStatus: InternshipStatus.REVISION_REQUESTED,
          reason: 'Lütfen müstehaklık belgesini güncel tarihli olarak tekrar yükleyiniz.',
          changedBy: academicId,
        }),
      );
      expect(mockTransactionManager.create).toHaveBeenNthCalledWith(2,
        NotificationOutboxEntity,
        expect.objectContaining({
          recipientEmail: 'student@example.com',
          subject: 'Staj Başvurunuz İçin Düzeltme İstendi',
          status: 'PENDING',
        }),
      );
    });
  });

  describe('Evaluation Detail Query', () => {
    it('returns logs, evaluation, and document links in the existing projection', async () => {
      const internship = {
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.PENDING_EVALUATION,
        startDate: new Date('2026-03-01T00:00:00.000Z'),
        endDate: new Date('2026-03-31T00:00:00.000Z'),
        employerApprovalIp: '203.0.113.5',
        student: { firstName: 'Ada', lastName: 'Yılmaz', studentNumber: 'S-1' },
        company: { name: 'Example Inc' },
        department: { name: 'Computer Engineering' },
      };
      const firstLogDate = new Date('2026-03-02T00:00:00.000Z');
      const secondLogDate = new Date('2026-03-03T00:00:00.000Z');
      const submittedAt = new Date('2026-04-01T00:00:00.000Z');
      mockInternshipRepo.findOne.mockResolvedValue(internship);
      mockDailyLogRepo.find.mockResolvedValue([
        { id: 'log-1', logDate: firstLogDate, content: 'Day one', attachmentStorageKey: null, revisionRequested: false },
        { id: 'log-2', logDate: secondLogDate, content: 'Day two', attachmentStorageKey: 'logbooks/log-2.pdf', revisionRequested: true },
      ]);
      mockEvaluationRepo.findOne.mockResolvedValue({
        method: 'EMPLOYER',
        employerName: 'Supervisor',
        grades: { quality: 5 },
        submittedAt,
        scannedSicilFisiPath: null,
      });
      mockDocumentRepo.find.mockResolvedValue([
        { id: 'form-1', documentType: { name: 'Başvuru Formu' } },
        { id: 'sicil-1', documentType: { name: 'Sicil Fişi' } },
      ]);

      await expect(service.getEvaluationDetail(internshipId, deptA)).resolves.toEqual({
        internship: {
          id: internshipId,
          startDate: '2026-03-01',
          endDate: '2026-03-31',
          totalDays: 2,
          status: InternshipStatus.PENDING_EVALUATION,
        },
        student: { name: 'Ada Yılmaz', number: 'S-1', department: 'Computer Engineering' },
        company: { name: 'Example Inc', supervisorName: 'Supervisor' },
        logs: [
          {
            id: 'log-1',
            date: '2026-03-02',
            department: 'Computer Engineering',
            content: 'Day one',
            attachmentUrl: null,
            revisionRequested: false,
          },
          {
            id: 'log-2',
            date: '2026-03-03',
            department: 'Computer Engineering',
            content: 'Day two',
            attachmentUrl: '/api/v1/daily-logs/log-2/attachment',
            revisionRequested: true,
          },
        ],
        evaluation: {
          method: 'EMPLOYER',
          employerName: 'Supervisor',
          grades: { quality: 5 },
          submittedAt: '2026-04-01T00:00:00.000Z',
          ipAddress: '203.0.113.5',
        },
        documents: {
          basvuruFormuUrl: `/internships/${internshipId}/documents/application-form`,
          stajDefteriUrl: `/internships/${internshipId}/staj-defteri`,
          sicilFisiUrl: `/internships/${internshipId}/documents/sicil-1/download`,
        },
      });
      expect(mockInternshipRepo.findOne).toHaveBeenCalledWith({
        where: { id: internshipId },
        relations: { student: true, company: true, department: true },
      });
      expect(mockDailyLogRepo.find).toHaveBeenCalledWith({
        where: { internshipId },
        order: { logDate: 'ASC' },
      });
      expect(mockEvaluationRepo.findOne).toHaveBeenCalledWith({ where: { internshipId } });
      expect(mockDocumentRepo.find).toHaveBeenCalledWith({
        where: { internshipId },
        relations: { documentType: true },
      });
    });

    it('rejects a cross-department evaluation detail before reading child records', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({ id: internshipId, departmentId: deptB });

      await expect(service.getEvaluationDetail(internshipId, deptA)).rejects.toMatchObject({
        code: 'FORBIDDEN',
      });
      expect(mockDailyLogRepo.find).not.toHaveBeenCalled();
      expect(mockEvaluationRepo.findOne).not.toHaveBeenCalled();
      expect(mockDocumentRepo.find).not.toHaveBeenCalled();
    });

    it('loads a scanned sicil fişi only after confirming the internship department', async () => {
      const scan = Buffer.from('scan contents');
      mockEvaluationRepo.findOne.mockResolvedValue({
        internshipId,
        scannedSicilFisiPath: 'sicil-fisi/scan.pdf',
      });
      mockInternshipRepo.findOne.mockResolvedValue({ id: internshipId, departmentId: deptA });
      mockFileStorage.get.mockResolvedValue(scan);

      await expect(service.getSicilFisiScan(internshipId, deptA)).resolves.toEqual({
        buffer: scan,
        filename: 'sicil-fisi.pdf',
        mimeType: 'application/pdf',
      });
      expect(mockEvaluationRepo.findOne).toHaveBeenCalledWith({ where: { internshipId } });
      expect(mockInternshipRepo.findOne).toHaveBeenCalledWith({ where: { id: internshipId } });
      expect(mockFileStorage.get).toHaveBeenCalledWith('sicil-fisi/scan.pdf');
    });

    it('does not read scanned storage for a missing scan or a foreign department', async () => {
      mockEvaluationRepo.findOne.mockResolvedValue({
        internshipId,
        scannedSicilFisiPath: null,
      });
      await expect(service.getSicilFisiScan(internshipId, deptA)).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
      expect(mockInternshipRepo.findOne).not.toHaveBeenCalled();
      expect(mockFileStorage.get).not.toHaveBeenCalled();

      mockEvaluationRepo.findOne.mockResolvedValue({
        internshipId,
        scannedSicilFisiPath: 'sicil-fisi/scan.pdf',
      });
      mockInternshipRepo.findOne.mockResolvedValue({ id: internshipId, departmentId: deptB });
      await expect(service.getSicilFisiScan(internshipId, deptA)).rejects.toMatchObject({
        code: 'FORBIDDEN',
      });
      expect(mockFileStorage.get).not.toHaveBeenCalled();
    });
  });

  describe('Evaluations (Logbook grading)', () => {
    it('finalizes evaluation with PASS outcome from EVALUATION or GRADED', async () => {
      const internship = {
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.EVALUATION,
        student: { email: 'student@example.com' },
      };
      mockInternshipRepo.findOne.mockResolvedValue(internship);
      mockEvaluationRepo.findOne.mockResolvedValue({
        id: 'eval-id',
        internshipId,
        evaluationMethod: 'DIGITAL',
      });

      await expect(
        service.finalizeEvaluation(internshipId, deptA, academicId, { result: 'PASS', note: 'Başarılı staj' }),
      ).resolves.not.toThrow();
      expect(internship).toMatchObject({
        status: InternshipStatus.COMPLETED,
        locked: true,
        academicFinalizedBy: academicId,
        academicFinalizedAt: mockDateProvider.now.mock.results[0].value,
      });
      expect(mockTransactionManager.create).toHaveBeenNthCalledWith(1,
        InternshipStatusHistoryEntity,
        expect.objectContaining({
          fromStatus: InternshipStatus.EVALUATION,
          toStatus: InternshipStatus.COMPLETED,
          reason: 'Sonuç: PASS - Not: Başarılı staj',
          changedBy: academicId,
        }),
      );
      expect(mockTransactionManager.create).toHaveBeenNthCalledWith(2,
        NotificationOutboxEntity,
        expect.objectContaining({
          recipientEmail: 'student@example.com',
          subject: 'Staj Değerlendirme Sonucunuz Açıklandı',
          status: 'PENDING',
          retryCount: 0,
        }),
      );
      expect(mockTransactionManager.save.mock.calls.map(([entity]: [unknown]) => entity)).toEqual([
        internship,
        expect.objectContaining({ __entityType: InternshipStatusHistoryEntity }),
        expect.objectContaining({ __entityType: NotificationOutboxEntity }),
      ]);
    });

    it('finalizes evaluation with FAIL outcome from EVALUATION', async () => {
      const internship = {
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.EVALUATION,
        student: { email: 'student@example.com' },
      };
      mockInternshipRepo.findOne.mockResolvedValue(internship);
      mockEvaluationRepo.findOne.mockResolvedValue({
        id: 'eval-id',
        internshipId,
        evaluationMethod: 'DIGITAL',
      });

      await expect(
        service.finalizeEvaluation(internshipId, deptA, academicId, { result: 'FAIL', note: 'Devamsızlık yetersiz' }),
      ).resolves.not.toThrow();
      expect(internship).toMatchObject({
        status: InternshipStatus.REJECTED,
        locked: true,
        academicFinalizedBy: academicId,
      });
      expect(mockTransactionManager.create).toHaveBeenCalledWith(
        InternshipStatusHistoryEntity,
        expect.objectContaining({
          fromStatus: InternshipStatus.EVALUATION,
          toStatus: InternshipStatus.REJECTED,
          reason: 'Sonuç: FAIL - Not: Devamsızlık yetersiz',
          changedBy: academicId,
        }),
      );
    });

    it('finalizes GRADED evaluation consistently and rejects contradictory numeric/official outcomes with 409', async () => {
      const internship = {
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.GRADED,
        student: { email: 'student@example.com' },
      };
      mockInternshipRepo.findOne.mockResolvedValue(internship);
      mockEvaluationRepo.findOne.mockResolvedValue({
        id: 'eval-id',
        internshipId,
        evaluationMethod: 'DIGITAL',
      });
      mockEvaluationReviewQueryRepository.findFinalGrade.mockResolvedValue({
        finalScore: 42,
        letterGrade: 'FF',
      });

      await expect(
        service.finalizeEvaluation(internshipId, deptA, academicId, { result: 'PASS' }),
      ).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });
      expect(mockDataSource.transaction).not.toHaveBeenCalled();

      await expect(
        service.finalizeEvaluation(internshipId, deptA, academicId, { result: 'FAIL' }),
      ).resolves.not.toThrow();
      expect(internship.status).toBe(InternshipStatus.REJECTED);

      mockInternshipRepo.findOne.mockResolvedValue({
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.PENDING_EVALUATION,
        student: { email: 'student@example.com' },
      });
      mockEvaluationReviewQueryRepository.findFinalGrade.mockResolvedValue(null);
      await expect(
        service.finalizeEvaluation(internshipId, deptA, academicId, { result: 'PASS' }),
      ).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });
    });

    it('blocks finalization when employer evaluation is missing (C-006)', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.EVALUATION,
        student: { email: 'student@example.com' },
      });
      mockEvaluationRepo.findOne.mockResolvedValue(null);

      await expect(
        service.finalizeEvaluation(internshipId, deptA, academicId, { result: 'PASS', note: 'Başarılı staj' }),
      ).rejects.toMatchObject({ code: 'EMPLOYER_EVALUATION_MISSING' });
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('checks department ownership before reading an evaluation or opening a transaction', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({
        id: internshipId,
        departmentId: deptB,
        status: InternshipStatus.EVALUATION,
        student: { email: 'student@example.com' },
      });

      await expect(
        service.finalizeEvaluation(internshipId, deptA, academicId, { result: 'PASS' }),
      ).rejects.toMatchObject({ code: 'FORBIDDEN' });
      expect(mockEvaluationRepo.findOne).not.toHaveBeenCalled();
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('keeps the existing internship evaluation lookup before the source-state conflict check', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.PENDING_COMMISSION,
        student: { email: 'student@example.com' },
      });
      mockEvaluationRepo.findOne.mockResolvedValue({ id: 'eval-id', internshipId });

      await expect(
        service.finalizeEvaluation(internshipId, deptA, academicId, { result: 'PASS' }),
      ).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });
      expect(mockEvaluationRepo.findOne).toHaveBeenCalledWith({ where: { internshipId } });
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('requests D4 logbook revision from EVALUATION -> ONGOING, revokes tokens, supersedes active evaluation, and flags logs', async () => {
      const internship = {
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.EVALUATION,
        locked: true,
        employerLogsApprovedAt: new Date('2026-06-05T10:00:00.000Z'),
        academicNote: null as string | null,
        student: { email: 'student@example.com' },
      };
      const activeEval = {
        id: 'eval-active-1',
        internshipId,
        supersededAt: null as Date | null,
        supersededBy: null as string | null,
        supersededReason: null as string | null,
      };
      mockInternshipRepo.findOne.mockResolvedValue(internship);
      mockTransactionManager.findOne.mockImplementation(async (entity: unknown) => {
        if (entity === EmployerEvaluationEntity) return activeEval;
        return null;
      });

      await expect(
        service.requestRevisionEvaluation(
          internshipId,
          deptA,
          academicId,
          'Günlük defter raporlarındaki 3. ve 4. gün detayları yetersizdir.',
        ),
      ).resolves.not.toThrow();

      expect(internship.status).toBe(InternshipStatus.ONGOING);
      expect(internship.locked).toBe(false);
      expect(internship.employerLogsApprovedAt).toBeNull();
      expect(internship.academicNote).toBe(
        'Günlük defter raporlarındaki 3. ve 4. gün detayları yetersizdir.',
      );
      expect(mockTransactionManager.update).toHaveBeenCalledWith(
        EmployerTokenEntity,
        {
          internshipId,
          isUsed: false,
          tokenType: EmployerTokenType.EVALUATION,
        },
        expect.objectContaining({
          isUsed: true,
        }),
      );
      expect(activeEval.supersededBy).toBe(academicId);
      expect(activeEval.supersededReason).toBe(
        'Günlük defter raporlarındaki 3. ve 4. gün detayları yetersizdir.',
      );
      const queryBuilder = mockTransactionManager.createQueryBuilder.mock.results[0].value;
      expect(queryBuilder.update).toHaveBeenCalledWith(DailyLogEntity);
      expect(queryBuilder.set).toHaveBeenCalledWith({
        revisionRequested: true,
        revisionFlagged: true,
      });
      expect(queryBuilder.where).toHaveBeenCalledWith('internship_id = :id', { id: internshipId });
      expect(mockTransactionManager.create).toHaveBeenCalledWith(
        InternshipStatusHistoryEntity,
        expect.objectContaining({
          internshipId,
          fromStatus: InternshipStatus.EVALUATION,
          toStatus: InternshipStatus.ONGOING,
          reason: 'Günlük defter raporlarındaki 3. ve 4. gün detayları yetersizdir.',
          changedBy: academicId,
        }),
      );
      expect(mockTransactionManager.save.mock.calls.map(([entity]: [unknown]) => entity)).toEqual([
        internship,
        activeEval,
        expect.objectContaining({ __entityType: AuditLogEntity }),
        expect.objectContaining({ __entityType: InternshipStatusHistoryEntity }),
        expect.objectContaining({ __entityType: NotificationOutboxEntity }),
      ]);
    });

    it('blocks evaluation revision requests outside PENDING_EVALUATION | EVALUATION (IMAS-021)', async () => {
      for (const disallowedStatus of [
        InternshipStatus.COMPLETED,
        InternshipStatus.REJECTED,
        InternshipStatus.GRADED,
        InternshipStatus.ONGOING,
        InternshipStatus.DRAFT,
      ]) {
        mockInternshipRepo.findOne.mockResolvedValue({
          id: internshipId,
          departmentId: deptA,
          status: disallowedStatus,
          student: { email: 'student@example.com' },
        });

        await expect(
          service.requestRevisionEvaluation(
            internshipId,
            deptA,
            academicId,
            'Please revise the completed internship logbook records.',
          ),
        ).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });
      }
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('resends employer magic link with rate limit under 3 when PENDING_EVALUATION and no active evaluation', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.PENDING_EVALUATION,
        company: { name: 'Test A.Ş.', contactEmail: 'hr@test.com' },
      });
      mockTokenRepo.count.mockResolvedValue(1);

      const res = await service.resendEmployerLink(internshipId, deptA);
      expect(res).toEqual({
        success: true,
        message: 'İşveren değerlendirme bağlantısı başarıyla yeniden gönderildi.',
      });
      expect(mockTokenRepo.count).toHaveBeenCalledWith({
        where: {
          internshipId,
          createdAt: expect.anything(),
        },
      });
      expect(mockTransactionManager.update).toHaveBeenCalledWith(
        EmployerTokenEntity,
        { internshipId, isUsed: false },
        {
          isUsed: true,
          usedAt: mockDateProvider.now.mock.results[0].value,
          consumedAt: mockDateProvider.now.mock.results[0].value,
        },
      );
      const token = mockTransactionManager.create.mock.calls.find(([type]: [unknown]) => type === EmployerTokenEntity)?.[1];
      const outbox = mockTransactionManager.create.mock.calls.find(([type]: [unknown]) => type === NotificationOutboxEntity)?.[1];
      expect(token).toEqual(expect.objectContaining({
        internshipId,
        tokenType: EmployerTokenType.EVALUATION,
        expiresAt: new Date('2026-09-26T12:00:00.000Z'),
        isUsed: false,
        usedAt: null,
      }));
      expect(token.tokenHash).toMatch(/^[a-f0-9]{64}$/);
      const magicLink = outbox.body.match(/https?:\/\/[^\s"<]+/u)?.[0];
      expect(magicLink).toMatch(/^http:\/\/localhost:5183\/employer\/evaluate\/[a-f0-9]{64}$/u);
      const plainToken = magicLink?.split('/employer/evaluate/')[1];
      expect(token.tokenHash).toBe(createHash('sha256').update(plainToken!).digest('hex'));
      expect(outbox).toEqual(expect.objectContaining({
        recipientEmail: 'hr@test.com',
        subject: 'Stajyer Değerlendirme Formu (Yeniden Gönderildi)',
        status: 'PENDING',
        retryCount: 0,
      }));
      expect(mockTransactionManager.save.mock.calls.map(([entityType]: [unknown]) => entityType)).toEqual([
        EmployerTokenEntity,
        NotificationOutboxEntity,
      ]);
    });

    it('rejects employer link resend outside PENDING_EVALUATION (409)', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.EVALUATION,
      });

      await expect(service.resendEmployerLink(internshipId, deptA)).rejects.toMatchObject({
        code: 'INVALID_STATE',
      });
      expect(mockTransactionManager.save).not.toHaveBeenCalled();
    });

    it('checks internship existence and department ownership before counting or writing tokens', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({ id: internshipId, departmentId: deptB });

      await expect(service.resendEmployerLink(internshipId, deptA)).rejects.toMatchObject({
        code: 'FORBIDDEN',
      });
      expect(mockTokenRepo.count).not.toHaveBeenCalled();
      expect(mockTransactionManager.save).not.toHaveBeenCalled();
    });

    it('returns not found without counting tokens or opening a transaction', async () => {
      mockInternshipRepo.findOne.mockResolvedValue(null);

      await expect(service.resendEmployerLink(internshipId, deptA)).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
      expect(mockTokenRepo.count).not.toHaveBeenCalled();
      expect(mockTransactionManager.save).not.toHaveBeenCalled();
    });

    it('blocks employer resend link if rate limit exceeded (>=3 in 1 hour)', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.PENDING_EVALUATION,
        company: { name: 'Test A.Ş.', contactEmail: 'hr@test.com' },
      });
      mockTokenRepo.count.mockResolvedValue(3);

      await expect(service.resendEmployerLink(internshipId, deptA)).rejects.toMatchObject({
        code: 'TOO_MANY_REQUESTS',
      });
      expect(mockTransactionManager.save).not.toHaveBeenCalled();
    });

    it('prefers the internship supervisor email over the related and company addresses', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.PENDING_EVALUATION,
        supervisorEmail: '  supervisor@test.com  ',
        supervisor: { email: 'relation@test.com' },
        company: { contactEmail: 'company@test.com' },
      });

      await service.resendEmployerLink(internshipId, deptA);
      const outbox = mockTransactionManager.create.mock.calls.find(([type]: [unknown]) => type === NotificationOutboxEntity)?.[1];
      expect(outbox.recipientEmail).toBe('supervisor@test.com');
    });

    it('creates the employer token and returns success even when there is no email recipient', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.PENDING_EVALUATION,
      });

      await expect(service.resendEmployerLink(internshipId, deptA)).resolves.toEqual({
        success: true,
        message: 'İşveren değerlendirme bağlantısı başarıyla yeniden gönderildi.',
      });
      expect(mockTransactionManager.create).toHaveBeenCalledWith(
        EmployerTokenEntity,
        expect.objectContaining({ internshipId, isUsed: false }),
      );
      expect(mockTransactionManager.create).not.toHaveBeenCalledWith(
        NotificationOutboxEntity,
        expect.anything(),
      );
      expect(mockTransactionManager.save).toHaveBeenCalledTimes(1);
    });

    it('submits manual evaluation with scanned PDF to MinIO storage', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.PENDING_EVALUATION,
        company: { name: 'Test A.Ş.' },
      });
      mockTransactionManager.findOne.mockImplementation(async (entityType: unknown, opts: unknown) => {
        if (entityType === InternshipEntity) {
          const found = await mockInternshipRepo.findOne(opts);
          return found ? {
            studentId: 'student-1',
            companyId: 'company-1',
            startDate: new Date('2026-07-01T00:00:00Z'),
            endDate: new Date('2026-08-01T00:00:00Z'),
            gradingData: {},
            locked: false,
            approvedAt: null,
            approvedBy: null,
            createdAt: new Date('2026-06-01T00:00:00Z'),
            updatedAt: new Date('2026-06-01T00:00:00Z'),
            ...found,
          } : null;
        }
        return entityType === DocumentTypeEntity ? { id: 'doc-type-id' } : null;
      });

      const dto = {
        employerName: 'Mühendis Mehmet',
        grades: {
          attendance: { letter: 'A' as const },
          effort: { letter: 'B' as const },
          timeliness: { letter: 'A' as const },
          conduct: { letter: 'A' as const },
          teamwork: { letter: 'B' as const },
          ethics: { letter: 'A' as const },
          self_improvement: { letter: 'A' as const },
        },
        scannedPdfBase64: Buffer.from('%PDF-1.4 test').toString('base64'),
      };

      const res = await service.manualEvaluation(internshipId, deptA, academicId, dto);
      expect(res).toBeDefined();
      expect(mockFileStorage.save).toHaveBeenCalledWith(
        Buffer.from('%PDF-1.4 test'),
        'sicil-fisi',
        expect.stringMatching(/\.pdf$/),
      );
      expect(mockDataSource.transaction).toHaveBeenCalledOnce();
      expect(mockTransactionManager.create).toHaveBeenCalledWith(
        EmployerEvaluationEntity,
        expect.objectContaining({
          internshipId,
          method: EvaluationMethod.MANUAL,
          employerName: 'Mühendis Mehmet',
          enteredBy: academicId,
          grades: {
            attendance: { letter: 'A', score: 5 },
            effort: { letter: 'B', score: 4 },
            timeliness: { letter: 'A', score: 5 },
            conduct: { letter: 'A', score: 5 },
            teamwork: { letter: 'B', score: 4 },
            ethics: { letter: 'A', score: 5 },
            self_improvement: { letter: 'A', score: 5 },
          },
          scannedSicilFisiPath: 'resources/test.pdf',
          submittedAt: mockDateProvider.now.mock.results[0].value,
        }),
      );
      expect(mockTransactionManager.findOne).toHaveBeenCalledWith(DocumentTypeEntity, {
        where: { departmentId: deptA, name: 'Staj Sicil Fişi (Taranmış)' },
      });
      expect(mockTransactionManager.create).toHaveBeenCalledWith(
        ApplicationDocumentEntity,
        expect.objectContaining({
          internshipId,
          documentTypeId: 'doc-type-id',
          filePath: 'resources/test.pdf',
          originalFilename: 'elden-teslim-sicil-fisi.pdf',
          status: ApplicationDocumentStatus.ACCEPTED,
          versionNumber: 1,
        }),
      );
    });

    it('rejects manual evaluation with a foreign department before storage or writes', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({ id: internshipId, departmentId: deptB });

      await expect(
        service.manualEvaluation(internshipId, deptA, academicId, { grades: {} } as any),
      ).rejects.toMatchObject({ code: 'FORBIDDEN' });
      expect(mockFileStorage.save).not.toHaveBeenCalled();
      expect(mockTransactionManager.save).not.toHaveBeenCalled();
    });

    it('rejects an invalid manual grade before storage or writes', async () => {
      mockInternshipRepo.findOne.mockResolvedValue({
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.PENDING_EVALUATION,
      });

      await expect(
        service.manualEvaluation(internshipId, deptA, academicId, {
          grades: {
            attendance: { letter: 'Z' },
            effort: { letter: 'A' },
            timeliness: { letter: 'A' },
            conduct: { letter: 'A' },
            teamwork: { letter: 'A' },
            ethics: { letter: 'A' },
            self_improvement: { letter: 'A' },
          },
          scannedPdfBase64: Buffer.from('pdf').toString('base64'),
        } as any),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
      expect(mockFileStorage.save).not.toHaveBeenCalled();
      expect(mockTransactionManager.save).not.toHaveBeenCalled();

      await expect(
        service.manualEvaluation(internshipId, deptA, academicId, {
          employerName: 'Mühendis Mehmet',
          grades: {
            attendance: { letter: 'A' },
            effort: { letter: 'A' },
            timeliness: { letter: 'A' },
            conduct: { letter: 'A' },
            teamwork: { letter: 'A' },
            ethics: { letter: 'A' },
            self_improvement: { letter: 'A' },
          },
          scannedPdfBase64: Buffer.from('<html>not-a-pdf</html>').toString('base64'),
        } as any),
      ).rejects.toMatchObject({ code: 'FILE_TYPE_NOT_ALLOWED' });
      expect(mockFileStorage.save).not.toHaveBeenCalled();
    });

    it('supersedes an existing active evaluation with overrideReason and retains prior scan when omitted (D8)', async () => {
      const fullGrades = {
        attendance: { letter: 'B', score: 4 },
        effort: { letter: 'B', score: 4 },
        timeliness: { letter: 'B', score: 4 },
        conduct: { letter: 'B', score: 4 },
        teamwork: { letter: 'B', score: 4 },
        ethics: { letter: 'B', score: 4 },
        self_improvement: { letter: 'B', score: 4 },
      };
      const previousEvaluation = {
        id: 'evaluation-1',
        internshipId,
        method: EvaluationMethod.DIGITAL,
        employerName: 'Previous supervisor',
        enteredBy: null,
        grades: fullGrades,
        comments: null,
        scannedSicilFisiPath: 'sicil-fisi/previous.pdf',
        submittedAt: new Date('2026-08-01T00:00:00.000Z'),
        updatedAt: new Date('2026-08-01T00:00:00.000Z'),
        supersededAt: null as Date | null,
      };
      mockInternshipRepo.findOne.mockResolvedValue({
        id: internshipId,
        departmentId: deptA,
        status: InternshipStatus.EVALUATION,
      });
      mockTransactionManager.findOne.mockImplementation(async (entityType: unknown, opts: unknown) => {
        if (entityType === InternshipEntity) {
          const found = await mockInternshipRepo.findOne(opts);
          return found ? {
            studentId: 'student-1',
            companyId: 'company-1',
            startDate: new Date('2026-07-01T00:00:00Z'),
            endDate: new Date('2026-08-01T00:00:00Z'),
            gradingData: {},
            locked: false,
            approvedAt: null,
            approvedBy: null,
            createdAt: new Date('2026-06-01T00:00:00Z'),
            updatedAt: new Date('2026-06-01T00:00:00Z'),
            ...found,
          } : null;
        }
        return entityType === EmployerEvaluationEntity ? previousEvaluation : null;
      });
      const dto = {
        employerName: 'Updated supervisor',
        grades: {
          attendance: { letter: 'A' },
          effort: { letter: 'A' },
          timeliness: { letter: 'A' },
          conduct: { letter: 'A' },
          teamwork: { letter: 'A' },
          ethics: { letter: 'A' },
          self_improvement: { letter: 'A' },
        },
        overrideReason: 'Komisyon incelemesi sonrası değerlendirme güncellendi.',
      };

      const res = await service.manualEvaluation(internshipId, deptA, academicId, dto as any);
      expect(res.method).toBe(EvaluationMethod.MANUAL_OVERRIDE);
      expect(mockTransactionManager.update).toHaveBeenCalledWith(
        EmployerEvaluationEntity,
        expect.objectContaining({ id: 'evaluation-1' }),
        expect.objectContaining({
          supersededAt: mockDateProvider.now.mock.results[0].value,
          supersededBy: academicId,
          supersededReason: 'Komisyon incelemesi sonrası değerlendirme güncellendi.',
        }),
      );
      expect(previousEvaluation.method).toBe(EvaluationMethod.DIGITAL);
      expect(mockTransactionManager.create).toHaveBeenCalledWith(
        AuditLogEntity,
        expect.objectContaining({
          userId: academicId,
          userRole: 'ACADEMIC',
          method: 'MANUAL_EVALUATION_OVERRIDE',
          path: `/api/v1/academic/evaluations/${internshipId}/manual-evaluation`,
          statusCode: 200,
        }),
      );
      expect(mockTransactionManager.create).toHaveBeenCalledWith(
        EmployerEvaluationEntity,
        expect.objectContaining({
          employerName: 'Updated supervisor',
          scannedSicilFisiPath: 'sicil-fisi/previous.pdf',
          supersededAt: null,
        }),
      );
      expect(mockFileStorage.save).not.toHaveBeenCalled();
    });
  });

  describe('Document Types CRUD (Department-Locked)', () => {
    it('creates document type with departmentId auto-injected', async () => {
      const dto = {
        name: 'Ek Staj Belgesi',
        description: 'Bölüme özel zorunlu belge',
        source: 'EXTERNAL_UPLOAD' as const,
        allowedFormats: ['pdf'],
        maxSizeMb: 5,
        isRequired: true,
        displayOrder: 2,
      };

      const created = await service.createDocumentType(deptA, dto);
      expect(created.departmentId).toBe(deptA);
      expect(created.name).toBe('Ek Staj Belgesi');
    });

    it('updates document type in own department', async () => {
      mockDocumentTypeRepo.findByIdAndDepartment.mockResolvedValue({
        id: 'doc-type-1',
        departmentId: deptA,
        name: 'Eski Ad',
      });

      const updated = await service.updateDocumentType('doc-type-1', deptA, { name: 'Yeni Ad' });
      expect(updated.name).toBe('Yeni Ad');
    });

    it('fails to update document type of another department (404 NOT_FOUND)', async () => {
      mockDocumentTypeRepo.findByIdAndDepartment.mockResolvedValue(null);
      await expect(
        service.updateDocumentType('doc-type-1', deptB, { name: 'Yeni Ad' }),
      ).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
    });

    it('deletes document type in own department', async () => {
      mockDocumentTypeRepo.findByIdAndDepartment.mockResolvedValue({
        id: 'doc-type-1',
        departmentId: deptA,
      });

      await expect(service.deleteDocumentType('doc-type-1', deptA)).resolves.not.toThrow();
      expect(mockDocumentTypeRepo.findByIdAndDepartment).toHaveBeenCalledWith('doc-type-1', deptA);
      expect(mockDocumentTypeRepo.deleteById).toHaveBeenCalledWith('doc-type-1');
    });
  });

  describe('Academic Resources Drive', () => {
    it('uploads file to MinIO and saves entity', async () => {
      const mockFile = {
        originalname: 'staj_yonergesi.pdf',
        buffer: Buffer.from('%PDF-1.4\nPDF_CONTENT'),
        mimetype: 'application/pdf',
        size: 1024,
      } as Express.Multer.File;

      const res = await service.uploadResource(
        deptA,
        academicId,
        'Staj Yönergesi 2026',
        'Staj kuralları kılavuzu',
        mockFile,
      );

      expect(mockFileStorage.save).toHaveBeenCalled();
      expect(mockFileStorage.save).toHaveBeenCalledWith(
        mockFile.buffer,
        'resources',
        expect.stringMatching(/^[0-9a-f-]{36}_staj_yonergesi\.pdf$/),
      );
      expect(mockResourceRepo.create).toHaveBeenCalledWith({
        departmentId: deptA,
        title: 'Staj Yönergesi 2026',
        description: 'Staj kuralları kılavuzu',
        filePath: 'resources/test.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1024,
        uploadedBy: academicId,
      });
      expect(res.departmentId).toBe(deptA);
      expect(res.title).toBe('Staj Yönergesi 2026');
    });

    it('rejects oversized or spoofed resource uploads before writing to storage', async () => {
      await expect(
        service.uploadResource(deptA, academicId, 'Valid Title', undefined, {
          originalname: 'bad.pdf',
          buffer: Buffer.from('not-a-pdf'),
          mimetype: 'application/pdf',
          size: 100,
        } as Express.Multer.File),
      ).rejects.toMatchObject({ code: 'FILE_TYPE_NOT_ALLOWED' });

      await expect(
        service.uploadResource(deptA, academicId, 'Too Large', undefined, {
          originalname: 'big.pdf',
          buffer: Buffer.from('%PDF-1.4\nok'),
          mimetype: 'application/pdf',
          size: 5 * 1024 * 1024 + 1,
        } as Express.Multer.File),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

      expect(mockFileStorage.save).not.toHaveBeenCalled();
    });

    it('deletes resource from storage and database', async () => {
      mockResourceRepo.findByIdAndDepartment.mockResolvedValue({
        id: 'res-1',
        departmentId: deptA,
        filePath: 'resources/test.pdf',
      });

      await expect(service.deleteResource('res-1', deptA)).resolves.not.toThrow();
      expect(mockFileStorage.delete).toHaveBeenCalledWith('resources/test.pdf');
      expect(mockResourceRepo.findByIdAndDepartment).toHaveBeenCalledWith('res-1', deptA);
      expect(mockResourceRepo.deleteById).toHaveBeenCalledWith('res-1');
      expect(mockResourceRepo.deleteById.mock.invocationCallOrder[0]).toBeLessThan(
        mockFileStorage.delete.mock.invocationCallOrder[0],
      );
    });

    it('downloads resource content', async () => {
      mockResourceRepo.findByIdAndDepartment.mockResolvedValue({
        id: 'res-1',
        departmentId: deptA,
        filePath: 'resources/test.pdf',
        mimeType: 'application/pdf',
        title: 'staj_yonergesi',
      });

      const dl = await service.downloadResource('res-1', deptA);
      expect(dl.mimeType).toBe('application/pdf');
      expect(dl.filename).toBe('staj_yonergesi.pdf');
      expect(mockFileStorage.get).toHaveBeenCalledWith('resources/test.pdf');
    });
  });

  describe('Profile', () => {
    it('returns the existing academic profile projection and fallback values', async () => {
      mockUserRepo.findByIdWithDepartment.mockResolvedValue({
        id: academicId,
        email: 'academic@ktun.edu.tr',
        firstName: 'Ada',
        lastName: 'Lovelace',
        role: 'ACADEMIC',
        departmentId: deptA,
        department: { name: 'Bilgisayar Mühendisliği', facultyName: 'Mühendislik Fakültesi' },
        phone: null,
        address: null,
        tcKimlik: null,
        profilePhotoPath: null,
      });

      await expect(service.getProfile(academicId)).resolves.toEqual({
        id: academicId,
        email: 'academic@ktun.edu.tr',
        firstName: 'Ada',
        lastName: 'Lovelace',
        role: 'ACADEMIC',
        departmentId: deptA,
        departmentName: 'Bilgisayar Mühendisliği',
        facultyName: 'Mühendislik Fakültesi',
        phone: '',
        address: '',
        tcKimlik: '',
        profilePhotoPath: null,
      });
      expect(mockUserRepo.findByIdWithDepartment).toHaveBeenCalledWith(academicId);
    });

    it('trims profile fields, saves them, and returns the refreshed projection', async () => {
      const user = {
        id: academicId,
        email: 'academic@ktun.edu.tr',
        firstName: 'Ada',
        lastName: 'Lovelace',
        role: 'ACADEMIC',
        departmentId: deptA,
        department: { name: 'Bilgisayar Mühendisliği', facultyName: 'Mühendislik Fakültesi' },
        phone: 'Old phone',
        address: 'Old address',
        tcKimlik: null,
        profilePhotoPath: null,
      };
      mockUserRepo.findById
        .mockResolvedValueOnce(user)
      mockUserRepo.findByIdWithDepartment.mockResolvedValueOnce(user);

      await expect(service.updateProfile(academicId, {
        phone: ' +90 (555) 123-45-67 ',
        address: '  Yeni adres  ',
      })).resolves.toMatchObject({
        phone: '+90 (555) 123-45-67',
        address: 'Yeni adres',
      });

      expect(mockUserRepo.save).toHaveBeenCalledWith(user);
      expect(user.phone).toBe('+90 (555) 123-45-67');
      expect(user.address).toBe('Yeni adres');
      expect(mockUserRepo.findById).toHaveBeenCalledWith(academicId);
      expect(mockUserRepo.findByIdWithDepartment).toHaveBeenCalledWith(academicId);
    });

    it('rejects invalid phone text before saving profile changes', async () => {
      mockUserRepo.findById.mockResolvedValue({
        id: academicId,
        phone: null,
        address: null,
      });

      await expect(service.updateProfile(academicId, { phone: '555-ABC' })).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
      });
      expect(mockUserRepo.save).not.toHaveBeenCalled();
    });
  });
});
