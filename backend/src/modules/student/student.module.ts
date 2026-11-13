import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity';
import { CompanyEntity } from '../../infrastructure/database/entities/company.entity';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity';
import { DocumentTypeEntity } from '../../infrastructure/database/entities/document-type.entity';
import { AcademicCalendarEntity } from '../../infrastructure/database/entities/academic-calendar.entity';
import { HolidayEntity } from '../../infrastructure/database/entities/holiday.entity';
import { AcademicResourceEntity } from '../../infrastructure/database/entities/academic-resource.entity';
import { NotificationOutboxEntity } from '../../infrastructure/database/entities/notification-outbox.entity';
import { EmployerTokenEntity } from '../../infrastructure/database/entities/employer-token.entity';
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { AnnouncementEntity } from '../../infrastructure/database/entities/announcement.entity';
import { DepartmentEntity } from '../../infrastructure/database/entities/department.entity';

import { AuthModule } from '../auth/auth.module';
import { StudentController } from './student.controller';
import { StudentService } from './student.service';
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
import { StudentPdfService } from './student-pdf.service';

import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { MinioFileStorageService } from '../../infrastructure/services/minio-file-storage.service';
import { ITokenGenerator } from '../../application/ports/token-generator.port';
import { CryptoTokenGeneratorService } from '../../infrastructure/services/crypto-token-generator.service';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { EnvConfigProvider } from '../../infrastructure/services/env-config-provider.service';
import { IPdfCompiler } from '../../application/ports/pdf-compiler.port';
import { TypstCompilerService } from '../../infrastructure/services/typst-compiler.service';
import { QrCodeService } from '../../infrastructure/services/qr-code.service';
import { IQrCodeGenerator } from '../../application/ports/qr-code-generator.port';
import { ILocalFileReader } from '../../application/ports/local-file-reader.port';
import { NodeLocalFileReader } from '../../infrastructure/services/node-local-file-reader.service';

