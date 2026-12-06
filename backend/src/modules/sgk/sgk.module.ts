import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { InternshipModule } from '../internship/internship.module';
import { SgkController } from './sgk.controller';
import { SgkStatusHistoryEntity } from '../../infrastructure/database/entities/sgk-status-history.entity';
import { SgkStatusHistoryRepository } from '../../infrastructure/repositories/sgk-status-history.repository';
import { ISgkTrackingRepository } from '../../application/ports/sgk-tracking.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { IInternshipStatusHistoryRepository } from '../../application/ports/internship-status-history.repository.port';
import { ISgkStatusHistoryRepository } from '../../application/ports/sgk-status-history.repository.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { StorageModule } from '../../infrastructure/storage/storage.module';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { CreateSgkRecordUseCase } from '../../application/use-cases/sgk/create-sgk-record.use-case';
import { ListSgkRecordsUseCase } from '../../application/use-cases/sgk/list-sgk-records.use-case';
import { UploadSgkDocumentUseCase } from '../../application/use-cases/sgk/upload-sgk-document.use-case';
import { UpdateSgkStatusUseCase } from '../../application/use-cases/sgk/update-sgk-status.use-case';
import { ISgkStatusPersistence } from '../../application/ports/sgk-status-persistence.port';
import { TypeOrmSgkStatusPersistence } from '../../infrastructure/repositories/typeorm-sgk-status-persistence';
import { ISgkDocumentUploadPersistence } from '../../application/ports/sgk-document-upload-persistence.port';
import { TypeOrmSgkDocumentUploadPersistence } from '../../infrastructure/repositories/typeorm-sgk-document-upload-persistence';
import { IUnitOfWork } from '../../application/ports/unit-of-work.port';
import { GetSgkHistoryUseCase } from '../../application/use-cases/sgk/get-sgk-history.use-case';
import { TransitionToOngoingUseCase } from '../../application/use-cases/sgk/transition-to-ongoing.use-case';
import { DownloadSgkDocumentUseCase } from '../../application/use-cases/sgk/download-sgk-document.use-case';
import { ExportSgkRecordsUseCase } from '../../application/use-cases/sgk/export-sgk-records.use-case';
import { ActivateDueInternshipsUseCase } from '../../application/use-cases/sgk/activate-due-internships.use-case';
import { IDueInternshipActivationRepository } from '../../application/ports/due-internship-activation-repository.port';
import { TypeOrmDueInternshipActivationRepository } from '../../infrastructure/repositories/typeorm-due-internship-activation.repository';
import { SgkSchedulerService } from './sgk-scheduler.service';
import { ISgkRecordsWorkbookExporter } from '../../application/ports/sgk-records-workbook-exporter.port';
import { ExcelJsSgkRecordsWorkbookExporter } from '../../infrastructure/services/exceljs-sgk-records-workbook-exporter.service';
import { RolesGuard } from '../user/guards/roles.guard';

import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';

