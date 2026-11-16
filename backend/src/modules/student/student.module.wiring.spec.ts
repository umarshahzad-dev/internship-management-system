import type { InjectionToken, Provider, Type } from '@nestjs/common'
import { MODULE_METADATA } from '@nestjs/common/constants'
import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { ITokenGenerator } from '../../application/ports/token-generator.port'
import { StudentService } from './student.service'
import { StudentAccountController } from './student-account.controller'
import { StudentCatalogController } from './student-catalog.controller'
import { StudentLogbookController } from './student-logbook.controller'
import { StudentApplicationsController } from './student-applications.controller'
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

  it('resolves StudentService and its declared service collaborators through Nest DI', async () => {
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
      providers: [
        ...constructibleProviders,
        ...dependencyTokens,
        { provide: ITokenGenerator, useValue: {} },
      ] as Provider[],
    }).compile()

    expect(constructibleProviders).toContain(StudentService)
    expect(testingModule.get(StudentService)).toBeInstanceOf(StudentService)

    await testingModule.close()
  })
})
