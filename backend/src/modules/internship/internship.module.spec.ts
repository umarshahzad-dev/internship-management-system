import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IInternshipStatusHistoryRepository } from '../../application/ports/internship-status-history.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { ICompanyRepository } from '../../application/ports/company.repository.port';
import { CompanyModule } from '../company/company.module';
import { AuthModule } from '../auth/auth.module';
import { DocumentTypeModule } from '../document-type/document-type.module';
import { ListInternshipsUseCase } from '../../application/use-cases/internship/list-internships.use-case';
import { VerifyInternshipSignatureUseCase } from '../../application/use-cases/internship/verify-internship-signature.use-case';
import { VerifyZorunluStajBelgesiUseCase } from '../../application/use-cases/internship/verify-zorunlu-staj-belgesi.use-case';
import { IDepartmentRepository } from '../../application/ports/department.repository.port';
import { IApplicationDocumentRepository } from '../../application/ports/application-document.repository.port';
import { IDocumentTypeRepository } from '../../application/ports/document-type.repository.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { DownloadApplicationDocumentUseCase } from '../../application/use-cases/application-document/download-application-document.use-case';
import { ListApplicationDocumentsUseCase } from '../../application/use-cases/application-document/list-application-documents.use-case';
import { AcceptApplicationDocumentUseCase } from '../../application/use-cases/application-document/accept-application-document.use-case';
import { RejectApplicationDocumentUseCase } from '../../application/use-cases/application-document/reject-application-document.use-case';
import { UploadApplicationDocumentUseCase } from '../../application/use-cases/application-document/upload-application-document.use-case';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { GetInternshipUseCase } from '../../application/use-cases/internship/get-internship.use-case';
import { GetInternshipHistoryUseCase } from '../../application/use-cases/internship/get-internship-history.use-case';
import { CompleteInternshipUseCase } from '../../application/use-cases/internship/complete-internship.use-case';
import { IEmployerTokenRepository } from '../../application/ports/employer-token.repository.port';
import { ITokenGenerator } from '../../application/ports/token-generator.port';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { IEmailSender } from '../../application/ports/email-sender.port';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { IInternshipCompletionPersistence } from '../../application/ports/internship-completion-persistence.port';
import { FinalizeInternshipUseCase } from '../../application/use-cases/internship/finalize-internship.use-case';
import { CreateDraftInternshipUseCase } from '../../application/use-cases/internship/create-draft-internship.use-case';
import { UpdateDraftInternshipUseCase } from '../../application/use-cases/internship/update-draft-internship.use-case';
import { WithdrawInternshipUseCase } from '../../application/use-cases/internship/withdraw-internship.use-case';
import { ApproveInternshipUseCase } from '../../application/use-cases/internship/approve-internship.use-case';
import { ISgkTrackingRepository } from '../../application/ports/sgk-tracking.repository.port';
import { RejectInternshipUseCase } from '../../application/use-cases/internship/reject-internship.use-case';
import { RequestRevisionInternshipUseCase } from '../../application/use-cases/internship/request-revision-internship.use-case';
import { SubmitInternshipUseCase } from '../../application/use-cases/internship/submit-internship.use-case';
import { EmployerApproveApplicationUseCase } from '../../application/use-cases/internship/employer-approve-application.use-case';
import { GenerateApplicationFormUseCase } from '../../application/use-cases/internship/generate-application-form.use-case';
import { GenerateZorunluStajBelgesiUseCase } from '../../application/use-cases/internship/generate-zorunlu-staj-belgesi.use-case';
import { GenerateSicilFisiUseCase } from '../../application/use-cases/internship/generate-sicil-fisi.use-case';
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port';
import { IPdfCompiler } from '../../application/ports/pdf-compiler.port';
import { IQrCodeGenerator } from '../../application/ports/qr-code-generator.port';
import { ILocalFileReader } from '../../application/ports/local-file-reader.port';
import { InternshipModule } from './internship.module';

