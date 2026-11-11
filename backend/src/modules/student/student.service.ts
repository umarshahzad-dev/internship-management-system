import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { GenerateApplicationFormUseCase } from '../../application/use-cases/internship/generate-application-form.use-case';
import { GenerateStajDefteriUseCase } from '../../application/use-cases/daily-log/generate-staj-defteri.use-case';
import { GenerateSicilFisiUseCase } from '../../application/use-cases/internship/generate-sicil-fisi.use-case';
import { GenerateZorunluStajBelgesiUseCase } from '../../application/use-cases/internship/generate-zorunlu-staj-belgesi.use-case';
import { StudentResourcesService } from './student-resources.service';
import { StudentProfileService } from './student-profile.service';
import { StudentNotificationsService } from './student-notifications.service';
import { StudentCompanyDirectoryService } from './student-company-directory.service';
import { StudentCalendarService } from './student-calendar.service';
import { StudentAnnouncementsService } from './student-announcements.service';
import { StudentDashboardService } from './student-dashboard.service';
import { StudentInternshipQueryService } from './student-internship-query.service';
import { StudentLogbookQueryService } from './student-logbook-query.service';
import { StudentInternshipWithdrawalService } from './student-internship-withdrawal.service';
import { StudentDailyLogMaintenanceService } from './student-daily-log-maintenance.service';
import { StudentInternshipSubmissionService } from './student-internship-submission.service';
import { StudentApplicationDocumentService } from './student-application-document.service';
import { StudentApplicationDraftService } from './student-application-draft.service';
import { StudentEmployerLinkService } from './student-employer-link.service';
import { StudentLogbookSubmissionService } from './student-logbook-submission.service';

import {
  CreateDraftInternshipDto,
  UpdateDraftInternshipDto,
  CreateDailyLogDto,
  UpdateDailyLogDto,
  UpdateStudentProfileDto,
  PaginationQueryDto,
} from './dto/student.dto';

