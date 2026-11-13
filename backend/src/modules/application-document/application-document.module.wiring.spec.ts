import { MODULE_METADATA } from '@nestjs/common/constants'
import type { Provider } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { getRepositoryToken } from '@nestjs/typeorm'
import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { IApplicationDocumentRepository } from '../../application/ports/application-document.repository.port'
import { IDateProvider } from '../../application/ports/date-provider.port'
import { IDocumentTypeRepository } from '../../application/ports/document-type.repository.port'
import { IFileStorage } from '../../application/ports/file-storage.port'
import { IConfigProvider } from '../../application/ports/config-provider.port'
import { IInternshipRepository } from '../../application/ports/internship.repository.port'
import { AcceptApplicationDocumentUseCase } from '../../application/use-cases/application-document/accept-application-document.use-case'
import { ListApplicationDocumentsUseCase } from '../../application/use-cases/application-document/list-application-documents.use-case'
import { RejectApplicationDocumentUseCase } from '../../application/use-cases/application-document/reject-application-document.use-case'
import { UploadApplicationDocumentUseCase } from '../../application/use-cases/application-document/upload-application-document.use-case'
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity'
import { DocumentTypeEntity } from '../../infrastructure/database/entities/document-type.entity'
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity'
import { ApplicationDocumentRepository } from '../../infrastructure/repositories/application-document.repository'
import { DocumentTypeRepository } from '../../infrastructure/repositories/document-type.repository'
import { InternshipRepository } from '../../infrastructure/repositories/internship.repository'
import { EnvConfigProvider } from '../../infrastructure/services/env-config-provider.service'
import { LocalFileStorageService } from '../../infrastructure/services/local-file-storage.service'
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service'
import { RolesGuard } from '../user/guards/roles.guard'
import { ApplicationDocumentModule } from './application-document.module'

describe('ApplicationDocumentModule provider wiring', () => {
  it('resolves document, internship, storage, configuration, and use-case providers', async () => {
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      ApplicationDocumentModule,
    ) as Provider[]
    const testingModule = await Test.createTestingModule({
      providers: [
        ...providers.filter((provider) => provider !== RolesGuard),
        { provide: getRepositoryToken(ApplicationDocumentEntity), useValue: {} },
        { provide: getRepositoryToken(DocumentTypeEntity), useValue: {} },
        { provide: getRepositoryToken(InternshipEntity), useValue: {} },
        { provide: ConfigService, useValue: { get: () => undefined } },
      ],
    }).compile()

    expect(testingModule.get(IApplicationDocumentRepository)).toBeInstanceOf(
      ApplicationDocumentRepository,
    )
    expect(testingModule.get(IInternshipRepository)).toBeInstanceOf(InternshipRepository)
    expect(testingModule.get(IDocumentTypeRepository)).toBeInstanceOf(DocumentTypeRepository)
    expect(testingModule.get(IFileStorage)).toBeInstanceOf(LocalFileStorageService)
    expect(testingModule.get(IDateProvider)).toBeInstanceOf(SystemDateProvider)
    expect(testingModule.get(IConfigProvider)).toBeInstanceOf(EnvConfigProvider)
    expect(testingModule.get(UploadApplicationDocumentUseCase)).toBeInstanceOf(
      UploadApplicationDocumentUseCase,
    )
    expect(testingModule.get(ListApplicationDocumentsUseCase)).toBeInstanceOf(
      ListApplicationDocumentsUseCase,
    )
    expect(testingModule.get(AcceptApplicationDocumentUseCase)).toBeInstanceOf(
      AcceptApplicationDocumentUseCase,
    )
    expect(testingModule.get(RejectApplicationDocumentUseCase)).toBeInstanceOf(
      RejectApplicationDocumentUseCase,
    )

    await testingModule.close()
  })
})
