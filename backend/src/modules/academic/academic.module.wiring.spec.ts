import type { InjectionToken, Provider, Type } from '@nestjs/common'
import { MODULE_METADATA } from '@nestjs/common/constants'
import { getRepositoryToken } from '@nestjs/typeorm'
import { ConfigService } from '@nestjs/config'
import { Test } from '@nestjs/testing'
import { DataSource } from 'typeorm'
import { describe, expect, it } from 'vitest'
import { IAcademicEvaluationQueryRepository } from '../../application/ports/academic-evaluation-query-repository.port'
import { IAcademicArchiveWorkbookGenerator } from '../../application/ports/academic-archive-workbook-generator.port'
import { IZipArchiveFactory } from '../../application/ports/zip-archive-factory.port'
import { IAcademicRepository } from '../../application/ports/academic.repository.port'
import { IFileStorage } from '../../application/ports/file-storage.port'
import { CreateManualEvaluationUseCase } from '../../application/use-cases/employer-evaluation/create-manual-evaluation.use-case'
import { ResendEmployerEvaluationLinkUseCase } from '../../application/use-cases/employer-evaluation/resend-employer-evaluation-link.use-case'
import { AcademicOverviewQueryUseCase } from '../../application/use-cases/academic/academic-overview-query.use-case'
import { ReviewInternshipEvaluationUseCase } from '../../application/use-cases/internship/review-internship-evaluation.use-case'
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity'
import { AcademicResourceEntity } from '../../infrastructure/database/entities/academic-resource.entity'
import { AuditLogEntity } from '../../infrastructure/database/entities/audit-log.entity'
import { CompanyEntity } from '../../infrastructure/database/entities/company.entity'
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity'
import { DocumentTypeEntity } from '../../infrastructure/database/entities/document-type.entity'
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity'
import { EmployerTokenEntity } from '../../infrastructure/database/entities/employer-token.entity'
import { FinalGradeEntity } from '../../infrastructure/database/entities/final-grade.entity'
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity'
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity'
import { NotificationOutboxEntity } from '../../infrastructure/database/entities/notification-outbox.entity'
import { SgkTrackingEntity } from '../../infrastructure/database/entities/sgk-tracking.entity'
import { UserEntity } from '../../infrastructure/database/entities/user.entity'
import { TypeOrmAcademicEvaluationQueryRepository } from '../../infrastructure/repositories/typeorm-academic-evaluation-query.repository'
import { ExcelJsAcademicArchiveWorkbookGenerator } from '../../infrastructure/services/exceljs-academic-archive-workbook-generator'
import { ArchiverZipArchiveFactory } from '../../infrastructure/services/archiver-zip-archive-factory'
import { PlatformModule } from '../../infrastructure/platform/platform.module'
import { AcademicModule } from './academic.module'
import { AcademicArchiveController } from './academic-archive.controller'
import { AcademicEvaluationsController } from './academic-evaluations.controller'
import { AcademicApplicationsController } from './academic-applications.controller'
import { AcademicDocumentsController } from './academic-documents.controller'
import { AcademicEvaluationQueryService } from './academic-evaluation-query.service'
import { AcademicArchiveExcelService } from './academic-archive-excel.service'