@Module({
  imports: [
    AuthModule,
    InternshipModule,
    StorageModule,
    TypeOrmModule.forFeature([
      SgkStatusHistoryEntity,
      InternshipEntity,
      InternshipStatusHistoryEntity,
    ]),
  ],
  controllers: [SgkController],
  providers: [
    {
      provide: ISgkStatusHistoryRepository,
      useClass: SgkStatusHistoryRepository,
    },
    { provide: ISgkStatusPersistence, useClass: TypeOrmSgkStatusPersistence },
    { provide: ISgkDocumentUploadPersistence, useClass: TypeOrmSgkDocumentUploadPersistence },
    { provide: ISgkRecordsWorkbookExporter, useClass: ExcelJsSgkRecordsWorkbookExporter },
    { provide: IDueInternshipActivationRepository, useClass: TypeOrmDueInternshipActivationRepository },
    {
      provide: ActivateDueInternshipsUseCase,
      useFactory: (
        activationRepository: IDueInternshipActivationRepository,
        dateProvider: IDateProvider,
      ) => new ActivateDueInternshipsUseCase(activationRepository, dateProvider),
      inject: [IDueInternshipActivationRepository, IDateProvider],
    },
    SgkSchedulerService,
    {
      provide: CreateSgkRecordUseCase,
      useFactory: (
        trackingRepository: ISgkTrackingRepository,
        internshipRepository: IInternshipRepository,
        dateProvider: IDateProvider,
      ) => new CreateSgkRecordUseCase(trackingRepository, internshipRepository, dateProvider),
      inject: [ISgkTrackingRepository, IInternshipRepository, IDateProvider],
    },
    {
      provide: ListSgkRecordsUseCase,
      useFactory: (repository: ISgkTrackingRepository) => new ListSgkRecordsUseCase(repository),
      inject: [ISgkTrackingRepository],
    },
    {
      provide: UploadSgkDocumentUseCase,
      useFactory: (
        trackingRepository: ISgkTrackingRepository,
        historyRepository: ISgkStatusHistoryRepository,
        internshipRepository: IInternshipRepository,
        fileStorage: IFileStorage,
        dateProvider: IDateProvider,
        documentUploadPersistence: ISgkDocumentUploadPersistence,
      ) => new UploadSgkDocumentUseCase(
        trackingRepository,
        historyRepository,
        internshipRepository,
        fileStorage,
        dateProvider,
        documentUploadPersistence,
      ),
      inject: [
        ISgkTrackingRepository,
        ISgkStatusHistoryRepository,
        IInternshipRepository,
        IFileStorage,
        IDateProvider,
        ISgkDocumentUploadPersistence,
      ],
    },
    {
      provide: UpdateSgkStatusUseCase,
      useFactory: (
        trackingRepository: ISgkTrackingRepository,
        internshipRepository: IInternshipRepository,
        dateProvider: IDateProvider,
        statusPersistence: ISgkStatusPersistence,
      ) => new UpdateSgkStatusUseCase(
        trackingRepository,
        internshipRepository,
        dateProvider,
        statusPersistence,
      ),
      inject: [
        ISgkTrackingRepository,
        IInternshipRepository,
        IDateProvider,
        ISgkStatusPersistence,
      ],
    },
    {
      provide: GetSgkHistoryUseCase,
      useFactory: (
        trackingRepository: ISgkTrackingRepository,
        historyRepository: ISgkStatusHistoryRepository,
        internshipRepository: IInternshipRepository,
      ) => new GetSgkHistoryUseCase(trackingRepository, historyRepository, internshipRepository),
      inject: [ISgkTrackingRepository, ISgkStatusHistoryRepository, IInternshipRepository],
    },
    {
      provide: TransitionToOngoingUseCase,
      useFactory: (unitOfWork: IUnitOfWork, dateProvider: IDateProvider) =>
        new TransitionToOngoingUseCase(unitOfWork, dateProvider),
      inject: [IUnitOfWork, IDateProvider],
    },
    {
      provide: DownloadSgkDocumentUseCase,
      useFactory: (
        trackingRepository: ISgkTrackingRepository,
        internshipRepository: IInternshipRepository,
        fileStorage: IFileStorage,
      ) => new DownloadSgkDocumentUseCase(trackingRepository, internshipRepository, fileStorage),
      inject: [ISgkTrackingRepository, IInternshipRepository, IFileStorage],
    },
    {
      provide: ExportSgkRecordsUseCase,
      useFactory: (
        repository: ISgkTrackingRepository,
        workbookExporter: ISgkRecordsWorkbookExporter,
      ) => new ExportSgkRecordsUseCase(repository, workbookExporter),
      inject: [ISgkTrackingRepository, ISgkRecordsWorkbookExporter],
    },
    RolesGuard,
  ],
  exports: [ISgkStatusHistoryRepository, ActivateDueInternshipsUseCase],
})
export class SgkModule {}
