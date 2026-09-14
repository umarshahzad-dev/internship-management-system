import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, DataSource, MoreThan, IsNull } from 'typeorm';
import { randomUUID, createHash } from 'crypto';
import * as path from 'path';

import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity';
import { CompanyEntity } from '../../infrastructure/database/entities/company.entity';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity';
import { DocumentTypeEntity } from '../../infrastructure/database/entities/document-type.entity';
import { AcademicCalendarEntity } from '../../infrastructure/database/entities/academic-calendar.entity';
import { HolidayEntity } from '../../infrastructure/database/entities/holiday.entity';
import { AcademicResourceEntity } from '../../infrastructure/database/entities/academic-resource.entity';
import { NotificationOutboxEntity, OutboxStatus } from '../../infrastructure/database/entities/notification-outbox.entity';
import { EmployerTokenEntity } from '../../infrastructure/database/entities/employer-token.entity';
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { AnnouncementEntity } from '../../infrastructure/database/entities/announcement.entity';
import { DepartmentEntity } from '../../infrastructure/database/entities/department.entity';

import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { ApplicationDocumentStatus } from '../../domain/enums/application-document-status.enum';
import { DocumentSource } from '../../domain/enums/document-source.enum';
import { UserRole } from '../../domain/value-objects/role.vo';
import { DomainException } from '../../common/exceptions/domain.exception';
import { assertMimeType } from '../../common/files/validate-upload';

import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { ITokenGenerator } from '../../application/ports/token-generator.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IConfigProvider } from '../../application/ports/config-provider.port';

import { CompleteInternshipUseCase } from '../../application/use-cases/internship/complete-internship.use-case';
import { GenerateApplicationFormUseCase } from '../../application/use-cases/internship/generate-application-form.use-case';
import { GenerateStajDefteriUseCase } from '../../application/use-cases/daily-log/generate-staj-defteri.use-case';
import { GenerateSicilFisiUseCase } from '../../application/use-cases/internship/generate-sicil-fisi.use-case';
import { GenerateZorunluStajBelgesiUseCase } from '../../application/use-cases/internship/generate-zorunlu-staj-belgesi.use-case';

import {
  CreateDraftInternshipDto,
  UpdateDraftInternshipDto,
  CreateDailyLogDto,
  UpdateDailyLogDto,
  UpdateStudentProfileDto,
  PaginationQueryDto,
} from './dto/student.dto';

const ACTIVE_STATUSES = [
  InternshipStatus.DRAFT,
  InternshipStatus.PENDING_COMMISSION,
  InternshipStatus.APPROVED_PENDING_SGK,
  InternshipStatus.ONGOING,
  InternshipStatus.PENDING_EVALUATION,
  InternshipStatus.REVISION_REQUESTED,
  InternshipStatus.APPLIED,
  InternshipStatus.REVISION,
  InternshipStatus.APPROVED,
  InternshipStatus.EVALUATION,
  InternshipStatus.PENDING_EMPLOYER,
];