describe('AcademicModule service dependency wiring', () => {
  it('registers the archive and evaluation controllers in AcademicModule', () => {
    const controllers = Reflect.getMetadata(MODULE_METADATA.CONTROLLERS, AcademicModule) as unknown[]

    expect(controllers).toContain(AcademicArchiveController)
    expect(controllers).toContain(AcademicEvaluationsController)
    expect(controllers).toContain(AcademicApplicationsController)
    expect(controllers).toContain(AcademicDocumentsController)
  })

  it('binds the archive workbook generation port to its ExcelJS adapter', () => {
    const declaredProviders = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      AcademicModule,
    ) as unknown[]
    const binding = declaredProviders.find(
      (provider) =>
        typeof provider === 'object' &&
        provider !== null &&
        'provide' in provider &&
        provider.provide === IAcademicArchiveWorkbookGenerator &&
        'useClass' in provider,
    ) as { useClass: typeof ExcelJsAcademicArchiveWorkbookGenerator } | undefined

    expect(binding?.useClass).toBe(ExcelJsAcademicArchiveWorkbookGenerator)
  })

  it('binds the archive writer port to its archiver adapter', () => {
    const declaredProviders = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      AcademicModule,
    ) as unknown[]
    const binding = declaredProviders.find(
      (provider) =>
        typeof provider === 'object' &&
        provider !== null &&
        'provide' in provider &&
        provider.provide === IZipArchiveFactory &&
        'useClass' in provider,
    ) as { useClass: typeof ArchiverZipArchiveFactory } | undefined

    expect(binding?.useClass).toBe(ArchiverZipArchiveFactory)
  })

  it('resolves the archive export service with the registered workbook adapter', async () => {
    const declaredProviders = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      AcademicModule,
    ) as unknown[]
    const workbookBinding = declaredProviders.find(
      (provider) =>
        typeof provider === 'object' &&
        provider !== null &&
        'provide' in provider &&
        provider.provide === IAcademicArchiveWorkbookGenerator &&
        'useClass' in provider,
    ) as Provider | undefined
    const repository = {
      findArchive: async () => ({ items: [], total: 0, page: 1, limit: 10000, totalPages: 0 }),
      findArchiveForExport: async () => [],
    }

    const testingModule = await Test.createTestingModule({
      providers: [
        AcademicArchiveExcelService,
        workbookBinding as Provider,
        { provide: IAcademicRepository, useValue: repository },
      ],
    }).compile()

    const service = testingModule.get(AcademicArchiveExcelService)
    const exported = await service.exportArchiveExcel('department-1', {})

    expect(exported.buffer.subarray(0, 2).toString()).toBe('PK')
    const serviceDependencies = service as unknown as { workbookGenerator: unknown }
    expect(serviceDependencies.workbookGenerator).toBeInstanceOf(
      ExcelJsAcademicArchiveWorkbookGenerator,
    )

    await testingModule.close()
  })

  it('resolves every declared Academic service and use case through Nest DI with port adapters stubbed', async () => {
    const declaredProviders = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      AcademicModule,
    ) as unknown[]

    const serviceClasses = declaredProviders.filter(
      (provider): provider is Type<unknown> =>
        typeof provider === 'function' && provider.name.endsWith('Service'),
    )
    const factoryProviders = declaredProviders.filter(
      (provider): provider is Provider =>
        typeof provider === 'object' &&
        provider !== null &&
        'provide' in provider &&
        'useFactory' in provider,
    )
    const portTokens = declaredProviders
      .filter(
        (provider): provider is { provide: InjectionToken; useClass: Type<unknown> } =>
          typeof provider === 'object' &&
          provider !== null &&
          'provide' in provider &&
          'useClass' in provider,
      )
      .map(({ provide }) => ({ provide, useValue: {} }))

    const testingModule = await Test.createTestingModule({
      imports: [PlatformModule],
      providers: [
        ...serviceClasses,
        ...factoryProviders,
        ...portTokens,
        { provide: IFileStorage, useValue: {} },
        { provide: CreateManualEvaluationUseCase, useValue: {} },
        { provide: ResendEmployerEvaluationLinkUseCase, useValue: {} },
      ],
    }).compile()

    expect(serviceClasses.length).toBeGreaterThan(0)
    for (const serviceClass of serviceClasses) {
      expect(testingModule.get(serviceClass)).toBeInstanceOf(serviceClass)
    }
    expect(testingModule.get(AcademicOverviewQueryUseCase)).toBeInstanceOf(
      AcademicOverviewQueryUseCase,
    )
    expect(testingModule.get(ReviewInternshipEvaluationUseCase)).toBeInstanceOf(
      ReviewInternshipEvaluationUseCase,
    )

    await testingModule.close()
  })

  it('resolves the evaluation query service through the module TypeORM adapter binding', async () => {
    const declaredProviders = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      AcademicModule,
    ) as unknown[]
    const evaluationQueryBinding = declaredProviders.find(
      (provider) =>
        typeof provider === 'object' &&
        provider !== null &&
        'provide' in provider &&
        provider.provide === IAcademicEvaluationQueryRepository &&
        'useClass' in provider,
    ) as
      | {
          provide: typeof IAcademicEvaluationQueryRepository
          useClass: Type<TypeOrmAcademicEvaluationQueryRepository>
        }
      | undefined

    expect(evaluationQueryBinding?.useClass).toBe(TypeOrmAcademicEvaluationQueryRepository)

    const testingModule = await Test.createTestingModule({
      providers: [
        AcademicEvaluationQueryService,
        evaluationQueryBinding as unknown as Provider,
        { provide: IFileStorage, useValue: {} },
        { provide: getRepositoryToken(InternshipEntity), useValue: {} },
        { provide: getRepositoryToken(DailyLogEntity), useValue: {} },
        { provide: getRepositoryToken(EmployerEvaluationEntity), useValue: {} },
        { provide: getRepositoryToken(ApplicationDocumentEntity), useValue: {} },
      ],
    }).compile()

    expect(
      testingModule.get(IAcademicEvaluationQueryRepository),
    ).toBeInstanceOf(TypeOrmAcademicEvaluationQueryRepository)
    expect(
      testingModule.get(AcademicEvaluationQueryService),
    ).toBeInstanceOf(AcademicEvaluationQueryService)

    await testingModule.close()
  })

  it('resolves declared persistence adapters with database dependencies stubbed', async () => {
    const declaredProviders = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      AcademicModule,
    ) as unknown[]
    const adapterBindings = declaredProviders.filter(
      (provider): provider is { provide: InjectionToken; useClass: Type<unknown> } =>
        typeof provider === 'object' &&
        provider !== null &&
        'provide' in provider &&
        'useClass' in provider,
    )
    const repositoryEntities = [
      AcademicResourceEntity,
      ApplicationDocumentEntity,
      AuditLogEntity,
      CompanyEntity,
      DailyLogEntity,
      DocumentTypeEntity,
      EmployerEvaluationEntity,
      EmployerTokenEntity,
      FinalGradeEntity,
      InternshipEntity,
      InternshipStatusHistoryEntity,
      NotificationOutboxEntity,
      SgkTrackingEntity,
      UserEntity,
    ]
    const adapterBindingsWithoutExternalStorage = adapterBindings.filter(
      ({ provide }) => provide !== IFileStorage,
    )
    const testingModule = await Test.createTestingModule({
      providers: [
        ...adapterBindingsWithoutExternalStorage,
        { provide: IFileStorage, useValue: {} },
        ...repositoryEntities.map((entity) => ({
          provide: getRepositoryToken(entity),
          useValue: {},
        })),
        { provide: DataSource, useValue: {} },
        { provide: ConfigService, useValue: { get: () => undefined } },
      ],
    }).compile()

    expect(adapterBindingsWithoutExternalStorage.length).toBeGreaterThan(0)
    for (const { provide, useClass } of adapterBindingsWithoutExternalStorage) {
      expect(testingModule.get(provide)).toBeInstanceOf(useClass)
    }

    await testingModule.close()
  })
})
