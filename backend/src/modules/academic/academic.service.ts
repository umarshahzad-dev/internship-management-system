import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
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
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { DocumentTypeEntity } from '../../infrastructure/database/entities/document-type.entity';
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity';
import { AcademicResourceEntity } from '../../infrastructure/database/entities/academic-resource.entity';
import { AuditLogEntity } from '../../infrastructure/database/entities/audit-log.entity';
import { NotificationOutboxEntity } from '../../infrastructure/database/entities/notification-outbox.entity';
import { CompanyEntity } from '../../infrastructure/database/entities/company.entity';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EvaluationMethod } from '../../domain/enums/evaluation-method.enum';
import { ApplicationDocumentStatus } from '../../domain/enums/application-document-status.enum';
import { DocumentSource } from '../../domain/enums/document-source.enum';
import { UserRole } from '../../domain/value-objects/role.vo';
import { CreateAcademicDocumentTypeDto } from './dto/create-document-type.dto';
import { UpdateAcademicDocumentTypeDto } from './dto/update-document-type.dto';
import { ManualEvaluationDto } from './dto/manual-evaluation.dto';
import { AcademicDocumentTypesService } from './academic-document-types.service';
import { AcademicResourcesService } from './academic-resources.service';
import { AcademicProfileService } from './academic-profile.service';
import { AcademicStudentHistoryService } from './academic-student-history.service';
import { AcademicApplicationReviewService } from './academic-application-review.service';
import { AcademicEvaluationReviewService } from './academic-evaluation-review.service';
import { AcademicApplicationQueryService } from './academic-application-query.service';
import { AcademicEvaluationQueryService } from './academic-evaluation-query.service';
import { AcademicManualEvaluationService } from './academic-manual-evaluation.service';
import { AcademicEmployerLinkService } from './academic-employer-link.service';
import { AcademicArchiveExcelService } from './academic-archive-excel.service';
import { AcademicArchiveZipService } from './academic-archive-zip.service';

@Injectable()
export class AcademicService {
  constructor(
    private readonly academicRepository: IAcademicRepository,
    @InjectRepository(InternshipStatusHistoryEntity)
    private readonly historyRepository: Repository<InternshipStatusHistoryEntity>,
    @InjectRepository(DailyLogEntity)
    private readonly dailyLogRepository: Repository<DailyLogEntity>,
    @InjectRepository(AuditLogEntity)
    private readonly auditLogRepository: Repository<AuditLogEntity>,
    @InjectRepository(NotificationOutboxEntity)
    private readonly outboxRepository: Repository<NotificationOutboxEntity>,
    @InjectRepository(CompanyEntity)
    private readonly companyRepository: Repository<CompanyEntity>,
    private readonly academicDocumentTypesService: AcademicDocumentTypesService,
    private readonly academicResourcesService: AcademicResourcesService,
    private readonly academicProfileService: AcademicProfileService,
    private readonly academicStudentHistoryService: AcademicStudentHistoryService,
    private readonly academicApplicationReviewService: AcademicApplicationReviewService,
    private readonly academicEvaluationReviewService: AcademicEvaluationReviewService,
    private readonly academicApplicationQueryService: AcademicApplicationQueryService,
    private readonly academicEvaluationQueryService: AcademicEvaluationQueryService,
    private readonly academicManualEvaluationService: AcademicManualEvaluationService,
    private readonly academicEmployerLinkService: AcademicEmployerLinkService,
    private readonly academicArchiveExcelService: AcademicArchiveExcelService,
    private readonly academicArchiveZipService: AcademicArchiveZipService,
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
    return this.academicApplicationQueryService.getApplicationDetail(id, departmentId);
  }

  async approveApplication(id: string, departmentId: string, academicId: string): Promise<void> {
    return this.academicApplicationReviewService.approveApplication(id, departmentId, academicId);
  }

  async rejectApplication(
    id: string,
    departmentId: string,
    academicId: string,
    reason: string,
  ): Promise<void> {
    return this.academicApplicationReviewService.rejectApplication(id, departmentId, academicId, reason);
  }

