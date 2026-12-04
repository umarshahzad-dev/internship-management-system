import type { InjectionToken, Provider, Type } from '@nestjs/common'
import { MODULE_METADATA } from '@nestjs/common/constants'
import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { IFileStorage } from '../../application/ports/file-storage.port'
import { ITokenGenerator } from '../../application/ports/token-generator.port'
import { DeleteApplicationDocumentUseCase } from '../../application/use-cases/application-document/delete-application-document.use-case'
import { UploadApplicationDocumentUseCase } from '../../application/use-cases/application-document/upload-application-document.use-case'
import { CreateDailyLogUseCase } from '../../application/use-cases/daily-log/create-daily-log.use-case'
import { DeleteDailyLogUseCase } from '../../application/use-cases/daily-log/delete-daily-log.use-case'
import { UpdateDailyLogUseCase } from '../../application/use-cases/daily-log/update-daily-log.use-case'
import { ResendEmployerEvaluationLinkUseCase } from '../../application/use-cases/employer-evaluation/resend-employer-evaluation-link.use-case'
import { CreateDraftInternshipUseCase } from '../../application/use-cases/internship/create-draft-internship.use-case'
import { UpdateDraftInternshipUseCase } from '../../application/use-cases/internship/update-draft-internship.use-case'
import { StudentAccountController } from './student-account.controller'
import { StudentCatalogController } from './student-catalog.controller'
import { StudentLogbookController } from './student-logbook.controller'
import { StudentApplicationsController } from './student-applications.controller'
import { StudentDashboardService } from './student-dashboard.service'
import { StudentInternshipQueryService } from './student-internship-query.service'
import { StudentLogbookSubmissionService } from './student-logbook-submission.service'
import { PlatformModule } from '../../infrastructure/platform/platform.module'
import { StudentModule } from './student.module'

describe('StudentModule service dependency wiring', () => {
  it('registers the Student account, catalog, logbook, and application controllers', () => {
    const controllers = Reflect.getMetadata(
      MODULE_METADATA.CONTROLLERS,
      StudentModule,
    ) as unknown[]

    expect(controllers).toContain(StudentCatalogController)
    expect(controllers).toContain(StudentAccountController)
    expect(controllers).toContain(StudentLogbookController)
    expect(controllers).toContain(StudentApplicationsController)
  })

  it('resolves all declared focused Student services through Nest DI without pass-through StudentService', async () => {
    const declaredProviders = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      StudentModule,
    ) as unknown[]
    const constructibleProviders = declaredProviders.filter(
      (provider): provider is Type<unknown> =>
        typeof provider === 'function' &&
        (provider.name.endsWith('Service') || provider.name.endsWith('UseCase')),
    )
    const dependencyTokens = declaredProviders
      .filter(
        (provider): provider is { provide: unknown } =>
          typeof provider === 'object' &&
          provider !== null &&
          'provide' in provider,
      )
      .map(({ provide }) => ({
        provide: provide as InjectionToken,
        useValue: {},
      }))

    const testingModule = await Test.createTestingModule({
      imports: [PlatformModule],
      providers: [
        ...constructibleProviders,
        ...dependencyTokens,
        { provide: IFileStorage, useValue: {} },
        { provide: ITokenGenerator, useValue: {} },
        { provide: CreateDraftInternshipUseCase, useValue: {} },
        { provide: UpdateDraftInternshipUseCase, useValue: {} },
        { provide: UploadApplicationDocumentUseCase, useValue: {} },
        { provide: DeleteApplicationDocumentUseCase, useValue: {} },
        { provide: CreateDailyLogUseCase, useValue: {} },
        { provide: UpdateDailyLogUseCase, useValue: {} },
        { provide: DeleteDailyLogUseCase, useValue: {} },
        { provide: ResendEmployerEvaluationLinkUseCase, useValue: {} },
      ] as Provider[],
    }).compile()

    expect(constructibleProviders).toContain(StudentDashboardService)
    expect(constructibleProviders).toContain(StudentInternshipQueryService)
    expect(constructibleProviders).toContain(StudentLogbookSubmissionService)
    for (const provider of constructibleProviders) {
      expect(testingModule.get(provider)).toBeInstanceOf(provider)
    }

    await testingModule.close()
  })
})
