import type { Provider } from '@nestjs/common'
import { MODULE_METADATA } from '@nestjs/common/constants'
import { Test } from '@nestjs/testing'
import { DataSource } from 'typeorm'
import { IApplicationLogger } from '../../application/ports/application-logger.port'
import { ICompanyRepository } from '../../application/ports/company.repository.port'
import { IConfigProvider } from '../../application/ports/config-provider.port'
import { IDateProvider } from '../../application/ports/date-provider.port'
import { IEmailSender } from '../../application/ports/email-sender.port'
import { IEmployerTokenRepository } from '../../application/ports/employer-token.repository.port'
import { IInternshipCompletionPersistence } from '../../application/ports/internship-completion-persistence.port'
import { IInternshipRepository } from '../../application/ports/internship.repository.port'
import { IInternshipStatusHistoryRepository } from '../../application/ports/internship-status-history.repository.port'
import { ITokenGenerator } from '../../application/ports/token-generator.port'
import { CompleteInternshipUseCase } from '../../application/use-cases/internship/complete-internship.use-case'
import { GenerateApplicationFormUseCase } from '../../application/use-cases/internship/generate-application-form.use-case'
import { GenerateSicilFisiUseCase } from '../../application/use-cases/internship/generate-sicil-fisi.use-case'
import { GenerateZorunluStajBelgesiUseCase } from '../../application/use-cases/internship/generate-zorunlu-staj-belgesi.use-case'
import { ListInternshipsUseCase } from '../../application/use-cases/internship/list-internships.use-case'
import { GetInternshipUseCase } from '../../application/use-cases/internship/get-internship.use-case'
import { GetInternshipHistoryUseCase } from '../../application/use-cases/internship/get-internship-history.use-case'
import { DownloadApplicationDocumentUseCase } from '../../application/use-cases/application-document/download-application-document.use-case'
import { TypeOrmInternshipCompletionPersistence } from '../../infrastructure/repositories/typeorm-internship-completion-persistence'
import { InternshipModule } from './internship.module'
import { InternshipDocumentsController } from './internship-documents.controller'
import { InternshipQueryController } from './internship-query.controller'

interface ModuleProviderBinding {
  provide?: unknown
  useClass?: unknown
}

describe('InternshipModule runtime wiring', () => {
  it('registers the internship documents controller with its use-case dependencies', () => {
    const controllers = Reflect.getMetadata(MODULE_METADATA.CONTROLLERS, InternshipModule) as
      unknown[]
    expect(controllers).toContain(InternshipDocumentsController)
    expect(Reflect.getMetadata('design:paramtypes', InternshipDocumentsController)).toEqual([
      GenerateApplicationFormUseCase,
      GenerateZorunluStajBelgesiUseCase,
      GenerateSicilFisiUseCase,
      DownloadApplicationDocumentUseCase,
    ])
  })

  it('registers the internship query controller with its use-case dependencies', () => {
    const controllers = Reflect.getMetadata(MODULE_METADATA.CONTROLLERS, InternshipModule) as
      unknown[]
    expect(controllers).toContain(InternshipQueryController)
    expect(Reflect.getMetadata('design:paramtypes', InternshipQueryController)).toEqual([
      ListInternshipsUseCase,
      GetInternshipUseCase,
      GetInternshipHistoryUseCase,
    ])
  })

  it('resolves the completion use case through the module persistence adapter binding', async () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as
      ModuleProviderBinding[]
    const findProvider = (token: unknown) =>
      providers.find((provider) => provider.provide === token)

    const completionBinding = findProvider(CompleteInternshipUseCase)
    const persistenceBinding = findProvider(IInternshipCompletionPersistence)

    if (!completionBinding || !persistenceBinding) {
      throw new Error('Internship completion providers are missing from InternshipModule')
    }

    expect(persistenceBinding).toMatchObject({
      useClass: TypeOrmInternshipCompletionPersistence,
    })

    const completionPorts = [
      IInternshipRepository,
      IInternshipStatusHistoryRepository,
      IEmployerTokenRepository,
      ICompanyRepository,
      ITokenGenerator,
      IEmailSender,
      IConfigProvider,
      IDateProvider,
      IApplicationLogger,
    ]

    const testingModule = await Test.createTestingModule({
      providers: [
        completionBinding as Provider,
        persistenceBinding as Provider,
        { provide: DataSource, useValue: {} },
        ...completionPorts.map((provide) => ({ provide, useValue: {} })),
      ],
    }).compile()

    try {
      expect(testingModule.get(CompleteInternshipUseCase)).toBeInstanceOf(
        CompleteInternshipUseCase,
      )
      expect(testingModule.get(IInternshipCompletionPersistence)).toBeInstanceOf(
        TypeOrmInternshipCompletionPersistence,
      )
    } finally {
      await testingModule.close()
    }
  })
})
