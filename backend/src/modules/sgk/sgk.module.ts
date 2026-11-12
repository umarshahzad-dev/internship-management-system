import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { InternshipModule } from '../internship/internship.module';
import { SgkController } from './sgk.controller';
import { SgkTrackingEntity } from '../../infrastructure/database/entities/sgk-tracking.entity';
import { SgkStatusHistoryEntity } from '../../infrastructure/database/entities/sgk-status-history.entity';
import { SgkTrackingRepository } from '../../infrastructure/repositories/sgk-tracking.repository';
import { SgkStatusHistoryRepository } from '../../infrastructure/repositories/sgk-status-history.repository';
import { ISgkTrackingRepository } from '../../application/ports/sgk-tracking.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { IInternshipStatusHistoryRepository } from '../../application/ports/internship-status-history.repository.port';
import { ISgkStatusHistoryRepository } from '../../application/ports/sgk-status-history.repository.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { LocalFileStorageService } from '../../infrastructure/services/local-file-storage.service';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service';
import { CreateSgkRecordUseCase } from '../../application/use-cases/sgk/create-sgk-record.use-case';
import { ListSgkRecordsUseCase } from '../../application/use-cases/sgk/list-sgk-records.use-case';
import { UploadSgkDocumentUseCase } from '../../application/use-cases/sgk/upload-sgk-document.use-case';
import { UpdateSgkStatusUseCase } from '../../application/use-cases/sgk/update-sgk-status.use-case';
import { ISgkStatusPersistence } from '../../application/ports/sgk-status-persistence.port';
import { TypeOrmSgkStatusPersistence } from '../../infrastructure/repositories/typeorm-sgk-status-persistence';
import { GetSgkHistoryUseCase } from '../../application/use-cases/sgk/get-sgk-history.use-case';
import { TransitionToOngoingUseCase } from '../../application/use-cases/sgk/transition-to-ongoing.use-case';
import { DownloadSgkDocumentUseCase } from '../../application/use-cases/sgk/download-sgk-document.use-case';
import { ExportSgkRecordsUseCase } from '../../application/use-cases/sgk/export-sgk-records.use-case';
import { ISgkRecordsWorkbookExporter } from '../../application/ports/sgk-records-workbook-exporter.port';
import { ExcelJsSgkRecordsWorkbookExporter } from '../../infrastructure/services/exceljs-sgk-records-workbook-exporter.service';
import { RolesGuard } from '../user/guards/roles.guard';

import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';

@Module({
  imports: [
    AuthModule,
    InternshipModule,
    TypeOrmModule.forFeature([
      SgkTrackingEntity,
      SgkStatusHistoryEntity,
      InternshipEntity,
      InternshipStatusHistoryEntity,
    ]),
  ],
  controllers: [SgkController],
  providers: [
    { provide: ISgkTrackingRepository, useClass: SgkTrackingRepository },
    {
      provide: ISgkStatusHistoryRepository,
      useClass: SgkStatusHistoryRepository,
    },
    { provide: IFileStorage, useClass: LocalFileStorageService },
    { provide: IDateProvider, useClass: SystemDateProvider },
    { provide: ISgkStatusPersistence, useClass: TypeOrmSgkStatusPersistence },
    { provide: ISgkRecordsWorkbookExporter, useClass: ExcelJsSgkRecordsWorkbookExporter },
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
      ) => new UploadSgkDocumentUseCase(
        trackingRepository,
        historyRepository,
        internshipRepository,
        fileStorage,
        dateProvider,
      ),
      inject: [
        ISgkTrackingRepository,
        ISgkStatusHistoryRepository,
        IInternshipRepository,
        IFileStorage,
        IDateProvider,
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
      useFactory: (
        internshipRepository: IInternshipRepository,
        historyRepository: IInternshipStatusHistoryRepository,
        trackingRepository: ISgkTrackingRepository,
        dateProvider: IDateProvider,
      ) => new TransitionToOngoingUseCase(
        internshipRepository,
        historyRepository,
        trackingRepository,
        dateProvider,
      ),
      inject: [
        IInternshipRepository,
        IInternshipStatusHistoryRepository,
        ISgkTrackingRepository,
        IDateProvider,
      ],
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
  exports: [ISgkTrackingRepository, ISgkStatusHistoryRepository],
})
export class SgkModule {}