import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { InternshipRepository } from '../../infrastructure/repositories/internship.repository';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { UserRepository } from '../../infrastructure/repositories/user.repository';
import { IUserProfileRepository } from '../../application/ports/user-profile-repository.port';
import { TypeOrmUserProfileRepository } from '../../infrastructure/repositories/typeorm-user-profile.repository';
import { IAcademicResourceRepository } from '../../application/ports/academic-resource-repository.port';
import { TypeOrmAcademicResourceRepository } from '../../infrastructure/repositories/typeorm-academic-resource.repository';
import { IStudentCalendarRepository } from '../../application/ports/student-calendar-repository.port';
import { TypeOrmStudentCalendarRepository } from '../../infrastructure/repositories/typeorm-student-calendar.repository';
import { IStudentAnnouncementRepository } from '../../application/ports/student-announcement-repository.port';
import { TypeOrmStudentAnnouncementRepository } from '../../infrastructure/repositories/typeorm-student-announcement.repository';
import { IStudentCompanyDirectoryRepository } from '../../application/ports/student-company-directory-repository.port';
import { TypeOrmStudentCompanyDirectoryRepository } from '../../infrastructure/repositories/typeorm-student-company-directory.repository';
import { IStudentInternshipQueryRepository } from '../../application/ports/student-internship-query-repository.port';
import { TypeOrmStudentInternshipQueryRepository } from '../../infrastructure/repositories/typeorm-student-internship-query.repository';
import { IStudentLogbookQueryRepository } from '../../application/ports/student-logbook-query-repository.port';
import { TypeOrmStudentLogbookQueryRepository } from '../../infrastructure/repositories/typeorm-student-logbook-query.repository';
import { IStudentDailyLogMaintenanceRepository } from '../../application/ports/student-daily-log-maintenance-repository.port';
import { TypeOrmStudentDailyLogMaintenanceRepository } from '../../infrastructure/repositories/typeorm-student-daily-log-maintenance.repository';
import { IStudentDashboardQueryRepository } from '../../application/ports/student-dashboard-query-repository.port';
import { TypeOrmStudentDashboardQueryRepository } from '../../infrastructure/repositories/typeorm-student-dashboard-query.repository';
import { IStudentApplicationDocumentRepository } from '../../application/ports/student-application-document-repository.port';
import { TypeOrmStudentApplicationDocumentRepository } from '../../infrastructure/repositories/typeorm-student-application-document.repository';
import { IStudentInternshipWithdrawalRepository } from '../../application/ports/student-internship-withdrawal-repository.port';
import { TypeOrmStudentInternshipWithdrawalRepository } from '../../infrastructure/repositories/typeorm-student-internship-withdrawal.repository';
import { IStudentLogbookSubmissionRepository } from '../../application/ports/student-logbook-submission-repository.port';
import { TypeOrmStudentLogbookSubmissionRepository } from '../../infrastructure/repositories/typeorm-student-logbook-submission.repository';
import { IStudentApplicationDraftRepository } from '../../application/ports/student-application-draft-repository.port';
import { TypeOrmStudentApplicationDraftRepository } from '../../infrastructure/repositories/typeorm-student-application-draft.repository';
import { IStudentInternshipSubmissionQueryRepository } from '../../application/ports/student-internship-submission-query-repository.port';
import { TypeOrmStudentInternshipSubmissionQueryRepository } from '../../infrastructure/repositories/typeorm-student-internship-submission-query.repository';
import { IStudentEmployerLinkQueryRepository } from '../../application/ports/student-employer-link-query-repository.port';
import { TypeOrmStudentEmployerLinkQueryRepository } from '../../infrastructure/repositories/typeorm-student-employer-link-query.repository';
import { IStudentNotificationRepository } from '../../application/ports/student-notification-repository.port';
import { TypeOrmStudentNotificationRepository } from '../../infrastructure/repositories/typeorm-student-notification.repository';
import { IStudentEmployerLinkPersistence } from '../../application/ports/student-employer-link-persistence.port';
import { TypeOrmStudentEmployerLinkPersistence } from '../../infrastructure/repositories/typeorm-student-employer-link-persistence';
import { IStudentInternshipSubmissionPersistence } from '../../application/ports/student-internship-submission-persistence.port';
import { TypeOrmStudentInternshipSubmissionPersistence } from '../../infrastructure/repositories/typeorm-student-internship-submission-persistence';
import { ICompanyRepository } from '../../application/ports/company.repository.port';
import { CompanyRepository } from '../../infrastructure/repositories/company.repository';
import { IDepartmentRepository } from '../../application/ports/department.repository.port';
import { DepartmentRepository } from '../../infrastructure/repositories/department.repository';
import { IDailyLogRepository } from '../../application/ports/daily-log.repository.port';
import { DailyLogRepository } from '../../infrastructure/repositories/daily-log.repository';
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port';
import { EmployerEvaluationRepository } from '../../infrastructure/repositories/employer-evaluation.repository';
import { IEmployerTokenRepository } from '../../application/ports/employer-token.repository.port';
import { EmployerTokenRepository } from '../../infrastructure/repositories/employer-token.repository';
import { IInternshipStatusHistoryRepository } from '../../application/ports/internship-status-history.repository.port';
import { InternshipStatusHistoryRepository } from '../../infrastructure/repositories/internship-status-history.repository';
import { IEmailSender } from '../../application/ports/email-sender.port';
import { OutboxEmailSenderService } from '../../infrastructure/services/outbox-email-sender.service';