@Injectable()
export class StudentService {
  private readonly logger = new Logger(StudentService.name);

  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internshipRepo: Repository<InternshipEntity>,
    @InjectRepository(DailyLogEntity)
    private readonly dailyLogRepo: Repository<DailyLogEntity>,
    @InjectRepository(CompanyEntity)
    private readonly companyRepo: Repository<CompanyEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
    @InjectRepository(ApplicationDocumentEntity)
    private readonly appDocRepo: Repository<ApplicationDocumentEntity>,
    @InjectRepository(DocumentTypeEntity)
    private readonly docTypeRepo: Repository<DocumentTypeEntity>,
    @InjectRepository(AcademicCalendarEntity)
    private readonly calendarRepo: Repository<AcademicCalendarEntity>,
    @InjectRepository(HolidayEntity)
    private readonly holidayRepo: Repository<HolidayEntity>,
    @InjectRepository(AcademicResourceEntity)
    private readonly resourceRepo: Repository<AcademicResourceEntity>,
    @InjectRepository(NotificationOutboxEntity)
    private readonly outboxRepo: Repository<NotificationOutboxEntity>,
    @InjectRepository(EmployerTokenEntity)
    private readonly tokenRepo: Repository<EmployerTokenEntity>,
    @InjectRepository(EmployerEvaluationEntity)
    private readonly evaluationRepo: Repository<EmployerEvaluationEntity>,
    @InjectRepository(InternshipStatusHistoryEntity)
    private readonly historyRepo: Repository<InternshipStatusHistoryEntity>,
    @InjectRepository(AnnouncementEntity)
    private readonly announcementRepo: Repository<AnnouncementEntity>,
    private readonly workingDaysCalc: WorkingDaysCalculator,
    private readonly fileStorage: IFileStorage,
    private readonly tokenGenerator: ITokenGenerator,
    private readonly dateProvider: IDateProvider,
    private readonly configProvider: IConfigProvider,
    private readonly completeInternshipUseCase: CompleteInternshipUseCase,
    private readonly generateApplicationFormUseCase: GenerateApplicationFormUseCase,
    private readonly generateStajDefteriUseCase: GenerateStajDefteriUseCase,
    private readonly generateSicilFisiUseCase: GenerateSicilFisiUseCase,
    private readonly generateZorunluStajBelgesiUseCase: GenerateZorunluStajBelgesiUseCase,
    private readonly dataSource: DataSource,
  ) {}

  private getHolidayWhere(departmentId?: string | null) {
    return departmentId
      ? [{ departmentId }, { departmentId: IsNull() }]
      : [{ departmentId: IsNull() }];
  }

  // -------------------------------------------------------------
  // 4.1.1 STUDENT DASHBOARD SUMMARY
  // -------------------------------------------------------------
  async getDashboard(studentId: string) {
    const student = await this.userRepo.findOne({
      where: { id: studentId },
      relations: { department: true },
    });
    if (!student) {
      throw new DomainException('NOT_FOUND', 'Öğrenci bulunamadı', 404);
    }

    // 1. Active Internship
    const activeEntity = await this.internshipRepo.findOne({
      where: {
        studentId,
        status: In(ACTIVE_STATUSES),
      },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    });

    let activeInternship: Record<string, unknown> | null = null;
    const now = this.dateProvider.now();

    if (activeEntity) {
      // Holidays
      const holidays = await this.holidayRepo.find({
        where: student.departmentId
          ? [
              { departmentId: student.departmentId },
              { departmentId: IsNull() },
            ]
          : [{ departmentId: IsNull() }],
      });
      const holidayDates = holidays.map((h) => h.holidayDate);

      let daysResult = { workingDays: [] as Date[], workingDaysCount: 0 };
      const start = new Date(activeEntity.startDate);
      const end = new Date(activeEntity.endDate);
      if (start <= end) {
        try {
          daysResult = this.workingDaysCalc.calculate(start, end, holidayDates);
        } catch {
          daysResult = { workingDays: [], workingDaysCount: 0 };
        }
      }

      // Next Action derivation
      let nextAction = 'UPLOAD_DOCUMENTS';
      if (activeEntity.status === InternshipStatus.REVISION_REQUESTED) {
        nextAction = 'REVISION_REQUIRED';
      } else if (activeEntity.status === InternshipStatus.DRAFT) {
        nextAction = 'UPLOAD_DOCUMENTS';
      } else if (activeEntity.status === InternshipStatus.PENDING_COMMISSION) {
        nextAction = 'WAIT_FOR_COMMISSION';
      } else if (activeEntity.status === InternshipStatus.APPROVED_PENDING_SGK) {
        nextAction = 'WAIT_FOR_SGK';
      } else if (activeEntity.status === InternshipStatus.ONGOING) {
        const filledLogsCount = await this.dailyLogRepo.count({
          where: { internshipId: activeEntity.id },
        });
        if (filledLogsCount >= daysResult.workingDaysCount && daysResult.workingDaysCount > 0) {
          nextAction = 'LOGBOOK_READY';
        } else {
          nextAction = 'START_LOGGING';
        }
      } else if (
        activeEntity.status === InternshipStatus.PENDING_EVALUATION ||
        activeEntity.status === InternshipStatus.EVALUATION
      ) {
        const evaluation = await this.evaluationRepo.findOne({
          where: { internshipId: activeEntity.id },
        });
        if (evaluation) {
          nextAction = 'WAIT_FOR_GRADING';
        } else {
          nextAction = 'WAIT_FOR_EMPLOYER';
        }
      } else if (activeEntity.status === InternshipStatus.GRADED) {
        nextAction = 'WAIT_FOR_GRADING';
      } else if (activeEntity.status === InternshipStatus.COMPLETED) {
        nextAction = 'DONE';
      }

      // Revision note if REVISION_REQUESTED
      let revisionNote: string | null = activeEntity.academicNote ?? null;
      if (!revisionNote && activeEntity.status === InternshipStatus.REVISION_REQUESTED) {
        const lastRevHistory = await this.historyRepo.findOne({
          where: {
            internshipId: activeEntity.id,
            toStatus: InternshipStatus.REVISION_REQUESTED,
          },
          order: { changedAt: 'DESC' },
        });
        revisionNote = lastRevHistory?.reason ?? null;
      }

      // Employer evaluation token status
      const latestToken = await this.tokenRepo.findOne({
        where: { internshipId: activeEntity.id, tokenType: EmployerTokenType.EVALUATION },
        order: { createdAt: 'DESC' },
      });

      let employerEvaluationStatus: 'PENDING' | 'SUBMITTED' | 'EXPIRED' | null = null;
      let employerTokenExpiresAt: string | null = null;

      if (latestToken) {
        employerTokenExpiresAt = latestToken.expiresAt.toISOString();
        if (latestToken.isUsed) {
          employerEvaluationStatus = 'SUBMITTED';
        } else if (new Date(latestToken.expiresAt) < now) {
          employerEvaluationStatus = 'EXPIRED';
        } else {
          employerEvaluationStatus = 'PENDING';
        }
      }

      activeInternship = {
        id: activeEntity.id,
        status: activeEntity.status,
        startDate: new Date(activeEntity.startDate).toISOString().slice(0, 10),
        endDate: new Date(activeEntity.endDate).toISOString().slice(0, 10),
        totalWorkingDays: daysResult.workingDaysCount,
        companyName: activeEntity.company?.name || 'Belirtilmedi',
        companyIsVerified: Boolean(activeEntity.company?.isVerified),
        nextAction,
        revisionNote,
        employerEvaluationStatus,
        employerTokenExpiresAt,
      };
    }

    // 2. History
    const historyEntities = await this.internshipRepo.find({
      where: {
        studentId,
        status: In([
          InternshipStatus.COMPLETED,
          InternshipStatus.REJECTED,
          InternshipStatus.CANCELLED,
          InternshipStatus.WITHDRAWN,
        ]),
      },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    });

    const history = historyEntities.map((h) => {
      let outcome: string | null = null;
      if (h.status === InternshipStatus.COMPLETED) outcome = 'PASS';
      else if (h.status === InternshipStatus.REJECTED) outcome = 'FAIL';
      return {
        id: h.id,
        status: h.status,
        companyName: h.company?.name || 'Belirtilmedi',
        startDate: new Date(h.startDate).toISOString().slice(0, 10),
        endDate: new Date(h.endDate).toISOString().slice(0, 10),
        outcome,
      };
    });

    // 3. Announcements (Global + Student Department)
    const announcements = await this.announcementRepo.find({
      where: student.departmentId
        ? [
            { isActive: true, departmentId: student.departmentId },
            { isActive: true, departmentId: IsNull() },
          ]
        : [{ isActive: true, departmentId: IsNull() }],
      order: { createdAt: 'DESC' },
      take: 5,
    });

    // 4. Upcoming Calendar
    const terms = await this.calendarRepo.find({
      order: { applicationStart: 'ASC' },
    });

    const holidays = await this.holidayRepo.find({
      where: student.departmentId
        ? [
            { departmentId: student.departmentId },
            { departmentId: IsNull() },
          ]
        : [{ departmentId: IsNull() }],
      order: { holidayDate: 'ASC' },
    });

    const activeWindow = terms.find((t) => {
      const s = new Date(t.applicationStart);
      const e = new Date(t.applicationEnd);
      return now >= s && now <= e;
    });

    return {
      activeInternship,
      history,
      announcements: announcements.map((a) => ({
        id: a.id,
        title: a.title,
        content: a.content,
        createdAt: a.createdAt,
      })),
      upcomingCalendar: {
        terms: terms.map((t) => ({
          id: t.id,
          termName: t.termName,
          applicationStart: new Date(t.applicationStart).toISOString().slice(0, 10),
          applicationEnd: new Date(t.applicationEnd).toISOString().slice(0, 10),
          internshipStart: new Date(t.internshipStart).toISOString().slice(0, 10),
          internshipEnd: new Date(t.internshipEnd).toISOString().slice(0, 10),
        })),
        holidays: holidays.map((h) => ({
          id: h.id,
          name: h.name,
          date: new Date(h.holidayDate).toISOString().slice(0, 10),
        })),
        activeWindow: activeWindow
          ? {
              termName: activeWindow.termName,
              applicationStart: new Date(activeWindow.applicationStart)
                .toISOString()
                .slice(0, 10),
              applicationEnd: new Date(activeWindow.applicationEnd)
                .toISOString()
                .slice(0, 10),
            }
          : null,
      },
    };
  }

  // -------------------------------------------------------------
  // 4.1.2 INTERNSHIP LIST + DETAIL
  // -------------------------------------------------------------
  async listInternships(studentId: string, page = 1, limit = 20) {
    const take = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const skip = (Math.max(Number(page) || 1, 1) - 1) * take;

    const [items, total] = await this.internshipRepo.findAndCount({
      where: { studentId },
      relations: { company: true },
      order: { createdAt: 'DESC' },
      skip,
      take,
    });

    return {
      data: items.map((item) => ({
        id: item.id,
        status: item.status,
        companyName: item.company?.name || 'Belirtilmedi',
        companyIsVerified: Boolean(item.company?.isVerified),
        startDate: new Date(item.startDate).toISOString().slice(0, 10),
        endDate: new Date(item.endDate).toISOString().slice(0, 10),
        isRemote: item.isRemote,
        createdAt: item.createdAt,
      })),
      meta: {
        total,
        page: Number(page) || 1,
        limit: take,
        totalPages: Math.ceil(total / take) || 1,
      },
    };
  }

  async getInternshipDetail(internshipId: string, studentId: string) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
      relations: { company: true, student: true, department: true },
    });

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Staj kaydı bulunamadı', 404);
    }
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Bu staj kaydına erişim izniniz yok', 403);
    }

    const holidays = await this.holidayRepo.find({
      where: this.getHolidayWhere(internship.departmentId),
    });
    const holidayDates = holidays.map((h) => h.holidayDate);

    let workingDaysCount = 0;
    let hasInvalidDates = false;
    const start = new Date(internship.startDate);
    const end = new Date(internship.endDate);

    if (start > end) {
      hasInvalidDates = true;
    } else {
      try {
        const workingDays = this.workingDaysCalc.calculate(
          start,
          end,
          holidayDates,
        );
        workingDaysCount = workingDays.workingDaysCount;
      } catch {
        hasInvalidDates = true;
      }
    }

    const documents = await this.appDocRepo.find({
      where: { internshipId },
      relations: { documentType: true },
      order: { uploadedAt: 'DESC' },
    });

    const statusHistory = await this.historyRepo.find({
      where: { internshipId },
      order: { changedAt: 'ASC' },
    });

    const evaluation = await this.evaluationRepo.findOne({
      where: { internshipId },
    });

    const latestToken = await this.tokenRepo.findOne({
      where: { internshipId, tokenType: EmployerTokenType.EVALUATION },
      order: { createdAt: 'DESC' },
    });

    const now = this.dateProvider.now();
    let employerEvaluationStatus: 'PENDING' | 'SUBMITTED' | 'EXPIRED' | null = null;
    if (latestToken) {
      if (latestToken.isUsed || evaluation) {
        employerEvaluationStatus = 'SUBMITTED';
      } else if (new Date(latestToken.expiresAt) < now) {
        employerEvaluationStatus = 'EXPIRED';
      } else {
        employerEvaluationStatus = 'PENDING';
      }
    }

    return {
      id: internship.id,
      status: internship.status,
      startDate: new Date(internship.startDate).toISOString().slice(0, 10),
      endDate: new Date(internship.endDate).toISOString().slice(0, 10),
      totalWorkingDays: workingDaysCount,
      hasInvalidDates,
      isRemote: internship.isRemote,
      isPaidInternship: internship.isPaidInternship !== false,
      scope: internship.scope || [],
      scopeOtherNote: internship.scopeOtherNote,
      academicNote: internship.academicNote,
      company: {
        id: internship.company?.id,
        name: internship.company?.name,
        taxNumber: internship.company?.taxNumber,
        sgkNumber: internship.company?.sgkNumber,
        city: internship.company?.city,
        address: internship.company?.address,
        industry: internship.company?.industry,
        contactEmail: internship.company?.contactEmail,
        contactPhone: internship.company?.contactPhone,
        isVerified: Boolean(internship.company?.isVerified),
      },
      supervisor: internship.supervisor,
      documents: documents.map((doc) => ({
        id: doc.id,
        documentTypeId: doc.documentTypeId,
        documentTypeName: doc.documentType?.name || 'Belge',
        originalFilename: doc.originalFilename,
        filePath: doc.filePath,
        status: doc.status,
        rejectionReason: doc.rejectionReason,
        versionNumber: doc.versionNumber,
        uploadedAt: doc.uploadedAt,
      })),
      statusHistory: statusHistory.map((h) => ({
        id: h.id,
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        reason: h.reason,
        changedAt: h.changedAt,
      })),
      evaluation: evaluation
        ? {
            employerName: evaluation.employerName,
            submittedAt: evaluation.submittedAt,
            grades: evaluation.grades,
            comments: evaluation.comments,
            academicOutcome:
              internship.status === InternshipStatus.COMPLETED
                ? 'PASS'
                : internship.status === InternshipStatus.REJECTED
                  ? 'FAIL'
                  : null,
          }
        : null,
      employerEvaluationStatus,
      employerTokenExpiresAt: latestToken ? latestToken.expiresAt.toISOString() : null,
      availablePdfs: {
        basvuruFormu: internship.status !== InternshipStatus.DRAFT,
        zorunluStajBelgesi: true,
        stajDefteri: [
          InternshipStatus.PENDING_EVALUATION,
          InternshipStatus.EVALUATION,
          InternshipStatus.GRADED,
          InternshipStatus.COMPLETED,
        ].includes(internship.status),
        sicilFisi: Boolean(evaluation),
      },
      createdAt: internship.createdAt,
    };
  }

  // -------------------------------------------------------------
  // 4.1.3 APPLICATION WIZARD
  // -------------------------------------------------------------
  async createDraft(studentId: string, dto: CreateDraftInternshipDto) {
    // 1. Single active internship rule
    const existingActive = await this.internshipRepo.findOne({
      where: { studentId, status: In(ACTIVE_STATUSES) },
    });
    if (existingActive) {
      throw new DomainException(
        'CONFLICT',
        'Zaten aktif bir staj başvurunuz bulunmaktadır. Aynı anda birden fazla aktif başvuru yapılamaz.',
        409,
      );
    }

    const student = await this.userRepo.findOne({
      where: { id: studentId },
    });
    if (!student || !student.departmentId) {
      throw new DomainException('VALIDATION_ERROR', 'Öğrencinin bölüm kaydı bulunamadı', 400);
    }

    // 2. Resolve company
    let companyId = dto.companyId;
    if (!companyId && dto.newCompany) {
      let company = await this.companyRepo.findOne({
        where: { taxNumber: dto.newCompany.taxNumber },
      });
      if (!company) {
        company = this.companyRepo.create({
          name: dto.newCompany.name,
          taxNumber: dto.newCompany.taxNumber,
          sgkNumber: dto.newCompany.sgkNumber || null,
          city: dto.newCompany.city,
          address: dto.newCompany.address,
          industry: dto.newCompany.industry,
          contactPhone: dto.newCompany.phone || null,
          contactEmail: dto.newCompany.contactEmail,
          website: dto.newCompany.website || null,
          isVerified: false,
          createdByStudentId: studentId,
        });
        await this.companyRepo.save(company);
      }
      companyId = company.id;
    }

    if (!companyId) {
      throw new DomainException('VALIDATION_ERROR', 'Kurum bilgisi gereklidir', 400);
    }

    // 3. Working days validation (if both dates provided)
    let start: Date;
    let end: Date;
    if (dto.startDate && dto.endDate) {
      start = new Date(dto.startDate);
      end = new Date(dto.endDate);
      if (start >= end) {
        throw new DomainException(
          'VALIDATION_ERROR',
          'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
          400,
        );
      }
      const holidays = await this.holidayRepo.find({
        where: this.getHolidayWhere(student.departmentId),
      });
      const holidayDates = holidays.map((h) => h.holidayDate);
      const daysResult = this.workingDaysCalc.calculate(start, end, holidayDates);
      const dept = await this.dataSource.getRepository(DepartmentEntity).findOne({
        where: { id: student.departmentId },
      });
      const minDays = dept?.minInternshipDays ?? 20;
      const maxDays = dept?.maxInternshipDays ?? 60;
      this.workingDaysCalc.validateWorkingDays(daysResult.workingDaysCount, minDays, maxDays);
    } else {
      start = dto.startDate ? new Date(dto.startDate) : new Date();
      end = dto.endDate ? new Date(dto.endDate) : new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
      if (start >= end) {
        throw new DomainException(
          'VALIDATION_ERROR',
          'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
          400,
        );
      }
    }

    // 4. Create Draft Internship
    const internship = this.internshipRepo.create({
      departmentId: student.departmentId,
      studentId,
      companyId,
      status: InternshipStatus.DRAFT,
      startDate: start,
      endDate: end,
      isRemote: dto.isRemote || false,
      isPaidInternship: dto.isPaidInternship !== undefined ? dto.isPaidInternship : true,
      scope: dto.scope || [],
      scopeOtherNote: dto.scopeOtherNote || null,
      supervisor: dto.supervisor ? {
        fullName: dto.supervisor.fullName || '',
        branch: dto.supervisor.branch || 'Yazılım',
        title: dto.supervisor.title || '',
        email: dto.supervisor.email || '',
      } : null,
      locked: false,
    });

    const saved = await this.internshipRepo.save(internship);
    return this.getInternshipDetail(saved.id, studentId);
  }

  async updateDraft(internshipId: string, studentId: string, dto: UpdateDraftInternshipDto) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
    });
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Staj kaydı bulunamadı', 404);
    }
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      internship.status !== InternshipStatus.DRAFT &&
      internship.status !== InternshipStatus.REVISION_REQUESTED
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca taslak veya revizyon istenen başvurular düzenlenebilir',
        409,
      );
    }

    // Resolve company if newCompany provided
    if (dto.newCompany) {
      let company = await this.companyRepo.findOne({
        where: { taxNumber: dto.newCompany.taxNumber },
      });
      if (!company) {
        company = this.companyRepo.create({
          name: dto.newCompany.name,
          taxNumber: dto.newCompany.taxNumber,
          sgkNumber: dto.newCompany.sgkNumber || null,
          city: dto.newCompany.city,
          address: dto.newCompany.address,
          industry: dto.newCompany.industry,
          contactPhone: dto.newCompany.phone || null,
          contactEmail: dto.newCompany.contactEmail,
          website: dto.newCompany.website || null,
          isVerified: false,
          createdByStudentId: studentId,
        });
        await this.companyRepo.save(company);
      }
      internship.companyId = company.id;
    } else if (dto.companyId) {
      internship.companyId = dto.companyId;
    }

    if (dto.startDate || dto.endDate) {
      const start = new Date(dto.startDate || internship.startDate);
      const end = new Date(dto.endDate || internship.endDate);
      if (start >= end) {
        throw new DomainException(
          'VALIDATION_ERROR',
          'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
          400,
        );
      }

      const holidays = await this.holidayRepo.find({
        where: this.getHolidayWhere(internship.departmentId),
      });
      const holidayDates = holidays.map((h) => h.holidayDate);
      const daysResult = this.workingDaysCalc.calculate(start, end, holidayDates);
      const dept = await this.dataSource.getRepository(DepartmentEntity).findOne({
        where: { id: internship.departmentId },
      });
      const minDays = dept?.minInternshipDays ?? 20;
      const maxDays = dept?.maxInternshipDays ?? 60;
      this.workingDaysCalc.validateWorkingDays(daysResult.workingDaysCount, minDays, maxDays);

      // Check if any existing daily logs would fall outside the new window (FIX M-002)
      const outsideLogs = await this.dailyLogRepo
        .createQueryBuilder('log')
        .where('log.internshipId = :internshipId', { internshipId })
        .andWhere('(log.logDate < :start OR log.logDate > :end)', { start, end })
        .getCount();

      if (outsideLogs > 0) {
        throw new DomainException(
          'VALIDATION_ERROR',
          `${outsideLogs} adet günlük kayıt yeni tarih aralığının dışında kalmaktadır. Tarihleri değiştirmeden önce bu kayıtları düzenleyiniz veya komisyonla iletişime geçiniz.`,
          400,
        );
      }

      internship.startDate = start;
      internship.endDate = end;
    }

    if (dto.supervisor) {
      internship.supervisor = {
        fullName: dto.supervisor.fullName,
        branch: dto.supervisor.branch,
        title: dto.supervisor.title,
        email: dto.supervisor.email,
      };
    }

    if (dto.scope) {
      internship.scope = dto.scope;
    }
    if (dto.scopeOtherNote !== undefined) {
      internship.scopeOtherNote = dto.scopeOtherNote;
    }
    if (dto.isRemote !== undefined) {
      internship.isRemote = dto.isRemote;
    }
    if (dto.isPaidInternship !== undefined) {
      internship.isPaidInternship = dto.isPaidInternship;
    }

    // If application was in REVISION_REQUESTED, editing returns it to DRAFT
    if (internship.status === InternshipStatus.REVISION_REQUESTED) {
      internship.status = InternshipStatus.DRAFT;
    }

    await this.internshipRepo.save(internship);
    return this.getInternshipDetail(internship.id, studentId);
  }

  async uploadDocument(
    internshipId: string,
    studentId: string,
    documentTypeId: string,
    file: Express.Multer.File,
  ) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
    });
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Staj kaydı bulunamadı', 404);
    }
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      ![
        InternshipStatus.DRAFT,
        InternshipStatus.REVISION_REQUESTED,
        InternshipStatus.PENDING_COMMISSION,
      ].includes(internship.status)
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Bu aşamada evrak yüklenemez',
        409,
      );
    }

    const documentType = await this.docTypeRepo.findOne({
      where: { id: documentTypeId },
    });
    if (!documentType) {
      throw new DomainException('NOT_FOUND', 'Belge türü bulunamadı', 404);
    }

    assertMimeType(file, ['application/pdf', 'image/jpeg', 'image/png']);
    const ext = path.extname(file.originalname).slice(1).toLowerCase();
    const filename = `${randomUUID()}.${ext}`;

    const savedPath = await this.fileStorage.save(
      file.buffer,
      'application-documents',
      filename,
    );

    const existing = await this.appDocRepo.findOne({
      where: { internshipId, documentTypeId },
      order: { versionNumber: 'DESC' },
    });

    const now = this.dateProvider.now();
    let docEntity: ApplicationDocumentEntity;

    if (existing) {
      docEntity = this.appDocRepo.create({
        internshipId,
        documentTypeId,
        filePath: savedPath,
        originalFilename: file.originalname,
        status: ApplicationDocumentStatus.PENDING,
        rejectionReason: null,
        versionNumber: existing.versionNumber + 1,
        uploadedAt: now,
      });
    } else {
      docEntity = this.appDocRepo.create({
        internshipId,
        documentTypeId,
        filePath: savedPath,
        originalFilename: file.originalname,
        status: ApplicationDocumentStatus.PENDING,
        rejectionReason: null,
        versionNumber: 1,
        uploadedAt: now,
      });
    }

    await this.appDocRepo.save(docEntity);
    return {
      id: docEntity.id,
      filePath: docEntity.filePath,
      originalFilename: docEntity.originalFilename,
      versionNumber: docEntity.versionNumber,
      status: docEntity.status,
    };
  }

  async deleteDocument(internshipId: string, studentId: string, documentId: string) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
    });
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      internship.status !== InternshipStatus.DRAFT &&
      internship.status !== InternshipStatus.REVISION_REQUESTED
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca taslak veya revizyon aşamasında evrak silinebilir',
        409,
      );
    }

    const doc = await this.appDocRepo.findOne({
      where: { id: documentId, internshipId },
    });
    if (!doc) throw new DomainException('NOT_FOUND', 'Belge bulunamadı', 404);

    try {
      await this.fileStorage.delete(doc.filePath);
    } catch {
      // ignore storage delete errors
    }

    await this.appDocRepo.delete({ id: doc.id });
    return { success: true };
  }

  async submitInternship(internshipId: string, studentId: string) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
    });
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      internship.status !== InternshipStatus.DRAFT &&
      internship.status !== InternshipStatus.REVISION_REQUESTED
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca taslak veya revizyon aşamasındaki stajlar teslim edilebilir',
        409,
      );
    }

    // Validate required documents
    const requiredTypes = await this.docTypeRepo.find({
      where: {
        departmentId: internship.departmentId,
        source: DocumentSource.EXTERNAL_UPLOAD,
        isRequired: true,
      },
    });

    if (requiredTypes.length > 0) {
      const uploadedDocs = await this.appDocRepo.find({
        where: { internshipId: internship.id },
      });
      const uploadedTypeIds = new Set(uploadedDocs.map((d) => d.documentTypeId));
      for (const reqType of requiredTypes) {
        const isIssizlik =
          reqType.name.toLowerCase().includes('işsizlik') ||
          reqType.name.toLowerCase().includes('issizlik');
        if (isIssizlik && internship.isPaidInternship === false) {
          continue;
        }
        if (!uploadedTypeIds.has(reqType.id)) {
          throw new DomainException(
            'VALIDATION_ERROR',
            `Zorunlu belge eksik: ${reqType.name}`,
            400,
          );
        }
      }
    }

    // Validate working days
    const holidays = await this.holidayRepo.find({
      where: this.getHolidayWhere(internship.departmentId),
    });
    const holidayDates = holidays.map((h) => h.holidayDate);
    const daysResult = this.workingDaysCalc.calculate(
      new Date(internship.startDate),
      new Date(internship.endDate),
      holidayDates,
    );
    const dept = await this.dataSource.getRepository(DepartmentEntity).findOne({
      where: { id: internship.departmentId },
    });
    const minDays = dept?.minInternshipDays ?? 20;
    const maxDays = dept?.maxInternshipDays ?? 60;
    this.workingDaysCalc.validateWorkingDays(daysResult.workingDaysCount, minDays, maxDays);

    const oldStatus = internship.status;
    const now = this.dateProvider.now();

    await this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.PENDING_COMMISSION;
      await manager.save(InternshipEntity, internship);

      const history = manager.create(InternshipStatusHistoryEntity, {
        id: randomUUID(),
        internshipId: internship.id,
        fromStatus: oldStatus,
        toStatus: InternshipStatus.PENDING_COMMISSION,
        reason: 'Öğrenci başvuruyu komisyon incelemesine sundu.',
        changedBy: studentId,
        changedAt: now,
      });
      await manager.save(InternshipStatusHistoryEntity, history);

      // Notification to Academic
      const academics = await manager.find(UserEntity, {
        where: {
          role: UserRole.ACADEMIC,
          departmentId: internship.departmentId,
          isActive: true,
        },
      });

      if (academics.length === 0) {
        this.logger.warn(
          `No academic found for department ${internship.departmentId}. Skipping notification.`,
        );
      } else {
        for (const academic of academics) {
          const outbox = manager.create(NotificationOutboxEntity, {
            recipientEmail: academic.email,
            subject: 'Yeni Staj Başvurusu İnceleme Bekliyor',
            body: `Öğrencinin staj başvurusu (${internship.id}) komisyon onayına sunuldu.`,
            status: OutboxStatus.PENDING,
            retryCount: 0,
            lastError: null,
          });
          await manager.save(NotificationOutboxEntity, outbox);
        }
      }
    });

    return this.getInternshipDetail(internshipId, studentId);
  }

  async withdrawInternship(internshipId: string, studentId: string) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
    });
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      internship.status !== InternshipStatus.DRAFT &&
      internship.status !== InternshipStatus.PENDING_COMMISSION
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca taslak veya komisyon onayındaki başvurular geri çekilebilir',
        409,
      );
    }

    const oldStatus = internship.status;
    const now = this.dateProvider.now();

    await this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.CANCELLED;
      internship.locked = true;
      await manager.save(InternshipEntity, internship);

      const history = manager.create(InternshipStatusHistoryEntity, {
        id: randomUUID(),
        internshipId: internship.id,
        fromStatus: oldStatus,
        toStatus: InternshipStatus.CANCELLED,
        reason: 'Başvuru öğrenci tarafından geri çekildi.',
        changedBy: studentId,
        changedAt: now,
      });
      await manager.save(InternshipStatusHistoryEntity, history);
    });

    return { success: true, status: InternshipStatus.CANCELLED };
  }

  // -------------------------------------------------------------
  // 4.1.4 DAILY LOGS
  // -------------------------------------------------------------
  async getDailyLogs(internshipId: string, studentId: string) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
    });
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    const holidays = await this.holidayRepo.find({
      where: this.getHolidayWhere(internship.departmentId),
    });
    const holidayDates = holidays.map((h) => h.holidayDate);

    let daysResult = { workingDays: [] as Date[], workingDaysCount: 0 };
    const start = new Date(internship.startDate);
    const end = new Date(internship.endDate);
    if (start <= end) {
      try {
        daysResult = this.workingDaysCalc.calculate(
          start,
          end,
          holidayDates,
        );
      } catch {
        daysResult = { workingDays: [], workingDaysCount: 0 };
      }
    }

    const filledLogs = await this.dailyLogRepo.find({
      where: { internshipId },
      order: { logDate: 'ASC' },
    });

    const logsByDate = new Map<string, DailyLogEntity>();
    for (const log of filledLogs) {
      const d = new Date(log.logDate).toISOString().slice(0, 10);
      logsByDate.set(d, log);
    }

    return daysResult.workingDays.map((dayDate, index) => {
      const dateStr = dayDate.toISOString().slice(0, 10);
      const existing = logsByDate.get(dateStr);

      return {
        dayNumber: index + 1,
        date: dateStr,
        id: existing ? existing.id : null,
        isFilled: Boolean(existing),
        isRevisionFlagged: Boolean(existing?.revisionFlagged || existing?.revisionRequested),
        revisionNote: existing?.revisionNote ?? null,
        department: existing?.department ?? null,
        content: existing?.content ?? '',
        attachmentStorageKey: existing?.attachmentStorageKey ?? null,
        attachmentUrl: existing?.attachmentStorageKey
          ? `/api/v1/daily-logs/${existing.id}/attachment`
          : null,
      };
    });
  }

  async createDailyLog(
    internshipId: string,
    studentId: string,
    dto: CreateDailyLogDto,
    file?: Express.Multer.File,
  ) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
    });
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      internship.status !== InternshipStatus.ONGOING &&
      internship.status !== InternshipStatus.REVISION_REQUESTED
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Günlük kayıtlar yalnızca staj devam ederken veya revizyonda girilebilir',
        409,
      );
    }

    const logDate = new Date(dto.date);
    logDate.setUTCHours(0, 0, 0, 0);

    const s = new Date(internship.startDate);
    s.setUTCHours(0, 0, 0, 0);
    const e = new Date(internship.endDate);
    e.setUTCHours(0, 0, 0, 0);

    if (logDate < s || logDate > e) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Kayıt tarihi staj tarih aralığında olmalıdır',
        400,
      );
    }

    // Reject weekend dates
    const dayOfWeek = logDate.getUTCDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Hafta sonu günlerine staj günlüğü girilemez',
        400,
      );
    }

    const existing = await this.dailyLogRepo.findOne({
      where: { internshipId, logDate },
    });
    if (existing) {
      throw new DomainException('CONFLICT', 'Bu tarih için zaten kayıt girilmiş', 409);
    }

    let attachmentStorageKey: string | null = null;
    if (file) {
      assertMimeType(file, ['application/pdf', 'image/jpeg', 'image/png']);
      const ext = path.extname(file.originalname).slice(1).toLowerCase();
      const filename = `${randomUUID()}.${ext}`;
      attachmentStorageKey = await this.fileStorage.save(
        file.buffer,
        'daily-logs',
        filename,
      );
    }

    const log = this.dailyLogRepo.create({
      internshipId,
      logDate,
      department: dto.department || null,
      content: dto.content,
      attachmentStorageKey,
      revisionFlagged: false,
      revisionRequested: false,
    });

    const saved = await this.dailyLogRepo.save(log);
    return {
      id: saved.id,
      internshipId: saved.internshipId,
      date: new Date(saved.logDate).toISOString().slice(0, 10),
      department: saved.department,
      content: saved.content,
      attachmentStorageKey: saved.attachmentStorageKey,
    };
  }

  async updateDailyLog(
    logId: string,
    studentId: string,
    dto: UpdateDailyLogDto,
    file?: Express.Multer.File,
  ) {
    const log = await this.dailyLogRepo.findOne({
      where: { id: logId },
      relations: { internship: true },
    });
    if (!log) throw new DomainException('NOT_FOUND', 'Kayıt bulunamadı', 404);
    if (log.internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      log.internship.status !== InternshipStatus.ONGOING &&
      !log.revisionFlagged &&
      !log.revisionRequested
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Bu kayıt şu anki aşamada düzenlenemez',
        409,
      );
    }

    if (dto.content) log.content = dto.content;
    if (dto.department !== undefined) log.department = dto.department;

    if (file) {
      assertMimeType(file, ['application/pdf', 'image/jpeg', 'image/png']);
      const ext = path.extname(file.originalname).slice(1).toLowerCase();
      const filename = `${randomUUID()}.${ext}`;
      log.attachmentStorageKey = await this.fileStorage.save(
        file.buffer,
        'daily-logs',
        filename,
      );
    }

    // If it was revision flagged, editing un-flags it
    if (log.revisionFlagged || log.revisionRequested) {
      log.revisionFlagged = false;
      log.revisionRequested = false;
    }

    const saved = await this.dailyLogRepo.save(log);
    return {
      id: saved.id,
      date: new Date(saved.logDate).toISOString().slice(0, 10),
      department: saved.department,
      content: saved.content,
      attachmentStorageKey: saved.attachmentStorageKey,
    };
  }

  async deleteDailyLog(logId: string, studentId: string) {
    const log = await this.dailyLogRepo.findOne({
      where: { id: logId },
      relations: { internship: true },
    });
    if (!log) throw new DomainException('NOT_FOUND', 'Kayıt bulunamadı', 404);
    if (log.internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (log.internship.status !== InternshipStatus.ONGOING) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca aktif staj esnasında kayıt silinebilir',
        409,
      );
    }

    if (log.attachmentStorageKey) {
      try {
        await this.fileStorage.delete(log.attachmentStorageKey);
      } catch {
        // ignore storage deletion failure
      }
    }

    await this.dailyLogRepo.delete({ id: log.id });
    return { success: true };
  }

  async submitLogbook(internshipId: string, studentId: string) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
    });
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      internship.status !== InternshipStatus.ONGOING &&
      internship.status !== InternshipStatus.REVISION_REQUESTED
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca devam eden veya defter revizyonundaki staj teslim edilebilir',
        409,
      );
    }

    // Check every required working day has a log
    const holidays = await this.holidayRepo.find({
      where: this.getHolidayWhere(internship.departmentId),
    });
    const holidayDates = holidays.map((h) => h.holidayDate);
    const daysResult = this.workingDaysCalc.calculate(
      new Date(internship.startDate),
      new Date(internship.endDate),
      holidayDates,
    );

    const filledLogs = await this.dailyLogRepo.find({
      where: { internshipId },
    });
    const filledDates = new Set(
      filledLogs.map((l) => new Date(l.logDate).toISOString().slice(0, 10)),
    );

    const missingDays: string[] = [];
    for (const expectedDay of daysResult.workingDays) {
      const dStr = expectedDay.toISOString().slice(0, 10);
      if (!filledDates.has(dStr)) {
        missingDays.push(dStr);
      }
    }

    if (missingDays.length > 0) {
      throw new DomainException(
        'VALIDATION_ERROR',
        `Defter teslim edilemedi. Eksik günler var: ${missingDays.slice(0, 5).join(', ')}${missingDays.length > 5 ? '...' : ''}`,
        400,
      );
    }

    // Delegate to CompleteInternshipUseCase (generates employer token, status history, outbox email)
    await this.completeInternshipUseCase.execute(internshipId, studentId);

    // Compile Staj Defteri PDF
    let stajDefteriBuffer: Buffer | null = null;
    try {
      stajDefteriBuffer = await this.generateStajDefteriUseCase.execute(
        internshipId,
        studentId,
        'STUDENT',
      );
    } catch (error) {
      this.logger.warn(`Staj defteri compilation warning: ${error}`);
    }

    return {
      success: true,
      status: InternshipStatus.PENDING_EVALUATION,
      stajDefteriGenerated: Boolean(stajDefteriBuffer),
    };
  }

  async resendEmployerLink(internshipId: string, studentId: string) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
      relations: { company: true },
    });
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      internship.status !== InternshipStatus.PENDING_EVALUATION &&
      internship.status !== InternshipStatus.EVALUATION
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca işveren değerlendirmesi bekleyen stajlarda link yenilenebilir',
        409,
      );
    }

    // Rate-limit: max 3 per hour per internship
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const tokensInLastHour = await this.tokenRepo.count({
      where: {
        internshipId,
        createdAt: MoreThan(oneHourAgo),
      },
    });

    if (tokensInLastHour >= 3) {
      throw new DomainException(
        'TOO_MANY_REQUESTS',
        'İşveren değerlendirme linki saatte en fazla 3 kez yenilenebilir',
        429,
      );
    }

    const now = this.dateProvider.now();
    const plainToken = this.tokenGenerator.generateRandomToken(32);
    const tokenHash = createHash('sha256').update(plainToken).digest('hex');
    const expiresAt = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);

    const frontendUrls = await this.configProvider.get<string>(
      'FRONTEND_URLS',
      'http://localhost:5173',
    );
    const evaluationLink = `${frontendUrls.split(',')[0].trim()}/employer/evaluate/${plainToken}`;

    await this.dataSource.transaction(async (manager) => {
      // Invalidate prior unused tokens
      await manager.update(
        EmployerTokenEntity,
        { internshipId, isUsed: false },
        { isUsed: true, usedAt: now, consumedAt: now },
      );

      // Create new token
      const newToken = manager.create(EmployerTokenEntity, {
        tokenHash,
        internshipId,
        tokenType: EmployerTokenType.EVALUATION,
        expiresAt,
        isUsed: false,
        usedAt: null,
        consumedAt: null,
        createdAt: now,
      });
      await manager.save(EmployerTokenEntity, newToken);

      // Outbox notification
      const supervisorEmail =
        internship.supervisorEmail?.trim() ||
        internship.supervisor?.email?.trim() ||
        null;
      if (!supervisorEmail && internship.company?.contactEmail) {
        this.logger.warn(
          `Supervisor email missing for internship ${internship.id}. Falling back to company.contactEmail: ${internship.company.contactEmail}`,
        );
      }
      const targetEmail = supervisorEmail || internship.company?.contactEmail;

      if (targetEmail) {
        const outbox = manager.create(NotificationOutboxEntity, {
          recipientEmail: targetEmail,
          subject: 'Öğrenci Staj Değerlendirme Anketi (Yenilenen Bağlantı)',
          body: `<p>Öğrencinin staj değerlendirme bağlantısı yenilendi. Anketi doldurmak için tıklayın: <a href="${evaluationLink}">${evaluationLink}</a></p>`,
          status: OutboxStatus.PENDING,
          retryCount: 0,
          lastError: null,
        });
        await manager.save(NotificationOutboxEntity, outbox);
      }
    });

    return { success: true, expiresAt: expiresAt.toISOString() };
  }

  // -------------------------------------------------------------
  // 4.1.5 STUDENT-VISIBLE PDFS
  // -------------------------------------------------------------
  async getBasvuruFormuPdf(internshipId: string, studentId: string) {
    return this.generateApplicationFormUseCase.execute(
      internshipId,
      studentId,
      'STUDENT',
    );
  }

  async getStajDefteriPdf(internshipId: string, studentId: string) {
    return this.generateStajDefteriUseCase.execute(
      internshipId,
      studentId,
      'STUDENT',
    );
  }

  async getSicilFisiPdf(internshipId: string, studentId: string) {
    return this.generateSicilFisiUseCase.execute(
      internshipId,
      studentId,
      'STUDENT',
    );
  }

  async getZorunluStajBelgesiPdf(internshipId: string, studentId: string) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
      relations: { company: true },
    });
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }
    return this.generateZorunluStajBelgesiUseCase.execute(
      studentId,
      { role: 'STUDENT' },
      internship.company?.name,
    );
  }

  async getPreApplicationZorunluStajBelgesiPdf(studentId: string) {
    return this.generateZorunluStajBelgesiUseCase.execute(
      studentId,
      { role: 'STUDENT' },
      '...........................................',
    );
  }

  // -------------------------------------------------------------
  // 4.1.6 ANNOUNCEMENTS, CALENDAR, RESOURCES, COMPANIES
  // -------------------------------------------------------------
  async getAnnouncements(studentId: string) {
    const student = await this.userRepo.findOne({ where: { id: studentId } });
    return this.announcementRepo.find({
      where: student?.departmentId
        ? [
            { isActive: true, departmentId: student.departmentId },
            { isActive: true, departmentId: IsNull() },
          ]
        : [{ isActive: true, departmentId: IsNull() }],
      order: { createdAt: 'DESC' },
    });
  }

  async getCalendar(studentId: string) {
    const student = await this.userRepo.findOne({ where: { id: studentId } });
    const terms = await this.calendarRepo.find({
      order: { applicationStart: 'ASC' },
    });
    const holidays = await this.holidayRepo.find({
      where: student?.departmentId
        ? [
            { departmentId: student.departmentId },
            { departmentId: IsNull() },
          ]
        : [{ departmentId: IsNull() }],
      order: { holidayDate: 'ASC' },
    });

    const now = this.dateProvider.now();
    const activeWindow = terms.find((t) => {
      const s = new Date(t.applicationStart);
      const e = new Date(t.applicationEnd);
      return now >= s && now <= e;
    });

    return {
      terms: terms.map((t) => ({
        id: t.id,
        termName: t.termName,
        applicationStart: new Date(t.applicationStart).toISOString().slice(0, 10),
        applicationEnd: new Date(t.applicationEnd).toISOString().slice(0, 10),
        internshipStart: new Date(t.internshipStart).toISOString().slice(0, 10),
        internshipEnd: new Date(t.internshipEnd).toISOString().slice(0, 10),
      })),
      holidays: holidays.map((h) => ({
        id: h.id,
        name: h.name,
        date: new Date(h.holidayDate).toISOString().slice(0, 10),
      })),
      activeWindow: activeWindow
        ? {
            id: activeWindow.id,
            termName: activeWindow.termName,
            applicationStart: new Date(activeWindow.applicationStart)
              .toISOString()
              .slice(0, 10),
            applicationEnd: new Date(activeWindow.applicationEnd)
              .toISOString()
              .slice(0, 10),
            internshipStart: new Date(activeWindow.internshipStart)
              .toISOString()
              .slice(0, 10),
            internshipEnd: new Date(activeWindow.internshipEnd)
              .toISOString()
              .slice(0, 10),
          }
        : null,
    };
  }

  async getResources(studentId: string) {
    const student = await this.userRepo.findOne({ where: { id: studentId } });
    if (!student?.departmentId) return [];
    const resources = await this.resourceRepo.find({
      where: { departmentId: student.departmentId },
      order: { createdAt: 'DESC' },
    });
    return resources.map((r) => {
      const byteCount = r.sizeBytes != null ? Number(r.sizeBytes) : 0;
      return {
        ...r,
        sizeBytes: byteCount,
        fileSize: byteCount,
        size: byteCount,
      };
    });
  }

  async downloadResource(
    id: string,
    studentId: string,
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    const student = await this.userRepo.findOne({ where: { id: studentId } });
    if (!student?.departmentId) {
      throw new DomainException('FORBIDDEN', 'Öğrencinin bölüm kaydı bulunamadı', 403);
    }
    const resource = await this.resourceRepo.findOne({
      where: { id, departmentId: student.departmentId },
    });
    if (!resource) {
      throw new DomainException('NOT_FOUND', 'Kaynak dosya bulunamadı', 404);
    }
    const buffer = await this.fileStorage.get(resource.filePath);
    return {
      buffer,
      mimeType: resource.mimeType,
      filename: resource.title,
    };
  }

  async getCompanies(query: PaginationQueryDto) {
    const page = Math.max(Number(query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100);
    const skip = (page - 1) * limit;

    const qb = this.companyRepo.createQueryBuilder('c');
    qb.where('c.isActive = :isActive', { isActive: true });

    if (query.search) {
      qb.andWhere('(c.name ILIKE :search OR c.industry ILIKE :search OR c.city ILIKE :search)', {
        search: `%${query.search}%`,
      });
    }
    if (query.city) {
      qb.andWhere('c.city ILIKE :city', { city: `%${query.city}%` });
    }
    if (query.industry) {
      qb.andWhere('c.industry ILIKE :industry', { industry: `%${query.industry}%` });
    }
    if (query.isVerified !== undefined) {
      qb.andWhere('c.isVerified = :verified', { verified: query.isVerified === 'true' });
    }

    qb.orderBy('c.isVerified', 'DESC').addOrderBy('c.name', 'ASC');
    qb.skip(skip).take(limit);

    const [items, total] = await qb.getManyAndCount();

    return {
      data: items.map((c) => ({
        id: c.id,
        name: c.name,
        city: c.city,
        industry: c.industry,
        isVerified: c.isVerified,
        address: c.address,
        website: c.website,
        contactEmail: c.contactEmail,
        contactPhone: c.contactPhone,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async getCompanyDetail(companyId: string) {
    const company = await this.companyRepo.findOne({ where: { id: companyId } });
    if (!company) throw new DomainException('NOT_FOUND', 'Firma bulunamadı', 404);
    return {
      id: company.id,
      name: company.name,
      taxNumber: company.taxNumber,
      sgkNumber: company.sgkNumber,
      city: company.city,
      industry: company.industry,
      address: company.address,
      website: company.website,
      contactPerson: company.contactPerson,
      contactEmail: company.contactEmail,
      contactPhone: company.contactPhone,
      isVerified: company.isVerified,
    };
  }

  // -------------------------------------------------------------
  // 4.1.7 PROFILE
  // -------------------------------------------------------------
  async getProfile(studentId: string) {
    const user = await this.userRepo.findOne({
      where: { id: studentId },
      relations: { department: true },
    });
    if (!user) throw new DomainException('NOT_FOUND', 'Kullanıcı bulunamadı', 404);

    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: `${user.firstName} ${user.lastName}`,
      studentNumber: user.studentNumber || 'N/A',
      department: user.department?.name || 'Belirtilmedi',
      faculty: user.department?.facultyName || 'Mühendislik ve Doğa Bilimleri Fakültesi',
      minInternshipDays: user.department?.minInternshipDays ?? 20,
      maxInternshipDays: user.department?.maxInternshipDays ?? 60,
      email: user.email,
      phone: user.phone,
      address: user.address,
      tcKimlik: user.tcKimlik || 'Belirtilmedi',
      profilePhotoPath: user.profilePhotoPath || null,
    };
  }

  async updateProfile(studentId: string, dto: UpdateStudentProfileDto) {
    const user = await this.userRepo.findOne({ where: { id: studentId } });
    if (!user) throw new DomainException('NOT_FOUND', 'Kullanıcı bulunamadı', 404);

    if (dto.phone !== undefined) user.phone = dto.phone;
    if (dto.address !== undefined) user.address = dto.address;

    await this.userRepo.save(user);
    return this.getProfile(studentId);
  }

  // -------------------------------------------------------------
  // NOTIFICATIONS (IN-APP)
  // -------------------------------------------------------------
  async getNotifications(studentId: string) {
    const student = await this.userRepo.findOne({ where: { id: studentId } });
    if (!student) return { notifications: [], unreadCount: 0 };

    const notifications = await this.outboxRepo.find({
      where: { recipientEmail: student.email },
      order: { createdAt: 'DESC' },
      take: 20,
    });

    const unreadCount = notifications.filter((n) => !n.readAt).length;

    return {
      notifications: notifications.map((n) => ({
        id: n.id,
        subject: n.subject,
        body: n.body,
        readAt: n.readAt,
        createdAt: n.createdAt,
      })),
      unreadCount,
    };
  }

  async markNotificationRead(notificationId: string, studentId: string) {
    const student = await this.userRepo.findOne({ where: { id: studentId } });
    if (!student) return { success: false };

    const notification = await this.outboxRepo.findOne({
      where: { id: notificationId, recipientEmail: student.email },
    });
    if (notification && !notification.readAt) {
      notification.readAt = this.dateProvider.now();
      await this.outboxRepo.save(notification);
    }

    return { success: true };
  }
}
