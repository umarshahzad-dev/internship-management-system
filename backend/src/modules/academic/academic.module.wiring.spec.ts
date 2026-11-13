import type { Type } from '@nestjs/common'
import { MODULE_METADATA } from '@nestjs/common/constants'
import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { AcademicModule } from './academic.module'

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
})
