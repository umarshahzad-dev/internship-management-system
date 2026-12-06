import { MODULE_METADATA } from '@nestjs/common/constants'
import type { Provider } from '@nestjs/common'
import { getRepositoryToken } from '@nestjs/typeorm'
import { Test } from '@nestjs/testing'
import { DataSource } from 'typeorm'
import { describe, expect, it } from 'vitest'
import { IDateProvider } from '../../application/ports/date-provider.port'
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port'
import { IFinalGradeRepository } from '../../application/ports/final-grade.repository.port'
import { IInternshipRepository } from '../../application/ports/internship.repository.port'
import { IInternshipStatusHistoryRepository } from '../../application/ports/internship-status-history.repository.port'
import { EnterAcademicScoreUseCase } from '../../application/use-cases/scoring/enter-academic-score.use-case'
import { GetFinalGradeUseCase } from '../../application/use-cases/scoring/get-final-grade.use-case'
import { FinalGradeEntity } from '../../infrastructure/database/entities/final-grade.entity'
import { FinalGradeRepository } from '../../infrastructure/repositories/final-grade.repository'
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service'
import { RolesGuard } from '../user/guards/roles.guard'
import { PlatformModule } from '../../infrastructure/platform/platform.module'
import { ScoringModule } from './scoring.module'
import { InternshipModule } from '../internship/internship.module'
import { EmployerEvaluationModule } from '../employer-evaluation/employer-evaluation.module'

describe('ScoringModule provider wiring', () => {
  it('resolves evaluation persistence from InternshipModule directly', () => {
    const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, ScoringModule) as unknown[]

    expect(imports).toContain(InternshipModule)
    expect(imports).not.toContain(EmployerEvaluationModule)
  })

  it('resolves the grade adapter, date provider, and scoring use cases', async () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, ScoringModule) as Provider[]
    const testingModule = await Test.createTestingModule({
      imports: [PlatformModule],
      providers: [
        ...providers.filter((provider) => provider !== RolesGuard),
        { provide: getRepositoryToken(FinalGradeEntity), useValue: {} },
        { provide: IInternshipRepository, useValue: {} },
        { provide: IInternshipStatusHistoryRepository, useValue: {} },
        { provide: IEmployerEvaluationRepository, useValue: {} },
        { provide: DataSource, useValue: {} },
      ],
    }).compile()

    expect(testingModule.get(IFinalGradeRepository)).toBeInstanceOf(FinalGradeRepository)
    expect(testingModule.get(IDateProvider)).toBeInstanceOf(SystemDateProvider)
    expect(testingModule.get(EnterAcademicScoreUseCase)).toBeInstanceOf(EnterAcademicScoreUseCase)
    expect(testingModule.get(GetFinalGradeUseCase)).toBeInstanceOf(GetFinalGradeUseCase)

    await testingModule.close()
  })
})
