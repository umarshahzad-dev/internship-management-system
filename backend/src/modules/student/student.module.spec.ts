import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { StudentModule } from './student.module';
import { CompanyModule } from '../company/company.module';
import { AuthModule } from '../auth/auth.module';
import { DepartmentModule } from '../department/department.module';
import { InternshipModule } from '../internship/internship.module';
import { DailyLogModule } from '../daily-log/daily-log.module';
import { NotificationModule } from '../notification/notification.module';
import { IDailyLogRepository } from '../../application/ports/daily-log.repository.port';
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
import { GenerateApplicationFormUseCase } from '../../application/use-cases/internship/generate-application-form.use-case';
import { GenerateZorunluStajBelgesiUseCase } from '../../application/use-cases/internship/generate-zorunlu-staj-belgesi.use-case';
import { GenerateSicilFisiUseCase } from '../../application/use-cases/internship/generate-sicil-fisi.use-case';
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { IDepartmentRepository } from '../../application/ports/department.repository.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { IPdfCompiler } from '../../application/ports/pdf-compiler.port';
import { IQrCodeGenerator } from '../../application/ports/qr-code-generator.port';
import { ILocalFileReader } from '../../application/ports/local-file-reader.port';

describe('StudentModule application wiring', () => {
  it('uses owning modules instead of duplicate shared repository adapters', () => {
    const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, StudentModule) as unknown[];
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, StudentModule) as Array<{
      provide?: unknown;
    }>;

    expect(imports).toContain(CompanyModule);
    expect(imports).toContain(AuthModule);
    expect(imports).toContain(DepartmentModule);
    expect(imports).toContain(InternshipModule);
    expect(imports).toContain(DailyLogModule);
    expect(imports).toContain(NotificationModule);
    expect(providers.some((provider) => provider.provide === ICompanyRepository)).toBe(false);
    expect(providers.some((provider) => provider.provide === IUserRepository)).toBe(false);
    expect(providers.some((provider) => provider.provide === IDepartmentRepository)).toBe(false);
    expect(providers.some((provider) => provider.provide === IInternshipRepository)).toBe(false);
    expect(providers.some((provider) => provider.provide === IDailyLogRepository)).toBe(false);
    expect(providers.some((provider) => provider.provide === IEmployerEvaluationRepository)).toBe(false);
    expect(providers.some((provider) => provider.provide === IEmployerTokenRepository)).toBe(false);
    expect(providers.some((provider) => provider.provide === IInternshipStatusHistoryRepository)).toBe(false);
    expect(providers.some((provider) => provider.provide === IInternshipCompletionPersistence)).toBe(false);
    expect(providers.some((provider) => provider.provide === ITokenGenerator)).toBe(false);
    expect(providers.some((provider) => provider.provide === IEmailSender)).toBe(false);
  });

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

  it('constructs application-form generation from existing PDF and file ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, StudentModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GenerateApplicationFormUseCase);

    expect(binding?.inject).toEqual([
      IInternshipRepository,
      IUserRepository,
      ICompanyRepository,
      IDepartmentRepository,
      IPdfCompiler,
      IConfigProvider,
      IQrCodeGenerator,
      ILocalFileReader,
      IFileStorage,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {}, {}, {}, {}, {}, {})).toBeInstanceOf(
      GenerateApplicationFormUseCase,
    );
  });

  it('constructs mandatory-internship certificate generation from existing PDF ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, StudentModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GenerateZorunluStajBelgesiUseCase);

    expect(binding?.inject).toEqual([
      IUserRepository,
      IDepartmentRepository,
      IPdfCompiler,
      IDateProvider,
      IConfigProvider,
      IQrCodeGenerator,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {}, {}, {})).toBeInstanceOf(GenerateZorunluStajBelgesiUseCase);
  });

  it('constructs the internship record form from its existing PDF and evaluation ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, StudentModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GenerateSicilFisiUseCase);

    expect(binding?.inject).toEqual([
      IInternshipRepository,
      IUserRepository,
      ICompanyRepository,
      IDepartmentRepository,
      IEmployerEvaluationRepository,
      IPdfCompiler,
      IConfigProvider,
      IQrCodeGenerator,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {}, {}, {}, {}, {})).toBeInstanceOf(GenerateSicilFisiUseCase);
  });
});
