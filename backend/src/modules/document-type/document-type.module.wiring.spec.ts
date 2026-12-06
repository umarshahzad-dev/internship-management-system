import { MODULE_METADATA } from '@nestjs/common/constants'
import type { Provider } from '@nestjs/common'
import { getRepositoryToken } from '@nestjs/typeorm'
import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { IDateProvider } from '../../application/ports/date-provider.port'
import { IFileStorage } from '../../application/ports/file-storage.port'
import { IDocumentTypeRepository } from '../../application/ports/document-type.repository.port'
import { CreateDocumentTypeUseCase } from '../../application/use-cases/document-type/create-document-type.use-case'
import { DeleteDocumentTypeUseCase } from '../../application/use-cases/document-type/delete-document-type.use-case'
import { DownloadTemplateUseCase } from '../../application/use-cases/document-type/download-template.use-case'
import { ListDocumentTypesUseCase } from '../../application/use-cases/document-type/list-document-types.use-case'
import { UpdateDocumentTypeUseCase } from '../../application/use-cases/document-type/update-document-type.use-case'
import { UploadTemplateUseCase } from '../../application/use-cases/document-type/upload-template.use-case'
import { DocumentTypeEntity } from '../../infrastructure/database/entities/document-type.entity'
import { DocumentTypeRepository } from '../../infrastructure/repositories/document-type.repository'
import { LocalFileStorageService } from '../../infrastructure/services/local-file-storage.service'
import { PlatformModule } from '../../infrastructure/platform/platform.module'
import { StorageModule } from '../../infrastructure/storage/storage.module'
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service'
import { RolesGuard } from '../user/guards/roles.guard'
import { DocumentTypeModule } from './document-type.module'

describe('DocumentTypeModule provider wiring', () => {
  it('resolves document storage, repository, date, and application use cases', async () => {
    const imports = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      DocumentTypeModule,
    ) as unknown[]
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      DocumentTypeModule,
    ) as Provider[]
    const testingModule = await Test.createTestingModule({
      imports: [PlatformModule, StorageModule],
      providers: [
        ...providers.filter((provider) => provider !== RolesGuard),
        { provide: getRepositoryToken(DocumentTypeEntity), useValue: {} },
      ],
    }).compile()

    expect(imports).toContain(StorageModule)

    expect(testingModule.get(IDocumentTypeRepository)).toBeInstanceOf(DocumentTypeRepository)
    expect(testingModule.get(IFileStorage)).toBeInstanceOf(LocalFileStorageService)
    expect(testingModule.get(IDateProvider)).toBeInstanceOf(SystemDateProvider)
    expect(testingModule.get(ListDocumentTypesUseCase)).toBeInstanceOf(ListDocumentTypesUseCase)
    expect(testingModule.get(CreateDocumentTypeUseCase)).toBeInstanceOf(CreateDocumentTypeUseCase)
    expect(testingModule.get(UpdateDocumentTypeUseCase)).toBeInstanceOf(UpdateDocumentTypeUseCase)
    expect(testingModule.get(DeleteDocumentTypeUseCase)).toBeInstanceOf(DeleteDocumentTypeUseCase)
    expect(testingModule.get(UploadTemplateUseCase)).toBeInstanceOf(UploadTemplateUseCase)
    expect(testingModule.get(DownloadTemplateUseCase)).toBeInstanceOf(DownloadTemplateUseCase)

    await testingModule.close()
  })
})
