import { MODULE_METADATA } from '@nestjs/common/constants'
import type { Provider } from '@nestjs/common'
import { getRepositoryToken } from '@nestjs/typeorm'
import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { IAuditLogRepository } from '../../application/ports/audit-log.repository.port'
import { AuditLogEntity } from '../../infrastructure/database/entities/audit-log.entity'
import { AuditLogRepository } from '../../infrastructure/repositories/audit-log.repository'
import { AuditModule } from './audit.module'

describe('AuditModule provider wiring', () => {
  it('resolves the global audit-log port to its TypeORM adapter', async () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AuditModule) as Provider[]
    const testingModule = await Test.createTestingModule({
      providers: [
        ...providers,
        { provide: getRepositoryToken(AuditLogEntity), useValue: {} },
      ],
    }).compile()

    expect(testingModule.get(IAuditLogRepository)).toBeInstanceOf(AuditLogRepository)

    await testingModule.close()
  })
})