import { CompleteInternshipUseCase } from '../../application/use-cases/internship/complete-internship.use-case';
import { IInternshipCompletionPersistence } from '../../application/ports/internship-completion-persistence.port';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { NestApplicationLogger } from '../../infrastructure/services/nest-application-logger.service';
import { TypeOrmInternshipCompletionPersistence } from '../../infrastructure/repositories/typeorm-internship-completion-persistence';
import { GenerateApplicationFormUseCase } from '../../application/use-cases/internship/generate-application-form.use-case';
import { GenerateStajDefteriUseCase } from '../../application/use-cases/daily-log/generate-staj-defteri.use-case';
import { GenerateSicilFisiUseCase } from '../../application/use-cases/internship/generate-sicil-fisi.use-case';
import { GenerateZorunluStajBelgesiUseCase } from '../../application/use-cases/internship/generate-zorunlu-staj-belgesi.use-case';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([
      InternshipEntity,
      DailyLogEntity,
      CompanyEntity,
      UserEntity,
      ApplicationDocumentEntity,
      DocumentTypeEntity,
      AcademicCalendarEntity,
      HolidayEntity,
      AcademicResourceEntity,
      NotificationOutboxEntity,
      EmployerTokenEntity,
      EmployerEvaluationEntity,
      InternshipStatusHistoryEntity,
      AnnouncementEntity,
      DepartmentEntity,
    ]),
  ],
  controllers: [StudentController],
  providers: [
    StudentService,
    StudentResourcesService,
    StudentProfileService,
    StudentNotificationsService,
    StudentCompanyDirectoryService,
    StudentCalendarService,
    StudentAnnouncementsService,
    StudentDashboardService,
    StudentInternshipQueryService,
    StudentLogbookQueryService,
    StudentInternshipWithdrawalService,
    StudentDailyLogMaintenanceService,
    StudentInternshipSubmissionService,
    StudentApplicationDocumentService,
    StudentApplicationDraftService,
    StudentEmployerLinkService,
    StudentLogbookSubmissionService,
    StudentPdfService,
    {
      provide: WorkingDaysCalculator,
      useFactory: () => new WorkingDaysCalculator(),
    },
    {
      provide: CompleteInternshipUseCase,
      useFactory: (
        internships: IInternshipRepository,
        history: IInternshipStatusHistoryRepository,
        tokens: IEmployerTokenRepository,
        companies: ICompanyRepository,
        tokenGenerator: ITokenGenerator,
        emailSender: IEmailSender,
        config: IConfigProvider,
        dates: IDateProvider,
        logger: IApplicationLogger,
        completion: IInternshipCompletionPersistence,
      ) => new CompleteInternshipUseCase(
        internships, history, tokens, companies, tokenGenerator, emailSender, config, dates, logger, completion,
      ),
      inject: [
        IInternshipRepository,
        IInternshipStatusHistoryRepository,
        IEmployerTokenRepository,
        ICompanyRepository,
        ITokenGenerator,
        IEmailSender,
        IConfigProvider,
        IDateProvider,
        IApplicationLogger,
        IInternshipCompletionPersistence,
      ],
    },
    {
      provide: IInternshipCompletionPersistence,
      useClass: TypeOrmInternshipCompletionPersistence,
    },
    {
      provide: GenerateApplicationFormUseCase,
      useFactory: (
        internships: IInternshipRepository,
        users: IUserRepository,
        companies: ICompanyRepository,
        departments: IDepartmentRepository,
        pdfCompiler: IPdfCompiler,
        config: IConfigProvider,
        qrCode: IQrCodeGenerator,
        localFileReader: ILocalFileReader,
        storage: IFileStorage,
      ) => new GenerateApplicationFormUseCase(
        internships, users, companies, departments, pdfCompiler, config, qrCode, localFileReader, storage,
      ),
      inject: [
        IInternshipRepository,
        IUserRepository,
        ICompanyRepository,
        IDepartmentRepository,
        IPdfCompiler,
        IConfigProvider,
        IQrCodeGenerator,
        ILocalFileReader,
        IFileStorage,
      ],
    },
    {
      provide: GenerateStajDefteriUseCase,
      useFactory: (
        dailyLogs: IDailyLogRepository,
        internships: IInternshipRepository,
        users: IUserRepository,
        companies: ICompanyRepository,
        departments: IDepartmentRepository,
        evaluations: IEmployerEvaluationRepository,
        pdfCompiler: IPdfCompiler,
        config: IConfigProvider,
        qrCode: IQrCodeGenerator,
      ) => new GenerateStajDefteriUseCase(
        dailyLogs, internships, users, companies, departments, evaluations, pdfCompiler, config, qrCode,
      ),
      inject: [
        IDailyLogRepository,
        IInternshipRepository,
        IUserRepository,
        ICompanyRepository,
        IDepartmentRepository,
        IEmployerEvaluationRepository,
        IPdfCompiler,
        IConfigProvider,
        IQrCodeGenerator,
      ],
    },
    {
      provide: GenerateSicilFisiUseCase,
      useFactory: (
        internships: IInternshipRepository,
        users: IUserRepository,
        companies: ICompanyRepository,
        departments: IDepartmentRepository,
        evaluations: IEmployerEvaluationRepository,
        pdfCompiler: IPdfCompiler,
        config: IConfigProvider,
        qrCode: IQrCodeGenerator,
      ) => new GenerateSicilFisiUseCase(
        internships, users, companies, departments, evaluations, pdfCompiler, config, qrCode,
      ),
      inject: [
        IInternshipRepository,
        IUserRepository,
        ICompanyRepository,
        IDepartmentRepository,
        IEmployerEvaluationRepository,
        IPdfCompiler,
        IConfigProvider,
        IQrCodeGenerator,
      ],
    },
    {
      provide: GenerateZorunluStajBelgesiUseCase,
      useFactory: (
        users: IUserRepository,
        departments: IDepartmentRepository,
        pdfCompiler: IPdfCompiler,
        dates: IDateProvider,
        config: IConfigProvider,
        qrCode: IQrCodeGenerator,
      ) => new GenerateZorunluStajBelgesiUseCase(users, departments, pdfCompiler, dates, config, qrCode),
      inject: [IUserRepository, IDepartmentRepository, IPdfCompiler, IDateProvider, IConfigProvider, IQrCodeGenerator],
    },
    { provide: IQrCodeGenerator, useClass: QrCodeService },
    { provide: ILocalFileReader, useClass: NodeLocalFileReader },
    { provide: IFileStorage, useClass: MinioFileStorageService },
    { provide: ITokenGenerator, useClass: CryptoTokenGeneratorService },
    { provide: IDateProvider, useClass: SystemDateProvider },
    { provide: IConfigProvider, useClass: EnvConfigProvider },
    { provide: IApplicationLogger, useClass: NestApplicationLogger },
    { provide: IPdfCompiler, useClass: TypstCompilerService },
    { provide: IInternshipRepository, useClass: InternshipRepository },
    { provide: IUserRepository, useClass: UserRepository },
    { provide: IUserProfileRepository, useClass: TypeOrmUserProfileRepository },
    { provide: IAcademicResourceRepository, useClass: TypeOrmAcademicResourceRepository },
    { provide: IStudentCalendarRepository, useClass: TypeOrmStudentCalendarRepository },
    { provide: IStudentAnnouncementRepository, useClass: TypeOrmStudentAnnouncementRepository },
    {
      provide: IStudentCompanyDirectoryRepository,
      useClass: TypeOrmStudentCompanyDirectoryRepository,
    },
    {
      provide: IStudentInternshipQueryRepository,
      useClass: TypeOrmStudentInternshipQueryRepository,
    },
    { provide: IStudentLogbookQueryRepository, useClass: TypeOrmStudentLogbookQueryRepository },
    {
      provide: IStudentDailyLogMaintenanceRepository,
      useClass: TypeOrmStudentDailyLogMaintenanceRepository,
    },
    {
      provide: IStudentDashboardQueryRepository,
      useClass: TypeOrmStudentDashboardQueryRepository,
    },
    {
      provide: IStudentApplicationDocumentRepository,
      useClass: TypeOrmStudentApplicationDocumentRepository,
    },
    {
      provide: IStudentInternshipWithdrawalRepository,
      useClass: TypeOrmStudentInternshipWithdrawalRepository,
    },
    {
      provide: IStudentLogbookSubmissionRepository,
      useClass: TypeOrmStudentLogbookSubmissionRepository,
    },
    {
      provide: IStudentApplicationDraftRepository,
      useClass: TypeOrmStudentApplicationDraftRepository,
    },
    {
      provide: IStudentInternshipSubmissionQueryRepository,
      useClass: TypeOrmStudentInternshipSubmissionQueryRepository,
    },
    {
      provide: IStudentEmployerLinkQueryRepository,
      useClass: TypeOrmStudentEmployerLinkQueryRepository,
    },
    {
      provide: IStudentNotificationRepository,
      useClass: TypeOrmStudentNotificationRepository,
    },
    {
      provide: IStudentEmployerLinkPersistence,
      useClass: TypeOrmStudentEmployerLinkPersistence,
    },
    {
      provide: IStudentInternshipSubmissionPersistence,
      useClass: TypeOrmStudentInternshipSubmissionPersistence,
    },
    { provide: ICompanyRepository, useClass: CompanyRepository },
    { provide: IDepartmentRepository, useClass: DepartmentRepository },
    { provide: IDailyLogRepository, useClass: DailyLogRepository },
    { provide: IEmployerEvaluationRepository, useClass: EmployerEvaluationRepository },
    { provide: IEmployerTokenRepository, useClass: EmployerTokenRepository },
    { provide: IInternshipStatusHistoryRepository, useClass: InternshipStatusHistoryRepository },
    { provide: IEmailSender, useClass: OutboxEmailSenderService },
  ],
  exports: [StudentService],
})
export class StudentModule {}
