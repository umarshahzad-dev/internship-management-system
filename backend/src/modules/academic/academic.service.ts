import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, In, MoreThanOrEqual } from 'typeorm';
import { createHash, randomUUID } from 'crypto';
import {
  IAcademicRepository,
  AcademicDashboardStats,
  PaginatedResult,
  AcademicApplicationListItem,
  AcademicEvaluationListItem,
  AcademicStudentListItem,
  AcademicCompanyListItem,
  AcademicArchiveListItem,
} from '../../application/ports/academic.repository.port';
import ExcelJS from 'exceljs';
import archiver from 'archiver';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity';
import { DocumentTypeEntity } from '../../infrastructure/database/entities/document-type.entity';
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity';
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../../infrastructure/database/entities/employer-token.entity';
import { AcademicResourceEntity } from '../../infrastructure/database/entities/academic-resource.entity';
import { AuditLogEntity } from '../../infrastructure/database/entities/audit-log.entity';
import { NotificationOutboxEntity, OutboxStatus } from '../../infrastructure/database/entities/notification-outbox.entity';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';
import { CompanyEntity } from '../../infrastructure/database/entities/company.entity';
import { SgkTrackingEntity } from '../../infrastructure/database/entities/sgk-tracking.entity';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EvaluationMethod } from '../../domain/enums/evaluation-method.enum';
import { ApplicationDocumentStatus } from '../../domain/enums/application-document-status.enum';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { DocumentSource } from '../../domain/enums/document-source.enum';
import { SgkStatus } from '../../domain/enums/sgk-status.enum';
import { UserRole } from '../../domain/value-objects/role.vo';
import { CreateAcademicDocumentTypeDto } from './dto/create-document-type.dto';
import { UpdateAcademicDocumentTypeDto } from './dto/update-document-type.dto';
import { ManualEvaluationDto } from './dto/manual-evaluation.dto';

