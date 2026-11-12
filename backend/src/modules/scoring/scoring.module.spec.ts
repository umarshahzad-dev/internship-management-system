import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IFinalGradeRepository } from '../../application/ports/final-grade.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { GetFinalGradeUseCase } from '../../application/use-cases/scoring/get-final-grade.use-case';
import { ScoringModule } from './scoring.module';

describe('ScoringModule application wiring', () => {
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
