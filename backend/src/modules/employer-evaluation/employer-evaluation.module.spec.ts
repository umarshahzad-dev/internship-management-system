import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { GetEmployerEvaluationUseCase } from '../../application/use-cases/employer-evaluation/get-employer-evaluation.use-case';
import { EmployerEvaluationModule } from './employer-evaluation.module';

describe('EmployerEvaluationModule application wiring', () => {
  it('constructs evaluation queries from their existing repository ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, EmployerEvaluationModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (evaluations: unknown, internships: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GetEmployerEvaluationUseCase);

    expect(binding?.inject).toEqual([IEmployerEvaluationRepository, IInternshipRepository]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(GetEmployerEvaluationUseCase);
  });
});
