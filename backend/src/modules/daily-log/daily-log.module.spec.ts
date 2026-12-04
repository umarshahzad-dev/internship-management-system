import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IDailyLogRepository } from '../../application/ports/daily-log.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { ICompanyRepository } from '../../application/ports/company.repository.port';
import { IDepartmentRepository } from '../../application/ports/department.repository.port';
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port';
import { IPdfCompiler } from '../../application/ports/pdf-compiler.port';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { IQrCodeGenerator } from '../../application/ports/qr-code-generator.port';
import { ListDailyLogsUseCase } from '../../application/use-cases/daily-log/list-daily-logs.use-case';
import { CreateDailyLogUseCase } from '../../application/use-cases/daily-log/create-daily-log.use-case';
import { UpdateDailyLogUseCase } from '../../application/use-cases/daily-log/update-daily-log.use-case';
import { GenerateStajDefteriUseCase } from '../../application/use-cases/daily-log/generate-staj-defteri.use-case';
import { DownloadDailyLogAttachmentUseCase } from '../../application/use-cases/daily-log/download-daily-log-attachment.use-case';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { DailyLogModule } from './daily-log.module';

describe('DailyLogModule application wiring', () => {
  it('constructs Staj Defteri generation from its existing infrastructure ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DailyLogModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GenerateStajDefteriUseCase);
    const dependencies = [
      IDailyLogRepository,
      IInternshipRepository,
      IUserRepository,
      ICompanyRepository,
      IDepartmentRepository,
      IEmployerEvaluationRepository,
      IPdfCompiler,
      IConfigProvider,
      IQrCodeGenerator,
    ];

    expect(binding?.inject).toEqual(dependencies);
    expect(binding?.useFactory?.(...dependencies.map(() => ({}))))
      .toBeInstanceOf(GenerateStajDefteriUseCase);
  });

  it('constructs the daily log creation use case from its existing ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DailyLogModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === CreateDailyLogUseCase);

    expect(binding?.inject).toEqual([IDailyLogRepository, IInternshipRepository, IDateProvider, IFileStorage]);
    expect(binding?.useFactory?.({}, {}, {}, {})).toBeInstanceOf(CreateDailyLogUseCase);
  });

  it('constructs the daily log update use case from its existing ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DailyLogModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === UpdateDailyLogUseCase);

    expect(binding?.inject).toEqual([IDailyLogRepository, IInternshipRepository, IDateProvider, IFileStorage]);
    expect(binding?.useFactory?.({}, {}, {}, {})).toBeInstanceOf(UpdateDailyLogUseCase);
  });

  it('constructs the daily log query from its existing repository ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DailyLogModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (dailyLogRepository: unknown, internshipRepository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ListDailyLogsUseCase);

    expect(binding?.inject).toEqual([IDailyLogRepository, IInternshipRepository]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(ListDailyLogsUseCase);
  });

  it('constructs attachment download from its existing repository, internship, and storage ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DailyLogModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === DownloadDailyLogAttachmentUseCase);

    expect(binding?.inject).toEqual([IDailyLogRepository, IInternshipRepository, IFileStorage]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(DownloadDailyLogAttachmentUseCase);
  });
});
