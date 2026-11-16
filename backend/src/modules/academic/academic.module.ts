import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { AcademicController } from './academic.controller';
import { AcademicArchiveController } from './academic-archive.controller';
import { AcademicEvaluationsController } from './academic-evaluations.controller';
import { AcademicApplicationsController } from './academic-applications.controller';
import { AcademicDocumentsController } from './academic-documents.controller';
import { StudentResourceController } from './student-resource.controller';
import { AcademicService } from './academic.service';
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
import { ACADEMIC_ARCHIVE_WORKBOOK_GENERATOR } from '../../application/ports/academic-archive-workbook-generator.port';
import { ExcelJsAcademicArchiveWorkbookGenerator } from '../../infrastructure/services/exceljs-academic-archive-workbook-generator';
import { ZIP_ARCHIVE_FACTORY } from '../../application/ports/zip-archive-factory.port';
import { ArchiverZipArchiveFactory } from '../../infrastructure/services/archiver-zip-archive-factory';
import { IAcademicDocumentTypeRepository } from '../../application/ports/academic-document-type-repository.port';
import { TypeOrmAcademicDocumentTypeRepository } from '../../infrastructure/repositories/typeorm-academic-document-type.repository';
import { IAcademicResourceRepository } from '../../application/ports/academic-resource-repository.port';
import { TypeOrmAcademicResourceRepository } from '../../infrastructure/repositories/typeorm-academic-resource.repository';
import { IAcademicStudentHistoryRepository } from '../../application/ports/academic-student-history-repository.port';
import { TypeOrmAcademicStudentHistoryRepository } from '../../infrastructure/repositories/typeorm-academic-student-history.repository';
import { IAcademicEvaluationQueryRepository } from '../../application/ports/academic-evaluation-query-repository.port';
import { TypeOrmAcademicEvaluationQueryRepository } from '../../infrastructure/repositories/typeorm-academic-evaluation-query.repository';
import { IAcademicEvaluationReviewQueryRepository } from '../../application/ports/academic-evaluation-review-query-repository.port';
import { TypeOrmAcademicEvaluationReviewQueryRepository } from '../../infrastructure/repositories/typeorm-academic-evaluation-review-query.repository';
import { IAcademicEvaluationReviewPersistence } from '../../application/ports/academic-evaluation-review-persistence.port';
import { TypeOrmAcademicEvaluationReviewPersistence } from '../../infrastructure/repositories/typeorm-academic-evaluation-review-persistence';
import { IAcademicManualEvaluationQueryRepository } from '../../application/ports/academic-manual-evaluation-query-repository.port';
import { TypeOrmAcademicManualEvaluationQueryRepository } from '../../infrastructure/repositories/typeorm-academic-manual-evaluation-query.repository';
import { IAcademicManualEvaluationPersistence } from '../../application/ports/academic-manual-evaluation-persistence.port';
import { TypeOrmAcademicManualEvaluationPersistence } from '../../infrastructure/repositories/typeorm-academic-manual-evaluation-persistence';
import { IAcademicApplicationReviewQueryRepository } from '../../application/ports/academic-application-review-query-repository.port';
import { TypeOrmAcademicApplicationReviewQueryRepository } from '../../infrastructure/repositories/typeorm-academic-application-review-query.repository';
import { IAcademicApplicationReviewPersistence } from '../../application/ports/academic-application-review-persistence.port';
import { TypeOrmAcademicApplicationReviewPersistence } from '../../infrastructure/repositories/typeorm-academic-application-review-persistence';
import { IAcademicEmployerLinkQueryRepository } from '../../application/ports/academic-employer-link-query-repository.port';
import { TypeOrmAcademicEmployerLinkQueryRepository } from '../../infrastructure/repositories/typeorm-academic-employer-link-query.repository';
import { IAcademicEmployerLinkPersistence } from '../../application/ports/academic-employer-link-persistence.port';
import { TypeOrmAcademicEmployerLinkPersistence } from '../../infrastructure/repositories/typeorm-academic-employer-link-persistence';
import { IAcademicApplicationQueryRepository } from '../../application/ports/academic-application-query-repository.port';
import { TypeOrmAcademicApplicationQueryRepository } from '../../infrastructure/repositories/typeorm-academic-application-query.repository';
import { IAcademicArchiveZipQueryRepository } from '../../application/ports/academic-archive-zip-query-repository.port';
import { TypeOrmAcademicArchiveZipQueryRepository } from '../../infrastructure/repositories/typeorm-academic-archive-zip-query.repository';
import { IUserProfileRepository } from '../../application/ports/user-profile-repository.port';
import { TypeOrmUserProfileRepository } from '../../infrastructure/repositories/typeorm-user-profile.repository';
import { IAcademicRepository } from '../../application/ports/academic.repository.port';
import { AcademicRepository } from '../../infrastructure/repositories/academic.repository';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { MinioFileStorageService } from '../../infrastructure/services/minio-file-storage.service';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { EnvConfigProvider } from '../../infrastructure/services/env-config-provider.service';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service';
import { RolesGuard } from '../user/guards/roles.guard';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity';
import { DocumentTypeEntity } from '../../infrastructure/database/entities/document-type.entity';
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity';
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../../infrastructure/database/entities/employer-token.entity';
import { AcademicResourceEntity } from '../../infrastructure/database/entities/academic-resource.entity';
import { AuditLogEntity } from '../../infrastructure/database/entities/audit-log.entity';
import { NotificationOutboxEntity } from '../../infrastructure/database/entities/notification-outbox.entity';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';
import { CompanyEntity } from '../../infrastructure/database/entities/company.entity';
import { SgkTrackingEntity } from '../../infrastructure/database/entities/sgk-tracking.entity';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([
      InternshipEntity,
      InternshipStatusHistoryEntity,
      ApplicationDocumentEntity,
      DocumentTypeEntity,
      DailyLogEntity,
      EmployerEvaluationEntity,
      EmployerTokenEntity,
      AcademicResourceEntity,
      AuditLogEntity,
      NotificationOutboxEntity,
      UserEntity,
      CompanyEntity,
      SgkTrackingEntity,
    ]),
  ],
  controllers: [
    AcademicController,
    AcademicArchiveController,
    AcademicEvaluationsController,
    AcademicApplicationsController,
    AcademicDocumentsController,
    StudentResourceController,
  ],
  providers: [
    AcademicService,
    AcademicDocumentTypesService,
    AcademicResourcesService,
    AcademicProfileService,
    AcademicStudentHistoryService,
    AcademicApplicationReviewService,
    AcademicEvaluationReviewService,
    AcademicApplicationQueryService,
    AcademicEvaluationQueryService,
    AcademicManualEvaluationService,
    AcademicEmployerLinkService,
    AcademicArchiveExcelService,
    AcademicArchiveZipService,
    {
      provide: ACADEMIC_ARCHIVE_WORKBOOK_GENERATOR,
      useClass: ExcelJsAcademicArchiveWorkbookGenerator,
    },
    { provide: ZIP_ARCHIVE_FACTORY, useClass: ArchiverZipArchiveFactory },
    {
      provide: IAcademicDocumentTypeRepository,
      useClass: TypeOrmAcademicDocumentTypeRepository,
    },
    { provide: IAcademicResourceRepository, useClass: TypeOrmAcademicResourceRepository },
    {
      provide: IAcademicEvaluationQueryRepository,
      useClass: TypeOrmAcademicEvaluationQueryRepository,
    },
    {
      provide: IAcademicEvaluationReviewQueryRepository,
      useClass: TypeOrmAcademicEvaluationReviewQueryRepository,
    },
    {
      provide: IAcademicEvaluationReviewPersistence,
      useClass: TypeOrmAcademicEvaluationReviewPersistence,
    },
    {
      provide: IAcademicManualEvaluationQueryRepository,
      useClass: TypeOrmAcademicManualEvaluationQueryRepository,
    },
    {
      provide: IAcademicManualEvaluationPersistence,
      useClass: TypeOrmAcademicManualEvaluationPersistence,
    },
    {
      provide: IAcademicApplicationReviewQueryRepository,
      useClass: TypeOrmAcademicApplicationReviewQueryRepository,
    },
    {
      provide: IAcademicApplicationReviewPersistence,
      useClass: TypeOrmAcademicApplicationReviewPersistence,
    },
    {
      provide: IAcademicEmployerLinkQueryRepository,
      useClass: TypeOrmAcademicEmployerLinkQueryRepository,
    },
    {
      provide: IAcademicEmployerLinkPersistence,
      useClass: TypeOrmAcademicEmployerLinkPersistence,
    },
    {
      provide: IAcademicApplicationQueryRepository,
      useClass: TypeOrmAcademicApplicationQueryRepository,
    },
    {
      provide: IAcademicArchiveZipQueryRepository,
      useClass: TypeOrmAcademicArchiveZipQueryRepository,
    },
    {
      provide: IAcademicStudentHistoryRepository,
      useClass: TypeOrmAcademicStudentHistoryRepository,
    },
    { provide: IUserProfileRepository, useClass: TypeOrmUserProfileRepository },
    { provide: IAcademicRepository, useClass: AcademicRepository },
    { provide: IFileStorage, useClass: MinioFileStorageService },
    { provide: IConfigProvider, useClass: EnvConfigProvider },
    { provide: IDateProvider, useClass: SystemDateProvider },
    RolesGuard,
  ],
  exports: [AcademicService, IAcademicRepository],
})
export class AcademicModule {}