@Injectable()
export class StudentService {
  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internshipRepo: Repository<InternshipEntity>,
    private readonly generateApplicationFormUseCase: GenerateApplicationFormUseCase,
    private readonly generateStajDefteriUseCase: GenerateStajDefteriUseCase,
    private readonly generateSicilFisiUseCase: GenerateSicilFisiUseCase,
    private readonly generateZorunluStajBelgesiUseCase: GenerateZorunluStajBelgesiUseCase,
    private readonly studentResourcesService: StudentResourcesService,
    private readonly studentProfileService: StudentProfileService,
    private readonly studentNotificationsService: StudentNotificationsService,
    private readonly studentCompanyDirectoryService: StudentCompanyDirectoryService,
    private readonly studentCalendarService: StudentCalendarService,
    private readonly studentAnnouncementsService: StudentAnnouncementsService,
    private readonly studentDashboardService: StudentDashboardService,
    private readonly studentInternshipQueryService: StudentInternshipQueryService,
    private readonly studentLogbookQueryService: StudentLogbookQueryService,
    private readonly studentInternshipWithdrawalService: StudentInternshipWithdrawalService,
    private readonly studentDailyLogMaintenanceService: StudentDailyLogMaintenanceService,
    private readonly studentInternshipSubmissionService: StudentInternshipSubmissionService,
    private readonly studentApplicationDocumentService: StudentApplicationDocumentService,
    private readonly studentApplicationDraftService: StudentApplicationDraftService,
    private readonly studentEmployerLinkService: StudentEmployerLinkService,
    private readonly studentLogbookSubmissionService: StudentLogbookSubmissionService,
  ) {}

  // -------------------------------------------------------------
  // 4.1.1 STUDENT DASHBOARD SUMMARY
  // -------------------------------------------------------------
  async getDashboard(studentId: string) {
    return this.studentDashboardService.getDashboard(studentId);
  }

  // -------------------------------------------------------------
  // 4.1.2 INTERNSHIP LIST + DETAIL
  // -------------------------------------------------------------
  async listInternships(studentId: string, page = 1, limit = 20) {
    return this.studentInternshipQueryService.listInternships(studentId, page, limit);
  }

  async getInternshipDetail(internshipId: string, studentId: string) {
    return this.studentInternshipQueryService.getInternshipDetail(internshipId, studentId);
  }

  // -------------------------------------------------------------
  // 4.1.3 APPLICATION WIZARD
  // -------------------------------------------------------------
  async createDraft(studentId: string, dto: CreateDraftInternshipDto) {
    const internshipId = await this.studentApplicationDraftService.createDraft(studentId, dto);
    return this.getInternshipDetail(internshipId, studentId);
  }

  async updateDraft(internshipId: string, studentId: string, dto: UpdateDraftInternshipDto) {
    const updatedInternshipId = await this.studentApplicationDraftService.updateDraft(
      internshipId,
      studentId,
      dto,
    );
    return this.getInternshipDetail(updatedInternshipId, studentId);
  }
  async uploadDocument(
    internshipId: string,
    studentId: string,
    documentTypeId: string,
    file: Express.Multer.File,
  ) {
    return this.studentApplicationDocumentService.uploadDocument(
      internshipId,
      studentId,
      documentTypeId,
      file,
    );
  }

  async deleteDocument(internshipId: string, studentId: string, documentId: string) {
    return this.studentApplicationDocumentService.deleteDocument(internshipId, studentId, documentId);
  }

  async submitInternship(internshipId: string, studentId: string) {
    await this.studentInternshipSubmissionService.submitInternship(internshipId, studentId);

    return this.getInternshipDetail(internshipId, studentId);
  }

  async withdrawInternship(internshipId: string, studentId: string) {
    return this.studentInternshipWithdrawalService.withdrawInternship(internshipId, studentId);
  }

  // -------------------------------------------------------------
  // 4.1.4 DAILY LOGS
  // -------------------------------------------------------------
  async getDailyLogs(internshipId: string, studentId: string) {
    return this.studentLogbookQueryService.getDailyLogs(internshipId, studentId);
  }

  async createDailyLog(
    internshipId: string,
    studentId: string,
    dto: CreateDailyLogDto,
    file?: Express.Multer.File,
  ) {
    return this.studentDailyLogMaintenanceService.createDailyLog(
      internshipId,
      studentId,
      dto,
      file,
    );
  }

  async updateDailyLog(
    logId: string,
    studentId: string,
    dto: UpdateDailyLogDto,
    file?: Express.Multer.File,
  ) {
    return this.studentDailyLogMaintenanceService.updateDailyLog(logId, studentId, dto, file);
  }

  async deleteDailyLog(logId: string, studentId: string) {
    return this.studentDailyLogMaintenanceService.deleteDailyLog(logId, studentId);
  }

  async submitLogbook(internshipId: string, studentId: string) {
    return this.studentLogbookSubmissionService.submitLogbook(internshipId, studentId);
  }
  async resendEmployerLink(internshipId: string, studentId: string) {
    return this.studentEmployerLinkService.resendEmployerLink(internshipId, studentId);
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
    return this.studentAnnouncementsService.getAnnouncements(studentId);
  }

  async getCalendar(studentId: string) {
    return this.studentCalendarService.getCalendar(studentId);
  }

  async getResources(studentId: string) {
    return this.studentResourcesService.getResources(studentId);
  }

  async downloadResource(
    id: string,
    studentId: string,
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    return this.studentResourcesService.downloadResource(id, studentId);
  }

  async getCompanies(query: PaginationQueryDto) {
    return this.studentCompanyDirectoryService.getCompanies(query);
  }

  async getCompanyDetail(companyId: string) {
    return this.studentCompanyDirectoryService.getCompanyDetail(companyId);
  }

  // -------------------------------------------------------------
  // 4.1.7 PROFILE
  // -------------------------------------------------------------
  async getProfile(studentId: string) {
    return this.studentProfileService.getProfile(studentId);
  }

  async updateProfile(studentId: string, dto: UpdateStudentProfileDto) {
    return this.studentProfileService.updateProfile(studentId, dto);
  }

  // -------------------------------------------------------------
  // NOTIFICATIONS (IN-APP)
  // -------------------------------------------------------------
  async getNotifications(studentId: string) {
    return this.studentNotificationsService.getNotifications(studentId);
  }

  async markNotificationRead(notificationId: string, studentId: string) {
    return this.studentNotificationsService.markNotificationRead(notificationId, studentId);
  }
}
