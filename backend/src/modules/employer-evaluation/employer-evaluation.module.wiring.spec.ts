import { MODULE_METADATA } from '@nestjs/common/constants'
import type { Provider } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { ICompanyRepository } from '../../application/ports/company.repository.port'
import { IDateProvider } from '../../application/ports/date-provider.port'
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port'
import { IEmployerTokenRepository } from '../../application/ports/employer-token.repository.port'
import { IFileStorage } from '../../application/ports/file-storage.port'
import { IInternshipRepository } from '../../application/ports/internship.repository.port'
import { IUserRepository } from '../../application/ports/user.repository.port'
import { IDailyLogRepository } from '../../application/ports/daily-log.repository.port'
import { CreateManualEvaluationUseCase } from '../../application/use-cases/employer-evaluation/create-manual-evaluation.use-case'
import { GenerateEvaluationLinkUseCase } from '../../application/use-cases/employer-evaluation/generate-evaluation-link.use-case'
import { GetEmployerEvaluationDailyLogsUseCase } from '../../application/use-cases/employer-evaluation/get-employer-evaluation-daily-logs.use-case'
import { DownloadEmployerEvaluationDailyLogAttachmentUseCase } from '../../application/use-cases/employer-evaluation/download-employer-evaluation-daily-log-attachment.use-case'
import { GetEmployerEvaluationUseCase } from '../../application/use-cases/employer-evaluation/get-employer-evaluation.use-case'
import { SubmitDigitalEvaluationUseCase } from '../../application/use-cases/employer-evaluation/submit-digital-evaluation.use-case'
import { ValidateEmployerTokenUseCase } from '../../application/use-cases/employer-evaluation/validate-employer-token.use-case'
import { MinioFileStorageService } from '../../infrastructure/services/minio-file-storage.service'
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service'
import { RolesGuard } from '../user/guards/roles.guard'
import { EmployerEvaluationModule } from './employer-evaluation.module'
import { InternshipModule } from '../internship/internship.module'
import { DailyLogModule } from '../daily-log/daily-log.module'

describe('EmployerEvaluationModule provider wiring', () => {
  it('uses InternshipModule repository providers instead of binding duplicates', () => {
    const imports = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      EmployerEvaluationModule,
    ) as unknown[]
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      EmployerEvaluationModule,
    ) as Provider[]

    expect(imports).toContain(InternshipModule)
    expect(imports).toContain(DailyLogModule)
    expect(
      providers.some(
        (provider) =>
          typeof provider === 'object' &&
          'provide' in provider &&
          provider.provide === IEmployerTokenRepository,
      ),
    ).toBe(false)
    expect(
      providers.some(
        (provider) =>
          typeof provider === 'object' &&
          'provide' in provider &&
          provider.provide === IDailyLogRepository,
      ),
    ).toBe(false)
    expect(
      providers.some(
        (provider) =>
          typeof provider === 'object' &&
          'provide' in provider &&
          provider.provide === IEmployerEvaluationRepository,
      ),
    ).toBe(false)
  })

  it('resolves its local adapters and use cases with imported ports stubbed', async () => {
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      EmployerEvaluationModule,
    ) as Provider[]
    const storageBinding = providers.find(
      (provider) => typeof provider === 'object' && 'provide' in provider && provider.provide === IFileStorage,
    )
    const testingModule = await Test.createTestingModule({
      providers: [
        ...providers.filter((provider) => provider !== RolesGuard),
        { provide: IEmployerTokenRepository, useValue: {} },
        { provide: IEmployerEvaluationRepository, useValue: {} },
        { provide: IDailyLogRepository, useValue: {} },
        { provide: IInternshipRepository, useValue: {} },
        { provide: ICompanyRepository, useValue: {} },
        { provide: IUserRepository, useValue: {} },
      ],
    })
      .overrideProvider(IFileStorage)
      .useValue({})
      .compile()

    expect(storageBinding && 'useClass' in storageBinding && storageBinding.useClass).toBe(
      MinioFileStorageService,
    )
    expect(testingModule.get(IDateProvider)).toBeInstanceOf(SystemDateProvider)
    expect(testingModule.get(GenerateEvaluationLinkUseCase)).toBeInstanceOf(
      GenerateEvaluationLinkUseCase,
    )
    expect(testingModule.get(ValidateEmployerTokenUseCase)).toBeInstanceOf(
      ValidateEmployerTokenUseCase,
    )
    expect(testingModule.get(SubmitDigitalEvaluationUseCase)).toBeInstanceOf(
      SubmitDigitalEvaluationUseCase,
    )
    expect(testingModule.get(CreateManualEvaluationUseCase)).toBeInstanceOf(
      CreateManualEvaluationUseCase,
    )
    expect(testingModule.get(GetEmployerEvaluationUseCase)).toBeInstanceOf(
      GetEmployerEvaluationUseCase,
    )
    expect(testingModule.get(GetEmployerEvaluationDailyLogsUseCase)).toBeInstanceOf(
      GetEmployerEvaluationDailyLogsUseCase,
    )
    expect(testingModule.get(DownloadEmployerEvaluationDailyLogAttachmentUseCase)).toBeInstanceOf(
      DownloadEmployerEvaluationDailyLogAttachmentUseCase,
    )

    await testingModule.close()
  })
})
