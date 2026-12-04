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
import { EnvConfigProvider } from '../../infrastructure/services/env-config-provider.service'
import { LocalFileStorageService } from '../../infrastructure/services/local-file-storage.service'
import { PlatformModule } from '../../infrastructure/platform/platform.module'
import { StorageModule } from '../../infrastructure/storage/storage.module'
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service'
import { RolesGuard } from '../user/guards/roles.guard'
import { ApplicationDocumentModule } from './application-document.module'
import { InternshipModule } from '../internship/internship.module'

describe('ApplicationDocumentModule provider wiring', () => {
  it('resolves document, internship, storage, configuration, and use-case providers', async () => {
    const imports = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      ApplicationDocumentModule,
    ) as unknown[]
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      ApplicationDocumentModule,
    ) as Provider[]
    const internshipRepository = {}
    const documentTypeRepository = {}
    const applicationDocumentRepository = {}
    const testingModule = await Test.createTestingModule({
      imports: [PlatformModule, StorageModule],
      providers: [
        ...providers.filter((provider) => provider !== RolesGuard),
        { provide: IApplicationDocumentRepository, useValue: applicationDocumentRepository },
        { provide: getRepositoryToken(ApplicationDocumentEntity), useValue: {} },
        { provide: IDocumentTypeRepository, useValue: documentTypeRepository },
        { provide: IInternshipRepository, useValue: internshipRepository },
        { provide: ConfigService, useValue: { get: () => undefined } },
      ],
    }).compile()

    expect(imports).toContain(InternshipModule)
    expect(imports).toContain(StorageModule)
    expect(
      providers.some(
        (provider) =>
          typeof provider === 'object' &&
          'provide' in provider &&
          provider.provide === IInternshipRepository,
      ),
    ).toBe(false)
    expect(testingModule.get(IApplicationDocumentRepository)).toBe(applicationDocumentRepository)
    expect(testingModule.get(IInternshipRepository)).toBe(internshipRepository)
    expect(testingModule.get(IDocumentTypeRepository)).toBe(documentTypeRepository)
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