  async requestRevisionApplication(
    id: string,
    departmentId: string,
    academicId: string,
    reason: string,
  ): Promise<void> {
    return this.academicApplicationReviewService.requestRevisionApplication(id, departmentId, academicId, reason);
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
    return this.academicEvaluationQueryService.getEvaluationDetail(id, departmentId);
  }

  async finalizeEvaluation(
    id: string,
    departmentId: string,
    academicId: string,
    body: { result: 'PASS' | 'FAIL'; note?: string },
  ): Promise<void> {
    return this.academicEvaluationReviewService.finalizeEvaluation(id, departmentId, academicId, body);
  }

  async requestRevisionEvaluation(
    id: string,
    departmentId: string,
    academicId: string,
    reason: string,
  ): Promise<void> {
    return this.academicEvaluationReviewService.requestRevisionEvaluation(
      id,
      departmentId,
      academicId,
      reason,
    );
  }

  async resendEmployerLink(id: string, departmentId: string): Promise<{ success: boolean; message: string }> {
    return this.academicEmployerLinkService.resendEmployerLink(id, departmentId);
  }

  async manualEvaluation(
    id: string,
    departmentId: string,
    academicId: string,
    dto: ManualEvaluationDto,
  ): Promise<{ id: string; method: string }> {
    return this.academicManualEvaluationService.manualEvaluation(id, departmentId, academicId, dto);
  }
  async getSicilFisiScan(id: string, departmentId: string): Promise<{ buffer: Buffer; filename: string }> {
    return this.academicEvaluationQueryService.getSicilFisiScan(id, departmentId);
  }

  // ==========================================
  // 4. DOCUMENT TYPES (BELGE TÜRLERİ) CRUD
  // ==========================================
  async listDocumentTypes(departmentId: string): Promise<DocumentTypeEntity[]> {
    return this.academicDocumentTypesService.listDocumentTypes(departmentId);
  }

  async createDocumentType(
    departmentId: string,
    dto: CreateAcademicDocumentTypeDto,
  ): Promise<DocumentTypeEntity> {
    return this.academicDocumentTypesService.createDocumentType(departmentId, dto);
  }

  async updateDocumentType(
    id: string,
    departmentId: string,
    dto: UpdateAcademicDocumentTypeDto,
  ): Promise<DocumentTypeEntity> {
    return this.academicDocumentTypesService.updateDocumentType(id, departmentId, dto);
  }

  async deleteDocumentType(id: string, departmentId: string): Promise<void> {
    return this.academicDocumentTypesService.deleteDocumentType(id, departmentId);
  }

  // ==========================================
  // 5. RESOURCES (YARDIMCI DOKÜMANLAR)
  // ==========================================
  async listResources(departmentId: string): Promise<AcademicResourceEntity[]> {
    return this.academicResourcesService.listResources(departmentId);
  }

  async uploadResource(
    departmentId: string,
    academicId: string,
    title: string,
    description: string | undefined,
    file: Express.Multer.File,
  ): Promise<AcademicResourceEntity> {
    return this.academicResourcesService.uploadResource(
      departmentId,
      academicId,
      title,
      description,
      file,
    );
  }

  async deleteResource(id: string, departmentId: string): Promise<void> {
    return this.academicResourcesService.deleteResource(id, departmentId);
  }

  async downloadResource(
    id: string,
    departmentId: string,
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    return this.academicResourcesService.downloadResource(id, departmentId);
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
    return this.academicStudentHistoryService.getStudentHistory(studentId, departmentId);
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
    return this.academicProfileService.getProfile(userId);
  }

  async updateProfile(userId: string, dto: { phone?: string; address?: string }) {
    return this.academicProfileService.updateProfile(userId, dto);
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
    return this.academicArchiveExcelService.exportArchiveExcel(departmentId, params);
  }

  async exportInternshipZip(
    id: string,
    departmentId: string,
  ): Promise<{ stream: NodeJS.ReadableStream; filename: string }> {
    return this.academicArchiveZipService.exportInternshipZip(id, departmentId);
  }

  async exportArchiveBulkZip(
    departmentId: string,
    params: { search?: string; result?: string; termId?: string },
  ): Promise<{ stream: NodeJS.ReadableStream; filename: string }> {
    return this.academicArchiveZipService.exportArchiveBulkZip(departmentId, params);
  }
}