function safeDate(val: Date | string | null | undefined): string {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

@Injectable()
export class AcademicService {
  private readonly logger = new Logger(AcademicService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly academicRepository: IAcademicRepository,
    private readonly fileStorage: IFileStorage,
    private readonly config: IConfigProvider,
    private readonly dateProvider: IDateProvider,
    @InjectRepository(InternshipEntity)
    private readonly internshipRepository: Repository<InternshipEntity>,
    @InjectRepository(InternshipStatusHistoryEntity)
    private readonly historyRepository: Repository<InternshipStatusHistoryEntity>,
    @InjectRepository(ApplicationDocumentEntity)
    private readonly documentRepository: Repository<ApplicationDocumentEntity>,
    @InjectRepository(DocumentTypeEntity)
    private readonly documentTypeRepository: Repository<DocumentTypeEntity>,
    @InjectRepository(DailyLogEntity)
    private readonly dailyLogRepository: Repository<DailyLogEntity>,
    @InjectRepository(EmployerEvaluationEntity)
    private readonly evaluationRepository: Repository<EmployerEvaluationEntity>,
    @InjectRepository(EmployerTokenEntity)
    private readonly tokenRepository: Repository<EmployerTokenEntity>,
    @InjectRepository(AcademicResourceEntity)
    private readonly resourceRepository: Repository<AcademicResourceEntity>,
    @InjectRepository(AuditLogEntity)
    private readonly auditLogRepository: Repository<AuditLogEntity>,
    @InjectRepository(NotificationOutboxEntity)
    private readonly outboxRepository: Repository<NotificationOutboxEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(CompanyEntity)
    private readonly companyRepository: Repository<CompanyEntity>,
  ) {}

  // ==========================================
  // 1. DASHBOARD
  // ==========================================
  async getDashboard(departmentId: string): Promise<AcademicDashboardStats> {
    return this.academicRepository.getDashboardStats(departmentId);
  }

  // ==========================================
  // 2. APPLICATIONS QUEUE & ACTIONS
  // ==========================================
  async listApplications(
    departmentId: string,
    params: { status?: string; search?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicApplicationListItem>> {
    return this.academicRepository.findApplications(departmentId, params);
  }

  async getApplicationDetail(id: string, departmentId: string) {
    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { student: true, company: true, department: true },
    });

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const [documents, statusHistory] = await Promise.all([
      this.documentRepository.find({
        where: { internshipId: id },
        relations: { documentType: true },
        order: { uploadedAt: 'DESC' },
      }),
      this.historyRepository.find({
        where: { internshipId: id },
        order: { changedAt: 'ASC' },
      }),
    ]);

    return {
      id: internship.id,
      status: internship.status,
      startDate: safeDate(internship.startDate),
      endDate: safeDate(internship.endDate),
      createdAt: internship.createdAt,
      updatedAt: internship.updatedAt,
      student: {
        id: internship.student.id,
        name: `${internship.student.firstName} ${internship.student.lastName}`.trim(),
        studentNumber: internship.student.studentNumber,
        email: internship.student.email,
      },
      company: {
        id: internship.company.id,
        name: internship.company.name,
        taxNumber: internship.company.taxNumber,
        sgkNumber: internship.company.sgkNumber,
        city: internship.company.city,
        contactEmail: internship.company.contactEmail,
      },
      documents: documents.map((doc) => ({
        id: doc.id,
        documentTypeId: doc.documentTypeId,
        documentTypeName: doc.documentType?.name || 'Belge',
        originalFilename: doc.originalFilename,
        status: doc.status,
        versionNumber: doc.versionNumber,
        rejectionReason: doc.rejectionReason,
        downloadUrl: `/internships/${id}/documents/${doc.id}/download`,
      })),
      statusHistory: statusHistory.map((h) => ({
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        reason: h.reason,
        changedAt: h.changedAt,
      })),
    };
  }

  async approveApplication(id: string, departmentId: string, academicId: string): Promise<void> {
    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { student: true, company: true },
    });
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }
    if (internship.status !== InternshipStatus.PENDING_COMMISSION) {
      throw new DomainException(
        'INVALID_STATE',
        `Cannot approve internship with status ${internship.status}. Expected PENDING_COMMISSION.`,
        409,
      );
    }

    const previousStatus = internship.status;
    const now = this.dateProvider.now();

    await this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.APPROVED_PENDING_SGK;
      internship.commissionApprovalTimestamp = now;
      internship.commissionApprovalUserId = academicId;
      await manager.save(internship);

      const history = manager.create(InternshipStatusHistoryEntity, {
        internshipId: internship.id,
        fromStatus: previousStatus,
        toStatus: InternshipStatus.APPROVED_PENDING_SGK,
        reason: 'Staj Komisyonu tarafından onaylandı',
        changedBy: academicId,
        changedAt: now,
      });
      await manager.save(history);

      // Ensure SgkTrackingEntity is created for SGK queue
      const existingSgk = await manager.findOne(SgkTrackingEntity, {
        where: { internshipId: internship.id },
      });
      if (!existingSgk) {
        const sgk = manager.create(SgkTrackingEntity, {
          internshipId: internship.id,
          status: SgkStatus.PENDING,
        });
        await manager.save(sgk);
      }

      // Enqueue notification to Administrative staff (Outbox pattern)
      const adminUsers = await manager.find(UserEntity, {
        where: { departmentId, role: UserRole.ADMINISTRATIVE, isActive: true },
      });
      for (const staff of adminUsers) {
        const outbox = manager.create(NotificationOutboxEntity, {
          recipientUserId: staff.id,
          recipientEmail: staff.email,
          subject: 'Yeni SGK İşlemi Bekleyen Staj',
          body: `${internship.student.firstName} ${internship.student.lastName} isimli öğrencinin staj başvurusu onaylandı ve SGK işlem kuyruğuna aktarıldı.`,
          linkRoute: '/admin-dashboard',
          status: OutboxStatus.PENDING,
          retryCount: 0,
        });
        await manager.save(outbox);
      }
    });
  }

  async rejectApplication(
    id: string,
    departmentId: string,
    academicId: string,
    reason: string,
  ): Promise<void> {
    if (!reason || reason.trim().length < 10) {
      throw new DomainException('VALIDATION_ERROR', 'Reddetme gerekçesi en az 10 karakter olmalıdır', 400);
    }

    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { student: true },
    });
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }
    if (internship.status !== InternshipStatus.PENDING_COMMISSION) {
      throw new DomainException(
        'INVALID_STATE',
        `Cannot reject internship with status ${internship.status}`,
        409,
      );
    }

    const previousStatus = internship.status;
    const now = this.dateProvider.now();

    await this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.REJECTED;
      await manager.save(internship);

      const history = manager.create(InternshipStatusHistoryEntity, {
        internshipId: internship.id,
        fromStatus: previousStatus,
        toStatus: InternshipStatus.REJECTED,
        reason: reason.trim(),
        changedBy: academicId,
        changedAt: now,
      });
      await manager.save(history);

      const outbox = manager.create(NotificationOutboxEntity, {
        recipientEmail: internship.student.email,
        subject: 'Staj Başvurunuz Reddedildi',
        body: `Staj başvurunuz Staj Komisyonu tarafından reddedilmiştir. Gerekçe: ${reason.trim()}`,
        status: OutboxStatus.PENDING,
        retryCount: 0,
      });
      await manager.save(outbox);
    });
  }

  async requestRevisionApplication(
    id: string,
    departmentId: string,
    academicId: string,
    reason: string,
  ): Promise<void> {
    if (!reason || reason.trim().length < 10) {
      throw new DomainException('VALIDATION_ERROR', 'Düzeltme gerekçesi en az 10 karakter olmalıdır', 400);
    }

    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { student: true },
    });
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }
    if (internship.status !== InternshipStatus.PENDING_COMMISSION) {
      throw new DomainException(
        'INVALID_STATE',
        `Cannot request revision for internship with status ${internship.status}`,
        409,
      );
    }

    const previousStatus = internship.status;
    const now = this.dateProvider.now();

    await this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.REVISION_REQUESTED;
      internship.locked = false; // Unlocks student draft for editing
      await manager.save(internship);

      const history = manager.create(InternshipStatusHistoryEntity, {
        internshipId: internship.id,
        fromStatus: previousStatus,
        toStatus: InternshipStatus.REVISION_REQUESTED,
        reason: reason.trim(),
        changedBy: academicId,
        changedAt: now,
      });
      await manager.save(history);

      const outbox = manager.create(NotificationOutboxEntity, {
        recipientEmail: internship.student.email,
        subject: 'Staj Başvurunuz İçin Düzeltme İstendi',
        body: `Staj başvurunuz için düzeltme talep edilmiştir. Başvurunuz düzenlemeye açılmıştır. Gerekçe: ${reason.trim()}`,
        status: OutboxStatus.PENDING,
        retryCount: 0,
      });
      await manager.save(outbox);
    });
  }

  // ==========================================
  // 3. EVALUATIONS (LOGBOOK GRADING)
  // ==========================================
  async listEvaluations(
    departmentId: string,
    params: { status?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicEvaluationListItem>> {
    return this.academicRepository.findEvaluations(departmentId, params);
  }

  async getEvaluationDetail(id: string, departmentId: string) {
    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { student: true, company: true, department: true },
    });

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const [logs, evaluation, documents] = await Promise.all([
      this.dailyLogRepository.find({
        where: { internshipId: id },
        order: { logDate: 'ASC' },
      }),
      this.evaluationRepository.findOne({
        where: { internshipId: id },
      }),
      this.documentRepository.find({
        where: { internshipId: id },
        relations: { documentType: true },
      }),
    ]);

    const basvuruFormuDoc = documents.find((d) =>
      d.documentType?.name?.toLowerCase().includes('başvuru'),
    );
    const sicilFisiDoc = documents.find(
      (d) =>
        d.documentType?.name?.toLowerCase().includes('sicil'),
    );

    return {
      internship: {
        id: internship.id,
        startDate: safeDate(internship.startDate),
        endDate: safeDate(internship.endDate),
        totalDays: logs.length,
        status: internship.status,
      },
      student: {
        name: `${internship.student.firstName} ${internship.student.lastName}`.trim(),
        number: internship.student.studentNumber,
        department: internship.department?.name || 'Bölüm',
      },
      company: {
        name: internship.company.name,
        supervisorName: evaluation?.employerName || 'İş Yeri Amiri',
      },
      logs: logs.map((log) => ({
        id: log.id,
        date: safeDate(log.logDate),
        department: internship.department?.name || 'Bölüm',
        content: log.content,
        attachmentUrl: log.attachmentStorageKey ? `/api/v1/daily-logs/${log.id}/attachment` : null,
        revisionRequested: Boolean(log.revisionRequested),
      })),
      evaluation: evaluation
        ? {
            method: evaluation.method,
            employerName: evaluation.employerName,
            grades: evaluation.grades,
            submittedAt: evaluation.submittedAt ? evaluation.submittedAt.toISOString() : null,
            ipAddress: internship.employerApprovalIp,
          }
        : null,
      documents: {
        basvuruFormuUrl: `/internships/${id}/documents/application-form`,
        stajDefteriUrl: `/internships/${id}/staj-defteri`,
        sicilFisiUrl: evaluation?.scannedSicilFisiPath
          ? `/academic/evaluations/${id}/sicil-fisi-scan`
          : sicilFisiDoc
          ? `/internships/${id}/documents/${sicilFisiDoc.id}/download`
          : null,
      },
    };
  }

  async finalizeEvaluation(
    id: string,
    departmentId: string,
    academicId: string,
    body: { result: 'PASS' | 'FAIL'; note?: string },
  ): Promise<void> {
    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { student: true },
    });

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const evaluation = await this.evaluationRepository.findOne({
      where: { internshipId: id },
    });

    if (internship.status !== InternshipStatus.PENDING_EVALUATION || !evaluation) {
      throw new DomainException(
        'CONFLICT',
        'İşveren değerlendirmesi tamamlanmadan staj tamamlanamaz.',
        409,
      );
    }

    const previousStatus = internship.status;
    const nextStatus =
      body.result === 'PASS' ? InternshipStatus.COMPLETED : InternshipStatus.REJECTED;
    const now = this.dateProvider.now();

    await this.dataSource.transaction(async (manager) => {
      internship.status = nextStatus;
      internship.academicFinalizedAt = now;
      internship.academicFinalizedBy = academicId;
      await manager.save(internship);

      const history = manager.create(InternshipStatusHistoryEntity, {
        internshipId: internship.id,
        fromStatus: previousStatus,
        toStatus: nextStatus,
        reason: body.note ? `Sonuç: ${body.result} - Not: ${body.note}` : `Sonuç: ${body.result}`,
        changedBy: academicId,
        changedAt: now,
      });
      await manager.save(history);

      const outbox = manager.create(NotificationOutboxEntity, {
        recipientEmail: internship.student.email,
        subject: 'Staj Değerlendirme Sonucunuz Açıklandı',
        body: `Stajınız komisyon tarafından değerlendirildi ve sonuç: ${body.result === 'PASS' ? 'BAŞARILI (GEÇTİ)' : 'BAŞARISIZ (KALDI)'} olarak belirlendi.`,
        status: OutboxStatus.PENDING,
        retryCount: 0,
      });
      await manager.save(outbox);
    });
  }

  async requestRevisionEvaluation(
    id: string,
    departmentId: string,
    academicId: string,
    reason: string,
  ): Promise<void> {
    if (!reason || reason.trim().length < 10) {
      throw new DomainException('VALIDATION_ERROR', 'Düzeltme gerekçesi en az 10 karakter olmalıdır', 400);
    }

    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { student: true },
    });

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const previousStatus = internship.status;
    const now = this.dateProvider.now();

    await this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.REVISION_REQUESTED;
      await manager.save(internship);

      // Unlock daily logs for student edit
      await manager
        .createQueryBuilder()
        .update(DailyLogEntity)
        .set({ revisionRequested: true })
        .where('internship_id = :id', { id: internship.id })
        .execute();

      const history = manager.create(InternshipStatusHistoryEntity, {
        internshipId: internship.id,
        fromStatus: previousStatus,
        toStatus: InternshipStatus.REVISION_REQUESTED,
        reason: reason.trim(),
        changedBy: academicId,
        changedAt: now,
      });
      await manager.save(history);

      const outbox = manager.create(NotificationOutboxEntity, {
        recipientEmail: internship.student.email,
        subject: 'Staj Günlükleri İçin Düzeltme Talebi',
        body: `Staj defteri günlük kayıtlarınız için komisyon tarafından düzeltme talep edilmiştir. Gerekçe: ${reason.trim()}`,
        status: OutboxStatus.PENDING,
        retryCount: 0,
      });
      await manager.save(outbox);
    });
  }

  async resendEmployerLink(id: string, departmentId: string): Promise<{ success: boolean; message: string }> {
    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { company: true },
    });

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const now = this.dateProvider.now();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    // Rate-limit: 3 per internship per hour
    const recentTokensCount = await this.tokenRepository.count({
      where: {
        internshipId: id,
        createdAt: MoreThanOrEqual(oneHourAgo),
      },
    });

    if (recentTokensCount >= 3) {
      throw new DomainException(
        'TOO_MANY_REQUESTS',
        'Bu staj için saatlik değerlendirme linki gönderme sınırına (3) ulaşıldı.',
        429,
      );
    }

    const plainToken = randomUUID().replace(/-/g, '') + randomUUID().replace(/-/g, '');
    const tokenHash = createHash('sha256').update(plainToken).digest('hex');
    const expiresAt = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000); // 15 days expiry

    await this.dataSource.transaction(async (manager) => {
      // Invalidate old unused tokens
      await manager
        .createQueryBuilder()
        .update(EmployerTokenEntity)
        .set({ isUsed: true })
        .where('internship_id = :id AND is_used = false', { id })
        .execute();

      // Create new token
      const token = manager.create(EmployerTokenEntity, {
        tokenHash,
        internshipId: id,
        tokenType: EmployerTokenType.EVALUATION,
        expiresAt,
        isUsed: false,
        usedAt: null,
      });
      await manager.save(token);

      const frontendUrls = await this.config.get<string>('FRONTEND_URLS', 'http://localhost:5183');
      const frontend = frontendUrls.split(',')[0].trim();
      const magicLink = `${frontend}/employer/evaluate?token=${plainToken}`;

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
          subject: 'Stajyer Değerlendirme Formu (Yeniden Gönderildi)',
          body: `Sayın yetkili, stajyer değerlendirme bağlantınız: ${magicLink}`,
          status: OutboxStatus.PENDING,
          retryCount: 0,
        });
        await manager.save(outbox);
      }
    });

    return { success: true, message: 'İşveren değerlendirme bağlantısı başarıyla yeniden gönderildi.' };
  }

  async manualEvaluation(
    id: string,
    departmentId: string,
    academicId: string,
    dto: ManualEvaluationDto,
  ): Promise<{ id: string; method: string }> {
    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { company: true },
    });

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const validatedGrades: Record<string, { letter: string; score: number }> = {};
    const criteria = [
      'attendance',
      'effort',
      'timeliness',
      'conduct',
      'teamwork',
      'ethics',
      'self_improvement',
    ];
    const letterScores: Record<string, number> = { A: 5, B: 4, C: 3, D: 2, E: 1 };

    for (const [key, val] of Object.entries(dto.grades)) {
      const letter = val.letter?.toUpperCase();
      if (!letterScores[letter]) {
        throw new DomainException('VALIDATION_ERROR', `Geçersiz not: ${letter}`, 400);
      }
      validatedGrades[key] = { letter, score: letterScores[letter] };
    }

    // Process scanned PDF if present via MinIO S3 storage (Technical Guardrail 1)
    let minioPath: string | null = null;
    if (dto.scannedPdfBase64) {
      const cleanBase64 = dto.scannedPdfBase64.replace(/^data:application\/pdf;base64,/, '').trim();
      const buffer = Buffer.from(cleanBase64, 'base64');
      if (buffer.length > 10 * 1024 * 1024) {
        throw new DomainException('VALIDATION_ERROR', 'Taranmış belge en fazla 10MB olabilir', 400);
      }
      const filename = `sicil-fisi-scan-${id}-${Date.now()}.pdf`;
      minioPath = await this.fileStorage.save(buffer, 'sicil-fisi', filename);
    }

    const now = this.dateProvider.now();

    const result = await this.dataSource.transaction(async (manager) => {
      let evaluation = await manager.findOne(EmployerEvaluationEntity, {
        where: { internshipId: id },
      });

      if (evaluation) {
        // Idempotent: audit-log the previous evaluation before overwrite
        const audit = manager.create(AuditLogEntity, {
          userId: academicId,
          userRole: UserRole.ACADEMIC,
          method: 'MANUAL_EVALUATION_OVERWRITE',
          path: `/api/v1/academic/evaluations/${id}/manual-evaluation`,
          payload: { previousEvaluation: evaluation },
          ipAddress: '127.0.0.1',
          statusCode: 200,
        });
        await manager.save(audit);

        evaluation.method = EvaluationMethod.MANUAL_OVERRIDE;
        evaluation.employerName = dto.employerName;
        evaluation.enteredBy = academicId;
        evaluation.grades = validatedGrades;
        if (minioPath) {
          evaluation.scannedSicilFisiPath = minioPath;
        }
        evaluation.submittedAt = now;
      } else {
        evaluation = manager.create(EmployerEvaluationEntity, {
          internshipId: id,
          method: EvaluationMethod.MANUAL_OVERRIDE,
          employerName: dto.employerName,
          enteredBy: academicId,
          grades: validatedGrades,
          scannedSicilFisiPath: minioPath,
          submittedAt: now,
        });
      }
      const savedEval = await manager.save(evaluation);

      // Also register an ApplicationDocument record for the scan if uploaded
      if (minioPath) {
        let docType = await manager.findOne(DocumentTypeEntity, {
          where: { departmentId, name: 'Staj Sicil Fişi (Taranmış)' },
        });
        if (!docType) {
          docType = manager.create(DocumentTypeEntity, {
            departmentId,
            name: 'Staj Sicil Fişi (Taranmış)',
            description: 'Elden teslim alınan ve komisyon tarafından taranıp yüklenen sicil fişi.',
            source: DocumentSource.SYSTEM_GENERATED,
            allowedFileTypes: ['pdf'],
            maxFileSize: 10,
            isRequired: false,
            displayOrder: 99,
          });
          docType = await manager.save(docType);
        }

        const appDoc = manager.create(ApplicationDocumentEntity, {
          internshipId: id,
          documentTypeId: docType.id,
          filePath: minioPath,
          originalFilename: 'elden-teslim-sicil-fisi.pdf',
          status: ApplicationDocumentStatus.ACCEPTED,
          versionNumber: 1,
        });
        await manager.save(appDoc);
      }

      return savedEval;
    });

    return { id: result.id, method: result.method };
  }

  async getSicilFisiScan(id: string, departmentId: string): Promise<{ buffer: Buffer; filename: string }> {
    const evaluation = await this.evaluationRepository.findOne({
      where: { internshipId: id },
    });
    if (!evaluation || !evaluation.scannedSicilFisiPath) {
      throw new DomainException('NOT_FOUND', 'Taranmış sicil fişi bulunamadı', 404);
    }
    const internship = await this.internshipRepository.findOne({ where: { id } });
    if (internship?.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const buffer = await this.fileStorage.get(evaluation.scannedSicilFisiPath);
    return { buffer, filename: 'sicil-fisi.pdf' };
  }

  // ==========================================
  // 4. DOCUMENT TYPES (BELGE TÜRLERİ) CRUD
  // ==========================================
  async listDocumentTypes(departmentId: string): Promise<DocumentTypeEntity[]> {
    return this.documentTypeRepository.find({
      where: { departmentId },
      order: { displayOrder: 'ASC', name: 'ASC' },
    });
  }

  async createDocumentType(
    departmentId: string,
    dto: CreateAcademicDocumentTypeDto,
  ): Promise<DocumentTypeEntity> {
    const docType = this.documentTypeRepository.create({
      departmentId,
      name: dto.name.trim(),
      description: dto.description?.trim() || null,
      source: dto.source as DocumentSource,
      allowedFileTypes: dto.allowedFormats,
      maxFileSize: dto.maxSizeMb,
      isRequired: dto.isRequired,
      displayOrder: dto.displayOrder,
    });
    return this.documentTypeRepository.save(docType);
  }

  async updateDocumentType(
    id: string,
    departmentId: string,
    dto: UpdateAcademicDocumentTypeDto,
  ): Promise<DocumentTypeEntity> {
    const docType = await this.documentTypeRepository.findOne({
      where: { id, departmentId },
    });
    if (!docType) {
      throw new DomainException('NOT_FOUND', 'Belge türü bulunamadı', 404);
    }

    if (dto.name !== undefined) docType.name = dto.name.trim();
    if (dto.description !== undefined) docType.description = dto.description?.trim() || null;
    if (dto.source !== undefined) docType.source = dto.source as DocumentSource;
    if (dto.allowedFormats !== undefined) docType.allowedFileTypes = dto.allowedFormats;
    if (dto.maxSizeMb !== undefined) docType.maxFileSize = dto.maxSizeMb;
    if (dto.isRequired !== undefined) docType.isRequired = dto.isRequired;
    if (dto.displayOrder !== undefined) docType.displayOrder = dto.displayOrder;

    return this.documentTypeRepository.save(docType);
  }

  async deleteDocumentType(id: string, departmentId: string): Promise<void> {
    const docType = await this.documentTypeRepository.findOne({
      where: { id, departmentId },
    });
    if (!docType) {
      throw new DomainException('NOT_FOUND', 'Belge türü bulunamadı', 404);
    }
    await this.documentTypeRepository.delete({ id });
  }

  // ==========================================
  // 5. RESOURCES (YARDIMCI DOKÜMANLAR)
  // ==========================================
  async listResources(departmentId: string): Promise<AcademicResourceEntity[]> {
    return this.resourceRepository.find({
      where: { departmentId },
      order: { createdAt: 'DESC' },
    });
  }

  async uploadResource(
    departmentId: string,
    academicId: string,
    title: string,
    description: string | undefined,
    file: Express.Multer.File,
  ): Promise<AcademicResourceEntity> {
    if (!file) {
      throw new DomainException('VALIDATION_ERROR', 'Dosya yüklenmesi zorunludur', 400);
    }

    const cleanFilename = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const filename = `${randomUUID()}_${cleanFilename}`;
    const minioPath = await this.fileStorage.save(file.buffer, 'resources', filename);

    const resource = this.resourceRepository.create({
      departmentId,
      title: title.trim(),
      description: description?.trim() || null,
      filePath: minioPath,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      uploadedBy: academicId,
    });

    return this.resourceRepository.save(resource);
  }

  async deleteResource(id: string, departmentId: string): Promise<void> {
    const resource = await this.resourceRepository.findOne({
      where: { id, departmentId },
    });
    if (!resource) {
      throw new DomainException('NOT_FOUND', 'Kaynak dosya bulunamadı', 404);
    }

    await this.fileStorage.delete(resource.filePath);
    await this.resourceRepository.delete({ id });
  }

  async downloadResource(
    id: string,
    departmentId: string,
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    const resource = await this.resourceRepository.findOne({
      where: { id, departmentId },
    });
    if (!resource) {
      throw new DomainException('NOT_FOUND', 'Kaynak dosya bulunamadı', 404);
    }

    const buffer = await this.fileStorage.get(resource.filePath);
    let filename = resource.title;
    const ext = resource.filePath.includes('.') ? resource.filePath.slice(resource.filePath.lastIndexOf('.')) : '.pdf';
    if (!filename.toLowerCase().endsWith(ext.toLowerCase())) {
      filename = `${filename}${ext}`;
    }

    return {
      buffer,
      mimeType: resource.mimeType || 'application/pdf',
      filename,
    };
  }

  // ==========================================
  // 6. STUDENTS ROSTER & HISTORY
  // ==========================================
  async listStudents(
    departmentId: string,
    params: { search?: string; status?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicStudentListItem>> {
    return this.academicRepository.findStudentsRoster(departmentId, params);
  }

  async getStudentHistory(studentId: string, departmentId: string) {
    const student = await this.userRepository.findOne({
      where: { id: studentId, departmentId, role: UserRole.STUDENT },
    });
    if (!student) {
      throw new DomainException('NOT_FOUND', 'Öğrenci bulunamadı veya bölümünüze ait değil', 404);
    }

    const internships = await this.internshipRepository.find({
      where: { studentId },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    });

    return {
      student: {
        id: student.id,
        fullName: `${student.firstName} ${student.lastName}`.trim(),
        studentNumber: student.studentNumber,
        email: student.email,
      },
      internships: internships.map((i) => ({
        id: i.id,
        companyName: i.company.name,
        startDate: safeDate(i.startDate),
        endDate: safeDate(i.endDate),
        status: i.status,
        academicFinalizedAt: i.academicFinalizedAt,
        createdAt: i.createdAt,
      })),
    };
  }

  // ==========================================
  // 7. COMPANIES
  // ==========================================
  async listCompanies(
    departmentId: string,
    params: { search?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicCompanyListItem>> {
    return this.academicRepository.findCompanies(departmentId, params);
  }

  // ==========================================
  // 8. PROFILE
  // ==========================================
  async getProfile(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { department: true },
    });
    if (!user) {
      throw new DomainException('NOT_FOUND', 'Kullanıcı bulunamadı', 404);
    }
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      departmentId: user.departmentId,
      departmentName: user.department?.name || 'Belirtilmedi',
      facultyName: user.department?.facultyName || 'Mühendislik ve Doğa Bilimleri Fakültesi',
      phone: user.phone || '',
      address: user.address || '',
      tcKimlik: user.tcKimlik || '',
      profilePhotoPath: user.profilePhotoPath || null,
    };
  }

  async updateProfile(userId: string, dto: { phone?: string; address?: string }) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new DomainException('NOT_FOUND', 'Kullanıcı bulunamadı', 404);
    }
    if (dto.phone !== undefined) {
      const trimmed = dto.phone ? dto.phone.trim() : '';
      if (trimmed.length > 0 && !/^[\d\s+\-()]+$/.test(trimmed)) {
        throw new DomainException(
          'VALIDATION_ERROR',
          'Telefon numarası yalnızca rakam, boşluk, +, - ve parantez içerebilir.',
          400,
        );
      }
      user.phone = trimmed || null;
    }
    if (dto.address !== undefined) {
      user.address = dto.address ? dto.address.trim() : null;
    }
    await this.userRepository.save(user);
    return this.getProfile(userId);
  }

  // ==========================================
  // 2.2.10 ARCHIVE & BULK EXPORT
  // ==========================================
  async getArchive(
    departmentId: string,
    params: { search?: string; result?: string; termId?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicArchiveListItem>> {
    return this.academicRepository.findArchive(departmentId, params);
  }

  async exportArchiveExcel(
    departmentId: string,
    params: { search?: string; result?: string; termId?: string },
  ): Promise<{ buffer: Buffer; filename: string }> {
    const result = await this.academicRepository.findArchive(departmentId, {
      ...params,
      page: 1,
      limit: 10000,
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Staj Arşivi');

    sheet.columns = [
      { header: 'Öğrenci No', key: 'studentNumber', width: 16 },
      { header: 'Öğrenci Adı Soyadı', key: 'studentName', width: 25 },
      { header: 'Firma Adı', key: 'companyName', width: 30 },
      { header: 'Başlangıç Tarihi', key: 'startDate', width: 16 },
      { header: 'Bitiş Tarihi', key: 'endDate', width: 16 },
      { header: 'Değerlendirme Sonucu', key: 'result', width: 22 },
      { header: 'Kesinleştirme Tarihi', key: 'finalizedAt', width: 22 },
      { header: 'Komisyon Notu', key: 'academicNote', width: 35 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E293B' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    for (const item of result.items) {
      sheet.addRow({
        studentNumber: item.studentNumber || '—',
        studentName: item.studentName,
        companyName: item.companyName,
        startDate: item.startDate,
        endDate: item.endDate,
        result: item.result === 'PASS' ? 'BAŞARILI (GEÇTİ)' : 'BAŞARISIZ (KALDI)',
        finalizedAt: item.finalizedAt ? item.finalizedAt.slice(0, 10) : '—',
        academicNote: item.academicNote || '—',
      });
    }

    const uint8Array = await workbook.xlsx.writeBuffer();
    const buffer = Buffer.from(uint8Array);
    const dateStr = safeDate(new Date()).replace(/-/g, '');
    return {
      buffer,
      filename: `staj-arsivi-${dateStr}.xlsx`,
    };
  }

  async exportInternshipZip(
    id: string,
    departmentId: string,
  ): Promise<{ stream: NodeJS.ReadableStream; filename: string }> {
    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { student: true, company: true },
    });
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const archive = archiver('zip', { zlib: { level: 9 } });

    // 1. Add Summary Info TXT
    const summaryText = [
      `STAJ ARŞİV DOSYASI`,
      `===================`,
      `Öğrenci: ${internship.student.firstName} ${internship.student.lastName} (${internship.student.studentNumber || '—'})`,
      `Kurum: ${internship.company.name}`,
      `Tarih: ${safeDate(internship.startDate)} - ${safeDate(internship.endDate)}`,
      `Durum: ${internship.status}`,
      `Kesinleştirilme: ${internship.academicFinalizedAt ? internship.academicFinalizedAt.toISOString() : '—'}`,
      `Komisyon Notu: ${internship.academicNote || '—'}`,
    ].join('\n');
    archive.append(summaryText, { name: 'ozet.txt' });

    // 2. Fetch Application Documents and append to zip
    const docs = await this.documentRepository.find({
      where: { internshipId: id },
      relations: { documentType: true },
    });

    for (const doc of docs) {
      try {
        if (doc.filePath) {
          const fileBuf = await this.fileStorage.get(doc.filePath);
          if (fileBuf) {
            const ext = doc.filePath.split('.').pop() || 'pdf';
            const cleanName = (doc.documentType?.name || 'belge').replace(/[^a-zA-Z0-9_-]/g, '_');
            archive.append(fileBuf, { name: `belgeler/${cleanName}.${ext}` });
          }
        }
      } catch (err) {
        this.logger.warn(`Could not add doc ${doc.id} to archive zip: ${err}`);
      }
    }

    // 3. Add Sicil Fişi Scan if exists
    const evaluation = await this.evaluationRepository.findOne({ where: { internshipId: id } });
    if (evaluation?.scannedSicilFisiPath) {
      try {
        const sicilBuf = await this.fileStorage.get(evaluation.scannedSicilFisiPath);
        if (sicilBuf) {
          archive.append(sicilBuf, { name: 'sicil_fisi.pdf' });
        }
      } catch (err) {
        this.logger.warn(`Could not add sicil fisi to archive zip: ${err}`);
      }
    }

    void archive.finalize();

    const studentSafe = `${internship.student.studentNumber || 'ogrenci'}_${internship.student.firstName}_${internship.student.lastName}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    return {
      stream: archive,
      filename: `staj-arsiv-${studentSafe}.zip`,
    };
  }

  async exportArchiveBulkZip(
    departmentId: string,
    params: { search?: string; result?: string; termId?: string },
  ): Promise<{ stream: NodeJS.ReadableStream; filename: string }> {
    const archive = archiver('zip', { zlib: { level: 6 } });

    // 1. Generate Excel Summary and add to root of zip
    const { buffer: excelBuffer } = await this.exportArchiveExcel(departmentId, params);
    archive.append(excelBuffer, { name: 'staj-arsivi-ozet.xlsx' });

    // 2. Fetch top 50 internships to bundle documents
    const result = await this.academicRepository.findArchive(departmentId, {
      ...params,
      page: 1,
      limit: 50,
    });

    for (const item of result.items) {
      const folderName = `${item.studentNumber || 'ogrenci'}_${item.studentName}`.replace(/[^a-zA-Z0-9_-]/g, '_');
      const txt = `Öğrenci: ${item.studentName} (${item.studentNumber})\nFirma: ${item.companyName}\nStaj: ${item.startDate} - ${item.endDate}\nSonuç: ${item.result}\nNot: ${item.academicNote || ''}`;
      archive.append(txt, { name: `${folderName}/bilgi.txt` });

      try {
        const docs = await this.documentRepository.find({
          where: { internshipId: item.id },
          relations: { documentType: true },
        });
        for (const doc of docs) {
          if (doc.filePath) {
            const buf = await this.fileStorage.get(doc.filePath);
            if (buf) {
              const cleanName = (doc.documentType?.name || 'belge').replace(/[^a-zA-Z0-9_-]/g, '_');
              archive.append(buf, { name: `${folderName}/${cleanName}.pdf` });
            }
          }
        }
      } catch {
        // Continue if any document fails
      }
    }

    void archive.finalize();
    const dateStr = safeDate(new Date()).replace(/-/g, '');
    return {
      stream: archive,
      filename: `toplu-staj-arsivi-${dateStr}.zip`,
    };
  }
}
