import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { GetEmployerEvaluationUseCase } from '../../application/use-cases/employer-evaluation/get-employer-evaluation.use-case';
import { EmployerEvaluationModule } from './employer-evaluation.module';
import { GetEmployerEvaluationDailyLogsUseCase } from '../../application/use-cases/employer-evaluation/get-employer-evaluation-daily-logs.use-case';
import { ValidateEmployerTokenUseCase } from '../../application/use-cases/employer-evaluation/validate-employer-token.use-case';
import { IDailyLogRepository } from '../../application/ports/daily-log.repository.port';
import { IEmployerTokenRepository } from '../../application/ports/employer-token.repository.port';
import { ICompanyRepository } from '../../application/ports/company.repository.port';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { GenerateEvaluationLinkUseCase } from '../../application/use-cases/employer-evaluation/generate-evaluation-link.use-case';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { CreateManualEvaluationUseCase } from '../../application/use-cases/employer-evaluation/create-manual-evaluation.use-case';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { SubmitDigitalEvaluationUseCase } from '../../application/use-cases/employer-evaluation/submit-digital-evaluation.use-case';
import { IDigitalEvaluationPersistence } from '../../application/ports/digital-evaluation-persistence.port';
import { IUnitOfWork } from '../../application/ports/unit-of-work.port';
import { DownloadEmployerEvaluationDailyLogAttachmentUseCase } from '../../application/use-cases/employer-evaluation/download-employer-evaluation-daily-log-attachment.use-case';

describe('EmployerEvaluationModule application wiring', () => {
  it('constructs digital evaluation from its token, evaluation, internship, clock, and persistence ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, EmployerEvaluationModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === SubmitDigitalEvaluationUseCase);

    expect(binding?.inject).toEqual([
      IEmployerTokenRepository,
      IEmployerEvaluationRepository,
      IInternshipRepository,
      IDateProvider,
      IDigitalEvaluationPersistence,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {}, {})).toBeInstanceOf(SubmitDigitalEvaluationUseCase);
  });

  it('constructs manual evaluation from its unit of work, storage, and clock ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, EmployerEvaluationModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === CreateManualEvaluationUseCase);

    expect(binding?.inject).toEqual([IUnitOfWork, IFileStorage, IDateProvider]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(CreateManualEvaluationUseCase);
  });

  it('constructs evaluation-link generation from its existing token, internship, and clock ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, EmployerEvaluationModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GenerateEvaluationLinkUseCase);

    expect(binding?.inject).toEqual([
      IEmployerTokenRepository,
      IInternshipRepository,
      IDateProvider,
      IEmployerEvaluationRepository,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {})).toBeInstanceOf(GenerateEvaluationLinkUseCase);
  });

  it('constructs employer-token validation from its existing repository and evaluation ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, EmployerEvaluationModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ValidateEmployerTokenUseCase);

    expect(binding?.inject).toEqual([
      IEmployerTokenRepository,
      IInternshipRepository,
      ICompanyRepository,
      IUserRepository,
      IEmployerEvaluationRepository,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {}, {})).toBeInstanceOf(ValidateEmployerTokenUseCase);
  });

  it('constructs employer daily-log queries from the validated token and daily-log port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, EmployerEvaluationModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (validateToken: unknown, dailyLogs: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GetEmployerEvaluationDailyLogsUseCase);

    expect(binding?.inject).toEqual([ValidateEmployerTokenUseCase, IDailyLogRepository]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(GetEmployerEvaluationDailyLogsUseCase);
  });

  it('constructs employer daily-log attachment downloads from validation, log, and storage boundaries', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, EmployerEvaluationModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find(
      (provider) => provider.provide === DownloadEmployerEvaluationDailyLogAttachmentUseCase,
    );

    expect(binding?.inject).toEqual([ValidateEmployerTokenUseCase, IDailyLogRepository, IFileStorage]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(
      DownloadEmployerEvaluationDailyLogAttachmentUseCase,
    );
  });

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
