import type { Provider, Type } from '@nestjs/common'
import { MODULE_METADATA } from '@nestjs/common/constants'
import { getRepositoryToken } from '@nestjs/typeorm'
import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { IAcademicEvaluationQueryRepository } from '../../application/ports/academic-evaluation-query-repository.port'
import { IFileStorage } from '../../application/ports/file-storage.port'
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity'
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity'
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity'
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity'
import { TypeOrmAcademicEvaluationQueryRepository } from '../../infrastructure/repositories/typeorm-academic-evaluation-query.repository'
import { AcademicModule } from './academic.module'
import { AcademicEvaluationQueryService } from './academic-evaluation-query.service'

describe('AcademicModule service dependency wiring', () => {
  it('resolves every declared Academic service through Nest DI with port adapters stubbed', async () => {
    const declaredProviders = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      AcademicModule,
    ) as unknown[]

    const serviceClasses = declaredProviders.filter(
      (provider): provider is Type<unknown> =>
        typeof provider === 'function' && provider.name.endsWith('Service'),
    )
    const portTokens = declaredProviders
      .filter(
        (provider): provider is { provide: unknown } =>
          typeof provider === 'object' && provider !== null && 'provide' in provider,
      )
      .map(({ provide }) => ({ provide, useValue: {} }))

    const testingModule = await Test.createTestingModule({
      providers: [...serviceClasses, ...portTokens],
    }).compile()

    expect(serviceClasses.length).toBeGreaterThan(0)
    for (const serviceClass of serviceClasses) {
      expect(testingModule.get(serviceClass)).toBeInstanceOf(serviceClass)
    }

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
        {
          provide: getRepositoryToken(InternshipEntity),
          useValue: {},
        },
        {
          provide: getRepositoryToken(DailyLogEntity),
          useValue: {},
        },
        {
          provide: getRepositoryToken(EmployerEvaluationEntity),
          useValue: {},
        },
        {
          provide: getRepositoryToken(ApplicationDocumentEntity),
          useValue: {},
        },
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
})
