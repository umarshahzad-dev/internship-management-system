import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AcademicOverviewQueryUseCase } from '../../application/use-cases/academic/academic-overview-query.use-case';
import { ReviewInternshipEvaluationUseCase } from '../../application/use-cases/internship/review-internship-evaluation.use-case';
import { AuthModule } from '../auth/auth.module';
import { EmployerEvaluationModule } from '../employer-evaluation/employer-evaluation.module';
import { InternshipModule } from '../internship/internship.module';
import { AcademicController } from './academic.controller';
import { AcademicArchiveController } from './academic-archive.controller';
import { AcademicEvaluationsController } from './academic-evaluations.controller';
import { AcademicApplicationsController } from './academic-applications.controller';
import { AcademicDocumentsController } from './academic-documents.controller';
import { StudentResourceController } from './student-resource.controller';
import { AcademicDocumentTypesService } from './academic-document-types.service';
import { AcademicResourcesService } from './academic-resources.service';
import { AcademicProfileService } from './academic-profile.service';
import { AcademicStudentHistoryService } from './academic-student-history.service';
import { AcademicApplicationQueryService } from './academic-application-query.service';
import { AcademicEvaluationQueryService } from './academic-evaluation-query.service';
import { AcademicManualEvaluationService } from './academic-manual-evaluation.service';
import { AcademicEmployerLinkService } from './academic-employer-link.service';
import { AcademicArchiveExcelService } from './academic-archive-excel.service';
import { AcademicArchiveZipService } from './academic-archive-zip.service';
import { IAcademicArchiveWorkbookGenerator } from '../../application/ports/academic-archive-workbook-generator.port';
import { ExcelJsAcademicArchiveWorkbookGenerator } from '../../infrastructure/services/exceljs-academic-archive-workbook-generator';
import { IZipArchiveFactory } from '../../application/ports/zip-archive-factory.port';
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
import { IAcademicApplicationQueryRepository } from '../../application/ports/academic-application-query-repository.port';
import { TypeOrmAcademicApplicationQueryRepository } from '../../infrastructure/repositories/typeorm-academic-application-query.repository';
import { IAcademicArchiveZipQueryRepository } from '../../application/ports/academic-archive-zip-query-repository.port';
import { TypeOrmAcademicArchiveZipQueryRepository } from '../../infrastructure/repositories/typeorm-academic-archive-zip-query.repository';
import { IUserProfileRepository } from '../../application/ports/user-profile-repository.port';
import { TypeOrmUserProfileRepository } from '../../infrastructure/repositories/typeorm-user-profile.repository';
import { IAcademicRepository } from '../../application/ports/academic.repository.port';
import { AcademicRepository } from '../../infrastructure/repositories/academic.repository';
import { StorageModule } from '../../infrastructure/storage/storage.module';
import { IDateProvider } from '../../application/ports/date-provider.port';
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
import { FinalGradeEntity } from '../../infrastructure/database/entities/final-grade.entity';

@Module({
  imports: [
    AuthModule,
    InternshipModule,
    EmployerEvaluationModule,
    StorageModule,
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
      FinalGradeEntity,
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
    AcademicDocumentTypesService,
    AcademicResourcesService,
    AcademicProfileService,
    AcademicStudentHistoryService,
    AcademicApplicationQueryService,
    AcademicEvaluationQueryService,
    AcademicManualEvaluationService,
    AcademicEmployerLinkService,
    AcademicArchiveExcelService,
    AcademicArchiveZipService,
    {
      provide: AcademicOverviewQueryUseCase,
      useFactory: (academicRepository: IAcademicRepository) =>
        new AcademicOverviewQueryUseCase(academicRepository),
      inject: [IAcademicRepository],
    },
    {
      provide: ReviewInternshipEvaluationUseCase,
      useFactory: (
        queryRepository: IAcademicEvaluationReviewQueryRepository,
        persistence: IAcademicEvaluationReviewPersistence,
        dateProvider: IDateProvider,
      ) =>
        new ReviewInternshipEvaluationUseCase(
          queryRepository,
          persistence,
          dateProvider,
        ),
      inject: [
        IAcademicEvaluationReviewQueryRepository,
        IAcademicEvaluationReviewPersistence,
        IDateProvider,
      ],
    },
    {
      provide: IAcademicArchiveWorkbookGenerator,
      useClass: ExcelJsAcademicArchiveWorkbookGenerator,
    },
    { provide: IZipArchiveFactory, useClass: ArchiverZipArchiveFactory },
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
    RolesGuard,
  ],
  exports: [IAcademicRepository],
})
export class AcademicModule {}
