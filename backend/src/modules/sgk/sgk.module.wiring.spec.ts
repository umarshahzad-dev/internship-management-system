import { MODULE_METADATA } from '@nestjs/common/constants'
import type { Provider } from '@nestjs/common'
import { getRepositoryToken } from '@nestjs/typeorm'
import { Test } from '@nestjs/testing'
import { DataSource } from 'typeorm'
import { describe, expect, it } from 'vitest'
import { IDateProvider } from '../../application/ports/date-provider.port'
import { IFileStorage } from '../../application/ports/file-storage.port'
import { IInternshipRepository } from '../../application/ports/internship.repository.port'
import { IInternshipStatusHistoryRepository } from '../../application/ports/internship-status-history.repository.port'
import { IUnitOfWork } from '../../application/ports/unit-of-work.port'
import { ISgkDocumentUploadPersistence } from '../../application/ports/sgk-document-upload-persistence.port'
import { ISgkRecordsWorkbookExporter } from '../../application/ports/sgk-records-workbook-exporter.port'
import { ISgkStatusHistoryRepository } from '../../application/ports/sgk-status-history.repository.port'
import { ISgkStatusPersistence } from '../../application/ports/sgk-status-persistence.port'
import { ISgkTrackingRepository } from '../../application/ports/sgk-tracking.repository.port'
import { CreateSgkRecordUseCase } from '../../application/use-cases/sgk/create-sgk-record.use-case'
import { DownloadSgkDocumentUseCase } from '../../application/use-cases/sgk/download-sgk-document.use-case'
import { ExportSgkRecordsUseCase } from '../../application/use-cases/sgk/export-sgk-records.use-case'
import { GetSgkHistoryUseCase } from '../../application/use-cases/sgk/get-sgk-history.use-case'
import { ListSgkRecordsUseCase } from '../../application/use-cases/sgk/list-sgk-records.use-case'
import { TransitionToOngoingUseCase } from '../../application/use-cases/sgk/transition-to-ongoing.use-case'
import { UpdateSgkStatusUseCase } from '../../application/use-cases/sgk/update-sgk-status.use-case'
import { UploadSgkDocumentUseCase } from '../../application/use-cases/sgk/upload-sgk-document.use-case'
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity'
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity'
import { SgkStatusHistoryEntity } from '../../infrastructure/database/entities/sgk-status-history.entity'
import { SgkStatusHistoryRepository } from '../../infrastructure/repositories/sgk-status-history.repository'
import { TypeOrmSgkStatusPersistence } from '../../infrastructure/repositories/typeorm-sgk-status-persistence'
import { ExcelJsSgkRecordsWorkbookExporter } from '../../infrastructure/services/exceljs-sgk-records-workbook-exporter.service'
import { LocalFileStorageService } from '../../infrastructure/services/local-file-storage.service'
import { PlatformModule } from '../../infrastructure/platform/platform.module'
import { StorageModule } from '../../infrastructure/storage/storage.module'
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service'
import { RolesGuard } from '../user/guards/roles.guard'
import { SgkModule } from './sgk.module'

describe('SgkModule provider wiring', () => {
  it('resolves SGK adapters, status persistence, export, and use cases', async () => {
    const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, SgkModule) as unknown[]
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, SgkModule) as Provider[]
    const sgkTrackingRepository = {}
    const testingModule = await Test.createTestingModule({
      imports: [PlatformModule, StorageModule],
      providers: [
        ...providers.filter((provider) => provider !== RolesGuard),
        { provide: ISgkTrackingRepository, useValue: sgkTrackingRepository },
        { provide: getRepositoryToken(SgkStatusHistoryEntity), useValue: {} },
        { provide: getRepositoryToken(InternshipEntity), useValue: {} },
        { provide: getRepositoryToken(InternshipStatusHistoryEntity), useValue: {} },
        { provide: IInternshipRepository, useValue: {} },
        { provide: IInternshipStatusHistoryRepository, useValue: {} },
        { provide: IUnitOfWork, useValue: {} },
        { provide: DataSource, useValue: {} },
      ],
    }).compile()

    expect(imports).toContain(StorageModule)
    expect(testingModule.get(ISgkTrackingRepository)).toBe(sgkTrackingRepository)
    expect(testingModule.get(ISgkStatusHistoryRepository)).toBeInstanceOf(
      SgkStatusHistoryRepository,
    )
    expect(testingModule.get(ISgkStatusPersistence)).toBeInstanceOf(TypeOrmSgkStatusPersistence)
    expect(testingModule.get(ISgkDocumentUploadPersistence)).toBeDefined()
    expect(testingModule.get(IFileStorage)).toBeInstanceOf(LocalFileStorageService)
    expect(testingModule.get(IDateProvider)).toBeInstanceOf(SystemDateProvider)
    expect(testingModule.get(ISgkRecordsWorkbookExporter)).toBeInstanceOf(
      ExcelJsSgkRecordsWorkbookExporter,
    )
    expect(testingModule.get(CreateSgkRecordUseCase)).toBeInstanceOf(CreateSgkRecordUseCase)
    expect(testingModule.get(ListSgkRecordsUseCase)).toBeInstanceOf(ListSgkRecordsUseCase)
    expect(testingModule.get(UploadSgkDocumentUseCase)).toBeInstanceOf(UploadSgkDocumentUseCase)
    expect(testingModule.get(UpdateSgkStatusUseCase)).toBeInstanceOf(UpdateSgkStatusUseCase)
    expect(testingModule.get(GetSgkHistoryUseCase)).toBeInstanceOf(GetSgkHistoryUseCase)
    expect(testingModule.get(TransitionToOngoingUseCase)).toBeInstanceOf(
      TransitionToOngoingUseCase,
    )
    expect(testingModule.get(DownloadSgkDocumentUseCase)).toBeInstanceOf(
      DownloadSgkDocumentUseCase,
    )
    expect(testingModule.get(ExportSgkRecordsUseCase)).toBeInstanceOf(ExportSgkRecordsUseCase)

    await testingModule.close()
  })
})
