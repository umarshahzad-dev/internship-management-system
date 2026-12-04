import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IFinalGradeRepository } from '../../application/ports/final-grade.repository.port';
import { IAcademicScoringPersistence } from '../../application/ports/academic-scoring-persistence.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { IInternshipStatusHistoryRepository } from '../../application/ports/internship-status-history.repository.port';
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { EnterAcademicScoreUseCase } from '../../application/use-cases/scoring/enter-academic-score.use-case';
import { GetFinalGradeUseCase } from '../../application/use-cases/scoring/get-final-grade.use-case';
import { ScoringModule } from './scoring.module';

describe('ScoringModule application wiring', () => {
  it('constructs academic scoring from its existing application ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, ScoringModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === EnterAcademicScoreUseCase);

    expect(binding?.inject).toEqual([
      IInternshipRepository,
      IInternshipStatusHistoryRepository,
      IEmployerEvaluationRepository,
      IFinalGradeRepository,
      IDateProvider,
      IAcademicScoringPersistence,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {}, {}, {})).toBeInstanceOf(EnterAcademicScoreUseCase);
  });

  it('constructs final-grade queries from their existing repository ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, ScoringModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (grades: unknown, internships: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GetFinalGradeUseCase);

    expect(binding?.inject).toEqual([IFinalGradeRepository, IInternshipRepository]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(GetFinalGradeUseCase);
  });
});
