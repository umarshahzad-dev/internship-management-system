import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { StudentModule } from './student.module';
import { CompleteInternshipUseCase } from '../../application/use-cases/internship/complete-internship.use-case';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { IInternshipStatusHistoryRepository } from '../../application/ports/internship-status-history.repository.port';
import { IEmployerTokenRepository } from '../../application/ports/employer-token.repository.port';
import { ICompanyRepository } from '../../application/ports/company.repository.port';
import { ITokenGenerator } from '../../application/ports/token-generator.port';
import { IEmailSender } from '../../application/ports/email-sender.port';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { IInternshipCompletionPersistence } from '../../application/ports/internship-completion-persistence.port';

describe('StudentModule application wiring', () => {
  it('constructs the working-days calculator without framework metadata', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, StudentModule) as Array<{
      provide?: unknown;
      useFactory?: () => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === WorkingDaysCalculator);

    expect(binding?.useFactory?.()).toBeInstanceOf(WorkingDaysCalculator);
  });

  it('constructs internship completion from its existing ports and transaction adapter', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, StudentModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === CompleteInternshipUseCase);

    expect(binding?.inject).toEqual([
      IInternshipRepository,
      IInternshipStatusHistoryRepository,
      IEmployerTokenRepository,
      ICompanyRepository,
      ITokenGenerator,
      IEmailSender,
      IConfigProvider,
      IDateProvider,
      IApplicationLogger,
      IInternshipCompletionPersistence,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {}, {}, {}, {}, {}, {}, {})).toBeInstanceOf(
      CompleteInternshipUseCase,
    );
  });
});