describe('InternshipModule application wiring', () => {
  it('reuses the AuthModule token generator instead of registering a duplicate', () => {
    const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, InternshipModule) as unknown[];
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
    }>;

    expect(imports).toContain(AuthModule);
    expect(providers.some((provider) => provider.provide === ITokenGenerator)).toBe(false);
  });

  it('exports its canonical internship completion persistence adapter', () => {
    const exports = Reflect.getMetadata(MODULE_METADATA.EXPORTS, InternshipModule) as unknown[];

    expect(exports).toContain(IInternshipCompletionPersistence);
  });

  it('reuses the DocumentTypeModule adapter instead of registering or exporting a duplicate', () => {
    const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, InternshipModule) as unknown[];
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
    }>;
    const exports = Reflect.getMetadata(MODULE_METADATA.EXPORTS, InternshipModule) as unknown[];

    expect(imports).toContain(DocumentTypeModule);
    expect(providers.some((provider) => provider.provide === IDocumentTypeRepository)).toBe(false);
    expect(exports).not.toContain(IDocumentTypeRepository);
  });

  it('reuses the CompanyModule adapter instead of registering a duplicate', () => {
    const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, InternshipModule) as unknown[];
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
    }>;
    const exports = Reflect.getMetadata(MODULE_METADATA.EXPORTS, InternshipModule) as unknown[];

    expect(imports).toContain(CompanyModule);
    expect(providers.some((provider) => provider.provide === ICompanyRepository)).toBe(false);
    expect(exports).toContain(CompanyModule);
    expect(exports).not.toContain(ICompanyRepository);
  });

  it('constructs application-document uploads from their existing repository, storage, and clock ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === UploadApplicationDocumentUseCase);

    expect(binding?.inject).toEqual([
      IApplicationDocumentRepository, IInternshipRepository, IDocumentTypeRepository, IFileStorage, IDateProvider,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {}, {})).toBeInstanceOf(UploadApplicationDocumentUseCase);
  });

  it('constructs application-document acceptance from its existing repository and clock ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (documents: unknown, internships: unknown, dates: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === AcceptApplicationDocumentUseCase);

    expect(binding?.inject).toEqual([IApplicationDocumentRepository, IInternshipRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(AcceptApplicationDocumentUseCase);
  });

  it('constructs application-document rejection from its existing repository and clock ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (documents: unknown, internships: unknown, dates: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === RejectApplicationDocumentUseCase);

    expect(binding?.inject).toEqual([IApplicationDocumentRepository, IInternshipRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(RejectApplicationDocumentUseCase);
  });

  it('constructs application-document lists from their existing repository ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (documents: unknown, internships: unknown, documentTypes: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ListApplicationDocumentsUseCase);

    expect(binding?.inject).toEqual([
      IApplicationDocumentRepository, IInternshipRepository, IDocumentTypeRepository,
    ]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(ListApplicationDocumentsUseCase);
  });

  it('constructs application-document downloads from their existing repository and storage ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (documents: unknown, internships: unknown, storage: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === DownloadApplicationDocumentUseCase);

    expect(binding?.inject).toEqual([IApplicationDocumentRepository, IInternshipRepository, IFileStorage]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(DownloadApplicationDocumentUseCase);
  });

  it('constructs mandatory-letter verification from its existing repository ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (users: unknown, departments: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === VerifyZorunluStajBelgesiUseCase);

    expect(binding?.inject).toEqual([IUserRepository, IDepartmentRepository]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(VerifyZorunluStajBelgesiUseCase);
  });

  it('constructs public signature verification from its existing repository ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === VerifyInternshipSignatureUseCase);

    expect(binding?.inject).toEqual([
      IInternshipRepository, IUserRepository, ICompanyRepository, IDepartmentRepository,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {})).toBeInstanceOf(VerifyInternshipSignatureUseCase);
  });

  it('constructs internship lists from their existing repository ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (internships: unknown, users: unknown, companies: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ListInternshipsUseCase);

    expect(binding?.inject).toEqual([IInternshipRepository, IUserRepository, ICompanyRepository]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(ListInternshipsUseCase);
  });

  it('constructs internship detail queries from the existing repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (internships: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GetInternshipUseCase);

    expect(binding?.inject).toEqual([IInternshipRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(GetInternshipUseCase);
  });

  it('constructs internship history queries from their existing repository ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (history: unknown, internships: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GetInternshipHistoryUseCase);

    expect(binding?.inject).toEqual([IInternshipStatusHistoryRepository, IInternshipRepository]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(GetInternshipHistoryUseCase);
  });

  it('constructs internship completion from its existing ports and transaction adapter', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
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

  it('constructs internship finalization from its existing repository and clock ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === FinalizeInternshipUseCase);

    expect(binding?.inject).toEqual([
      IInternshipRepository,
      IInternshipStatusHistoryRepository,
      IDateProvider,
    ]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(FinalizeInternshipUseCase);
  });

  it('constructs draft creation from its existing repository and clock ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === CreateDraftInternshipUseCase);

    expect(binding?.inject).toEqual([IInternshipRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(CreateDraftInternshipUseCase);
  });

  it('constructs draft updates from their existing repository and clock ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === UpdateDraftInternshipUseCase);

    expect(binding?.inject).toEqual([IInternshipRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(UpdateDraftInternshipUseCase);
  });

  it('constructs withdrawal from its existing repository and clock ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === WithdrawInternshipUseCase);

    expect(binding?.inject).toEqual([
      IInternshipRepository,
      IInternshipStatusHistoryRepository,
      IDateProvider,
    ]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(WithdrawInternshipUseCase);
  });

  it('constructs academic approval from its existing workflow ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ApproveInternshipUseCase);

    expect(binding?.inject).toEqual([
      IInternshipRepository,
      IInternshipStatusHistoryRepository,
      IApplicationDocumentRepository,
      IDocumentTypeRepository,
      ISgkTrackingRepository,
      IDateProvider,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {}, {}, {})).toBeInstanceOf(ApproveInternshipUseCase);
  });

  it('constructs rejection from its existing repository and clock ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === RejectInternshipUseCase);

    expect(binding?.inject).toEqual([
      IInternshipRepository,
      IInternshipStatusHistoryRepository,
      IDateProvider,
    ]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(RejectInternshipUseCase);
  });

  it('constructs revision requests from their existing repository and clock ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === RequestRevisionInternshipUseCase);

    expect(binding?.inject).toEqual([
      IInternshipRepository,
      IInternshipStatusHistoryRepository,
      IDateProvider,
    ]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(RequestRevisionInternshipUseCase);
  });

  it('constructs submission from its existing workflow and logging ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === SubmitInternshipUseCase);

    expect(binding?.inject).toEqual([
      IInternshipRepository,
      IEmployerTokenRepository,
      ICompanyRepository,
      IDocumentTypeRepository,
      IApplicationDocumentRepository,
      ITokenGenerator,
      IEmailSender,
      IConfigProvider,
      IDateProvider,
      IApplicationLogger,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {}, {}, {}, {}, {}, {}, {})).toBeInstanceOf(SubmitInternshipUseCase);
  });

  it('constructs employer approval from its existing repository and clock ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === EmployerApproveApplicationUseCase);

    expect(binding?.inject).toEqual([
      IEmployerTokenRepository,
      IInternshipRepository,
      ICompanyRepository,
      IDateProvider,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {})).toBeInstanceOf(EmployerApproveApplicationUseCase);
  });

  it('constructs application-form generation from existing PDF and file ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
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
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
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
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, InternshipModule) as Array<{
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
