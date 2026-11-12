import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { CompanyModule } from '../company/company.module';
import { InternshipController } from './internship.controller';
import { PublicInternshipController } from './public-internship.controller';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { DocumentTypeEntity } from '../../infrastructure/database/entities/document-type.entity';
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity';
import { EmployerTokenEntity } from '../../infrastructure/database/entities/employer-token.entity';
import { CompanyEntity } from '../../infrastructure/database/entities/company.entity';
import { SgkTrackingEntity } from '../../infrastructure/database/entities/sgk-tracking.entity';
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity';
import { InternshipRepository } from '../../infrastructure/repositories/internship.repository';
import { InternshipStatusHistoryRepository } from '../../infrastructure/repositories/internship-status-history.repository';
import { DocumentTypeRepository } from '../../infrastructure/repositories/document-type.repository';
import { ApplicationDocumentRepository } from '../../infrastructure/repositories/application-document.repository';
import { EmployerTokenRepository } from '../../infrastructure/repositories/employer-token.repository';
import { CompanyRepository } from '../../infrastructure/repositories/company.repository';
import { SgkTrackingRepository } from '../../infrastructure/repositories/sgk-tracking.repository';
import { EmployerEvaluationRepository } from '../../infrastructure/repositories/employer-evaluation.repository';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { IInternshipStatusHistoryRepository } from '../../application/ports/internship-status-history.repository.port';
import { IDocumentTypeRepository } from '../../application/ports/document-type.repository.port';
import { IApplicationDocumentRepository } from '../../application/ports/application-document.repository.port';
import { IEmployerTokenRepository } from '../../application/ports/employer-token.repository.port';
import { ICompanyRepository } from '../../application/ports/company.repository.port';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { IDepartmentRepository } from '../../application/ports/department.repository.port';
import { ISgkTrackingRepository } from '../../application/ports/sgk-tracking.repository.port';
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port';
import { ITokenGenerator } from '../../application/ports/token-generator.port';
import { IEmailSender } from '../../application/ports/email-sender.port';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IPdfCompiler } from '../../application/ports/pdf-compiler.port';
import { CreateDraftInternshipUseCase } from '../../application/use-cases/internship/create-draft-internship.use-case';
import { ListInternshipsUseCase } from '../../application/use-cases/internship/list-internships.use-case';
import { GetInternshipUseCase } from '../../application/use-cases/internship/get-internship.use-case';
import { UpdateDraftInternshipUseCase } from '../../application/use-cases/internship/update-draft-internship.use-case';
import { SubmitInternshipUseCase } from '../../application/use-cases/internship/submit-internship.use-case';
import { WithdrawInternshipUseCase } from '../../application/use-cases/internship/withdraw-internship.use-case';
import { ApproveInternshipUseCase } from '../../application/use-cases/internship/approve-internship.use-case';
import { RejectInternshipUseCase } from '../../application/use-cases/internship/reject-internship.use-case';
import { RequestRevisionInternshipUseCase } from '../../application/use-cases/internship/request-revision-internship.use-case';
import { GetInternshipHistoryUseCase } from '../../application/use-cases/internship/get-internship-history.use-case';
import { EmployerApproveApplicationUseCase } from '../../application/use-cases/internship/employer-approve-application.use-case';
import { CompleteInternshipUseCase } from '../../application/use-cases/internship/complete-internship.use-case';
import { IInternshipCompletionPersistence } from '../../application/ports/internship-completion-persistence.port';
import { TypeOrmInternshipCompletionPersistence } from '../../infrastructure/repositories/typeorm-internship-completion-persistence';
import { FinalizeInternshipUseCase } from '../../application/use-cases/internship/finalize-internship.use-case';
import { VerifyInternshipSignatureUseCase } from '../../application/use-cases/internship/verify-internship-signature.use-case';
import { GenerateApplicationFormUseCase } from '../../application/use-cases/internship/generate-application-form.use-case';
import { GenerateZorunluStajBelgesiUseCase } from '../../application/use-cases/internship/generate-zorunlu-staj-belgesi.use-case';
import { GenerateSicilFisiUseCase } from '../../application/use-cases/internship/generate-sicil-fisi.use-case';
import { VerifyZorunluStajBelgesiUseCase } from '../../application/use-cases/internship/verify-zorunlu-staj-belgesi.use-case';
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service';
import { EnvConfigProvider } from '../../infrastructure/services/env-config-provider.service';
import { CryptoTokenGeneratorService } from '../../infrastructure/services/crypto-token-generator.service';
import { TypstCompilerService } from '../../infrastructure/services/typst-compiler.service';
import { RolesGuard } from '../user/guards/roles.guard';

import { IFileStorage } from '../../application/ports/file-storage.port';
import { MinioFileStorageService } from '../../infrastructure/services/minio-file-storage.service';
import { DownloadApplicationDocumentUseCase } from '../../application/use-cases/application-document/download-application-document.use-case';
import { ListApplicationDocumentsUseCase } from '../../application/use-cases/application-document/list-application-documents.use-case';
import { AcceptApplicationDocumentUseCase } from '../../application/use-cases/application-document/accept-application-document.use-case';
import { RejectApplicationDocumentUseCase } from '../../application/use-cases/application-document/reject-application-document.use-case';
import { UploadApplicationDocumentUseCase } from '../../application/use-cases/application-document/upload-application-document.use-case';
import { DepartmentModule } from '../department/department.module';
import { QrCodeService } from '../../infrastructure/services/qr-code.service';
import { IQrCodeGenerator } from '../../application/ports/qr-code-generator.port';
import { ILocalFileReader } from '../../application/ports/local-file-reader.port';
import { NodeLocalFileReader } from '../../infrastructure/services/node-local-file-reader.service';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { NestApplicationLogger } from '../../infrastructure/services/nest-application-logger.service';

@Module({
  imports: [
    AuthModule,
    CompanyModule,
    DepartmentModule,
    TypeOrmModule.forFeature([
      InternshipEntity,
      InternshipStatusHistoryEntity,
      DocumentTypeEntity,
      ApplicationDocumentEntity,
      EmployerTokenEntity,
      CompanyEntity,
      SgkTrackingEntity,
      EmployerEvaluationEntity,
    ]),
  ],
  controllers: [InternshipController, PublicInternshipController],
  providers: [
    { provide: IQrCodeGenerator, useClass: QrCodeService },
    { provide: ILocalFileReader, useClass: NodeLocalFileReader },
    { provide: IInternshipRepository, useClass: InternshipRepository },
    {
      provide: IInternshipStatusHistoryRepository,
      useClass: InternshipStatusHistoryRepository,
    },
    { provide: IDocumentTypeRepository, useClass: DocumentTypeRepository },
    {
      provide: IApplicationDocumentRepository,
      useClass: ApplicationDocumentRepository,
    },
    { provide: IEmployerTokenRepository, useClass: EmployerTokenRepository },
    { provide: ICompanyRepository, useClass: CompanyRepository },
    { provide: ISgkTrackingRepository, useClass: SgkTrackingRepository },
    {
      provide: IEmployerEvaluationRepository,
      useClass: EmployerEvaluationRepository,
    },
    { provide: ITokenGenerator, useClass: CryptoTokenGeneratorService },
    { provide: IConfigProvider, useClass: EnvConfigProvider },
    { provide: IDateProvider, useClass: SystemDateProvider },
    { provide: IApplicationLogger, useClass: NestApplicationLogger },
    {
      provide: IInternshipCompletionPersistence,
      useClass: TypeOrmInternshipCompletionPersistence,
    },
    { provide: IFileStorage, useClass: MinioFileStorageService },
    { provide: IPdfCompiler, useClass: TypstCompilerService },
    {
      provide: ListApplicationDocumentsUseCase,
      useFactory: (
        documents: IApplicationDocumentRepository,
        internships: IInternshipRepository,
        documentTypes: IDocumentTypeRepository,
      ) => new ListApplicationDocumentsUseCase(documents, internships, documentTypes),
      inject: [IApplicationDocumentRepository, IInternshipRepository, IDocumentTypeRepository],
    },
    {
      provide: AcceptApplicationDocumentUseCase,
      useFactory: (
        documents: IApplicationDocumentRepository,
        internships: IInternshipRepository,
        dates: IDateProvider,
      ) => new AcceptApplicationDocumentUseCase(documents, internships, dates),
      inject: [IApplicationDocumentRepository, IInternshipRepository, IDateProvider],
    },
    {
      provide: RejectApplicationDocumentUseCase,
      useFactory: (
        documents: IApplicationDocumentRepository,
        internships: IInternshipRepository,
        dates: IDateProvider,
      ) => new RejectApplicationDocumentUseCase(documents, internships, dates),
      inject: [IApplicationDocumentRepository, IInternshipRepository, IDateProvider],
    },
    {
      provide: UploadApplicationDocumentUseCase,
      useFactory: (
        documents: IApplicationDocumentRepository,
        internships: IInternshipRepository,
        documentTypes: IDocumentTypeRepository,
        storage: IFileStorage,
        dates: IDateProvider,
      ) => new UploadApplicationDocumentUseCase(documents, internships, documentTypes, storage, dates),
      inject: [
        IApplicationDocumentRepository,
        IInternshipRepository,
        IDocumentTypeRepository,
        IFileStorage,
        IDateProvider,
      ],
    },
    {
      provide: DownloadApplicationDocumentUseCase,
      useFactory: (
        documents: IApplicationDocumentRepository,
        internships: IInternshipRepository,
        storage: IFileStorage,
      ) => new DownloadApplicationDocumentUseCase(documents, internships, storage),
      inject: [IApplicationDocumentRepository, IInternshipRepository, IFileStorage],
    },
    {
      provide: CreateDraftInternshipUseCase,
      useFactory: (internships: IInternshipRepository, dates: IDateProvider) =>
        new CreateDraftInternshipUseCase(internships, dates),
      inject: [IInternshipRepository, IDateProvider],
    },
    {
      provide: ListInternshipsUseCase,
      useFactory: (
        internships: IInternshipRepository,
        users: IUserRepository,
        companies: ICompanyRepository,
      ) => new ListInternshipsUseCase(internships, users, companies),
      inject: [IInternshipRepository, IUserRepository, ICompanyRepository],
    },
    {
      provide: GetInternshipUseCase,
      useFactory: (internships: IInternshipRepository) => new GetInternshipUseCase(internships),
      inject: [IInternshipRepository],
    },
    {
      provide: UpdateDraftInternshipUseCase,
      useFactory: (internships: IInternshipRepository, dates: IDateProvider) =>
        new UpdateDraftInternshipUseCase(internships, dates),
      inject: [IInternshipRepository, IDateProvider],
    },
    {
      provide: SubmitInternshipUseCase,
      useFactory: (
        internships: IInternshipRepository,
        tokens: IEmployerTokenRepository,
        companies: ICompanyRepository,
        documentTypes: IDocumentTypeRepository,
        documents: IApplicationDocumentRepository,
        tokenGenerator: ITokenGenerator,
        emailSender: IEmailSender,
        config: IConfigProvider,
        dates: IDateProvider,
        logger: IApplicationLogger,
      ) => new SubmitInternshipUseCase(
        internships, tokens, companies, documentTypes, documents, tokenGenerator, emailSender, config, dates, logger,
      ),
      inject: [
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
      ],
    },
    {
      provide: WithdrawInternshipUseCase,
      useFactory: (
        internships: IInternshipRepository,
        history: IInternshipStatusHistoryRepository,
        dates: IDateProvider,
      ) => new WithdrawInternshipUseCase(internships, history, dates),
      inject: [IInternshipRepository, IInternshipStatusHistoryRepository, IDateProvider],
    },
    {
      provide: ApproveInternshipUseCase,
      useFactory: (
        internships: IInternshipRepository,
        history: IInternshipStatusHistoryRepository,
        documents: IApplicationDocumentRepository,
        documentTypes: IDocumentTypeRepository,
        sgkTracking: ISgkTrackingRepository,
        dates: IDateProvider,
      ) => new ApproveInternshipUseCase(
        internships, history, documents, documentTypes, sgkTracking, dates,
      ),
      inject: [
        IInternshipRepository,
        IInternshipStatusHistoryRepository,
        IApplicationDocumentRepository,
        IDocumentTypeRepository,
        ISgkTrackingRepository,
        IDateProvider,
      ],
    },
    {
      provide: RejectInternshipUseCase,
      useFactory: (
        internships: IInternshipRepository,
        history: IInternshipStatusHistoryRepository,
        dates: IDateProvider,
      ) => new RejectInternshipUseCase(internships, history, dates),
      inject: [IInternshipRepository, IInternshipStatusHistoryRepository, IDateProvider],
    },
    {
      provide: RequestRevisionInternshipUseCase,
      useFactory: (
        internships: IInternshipRepository,
        history: IInternshipStatusHistoryRepository,
        dates: IDateProvider,
      ) => new RequestRevisionInternshipUseCase(internships, history, dates),
      inject: [IInternshipRepository, IInternshipStatusHistoryRepository, IDateProvider],
    },
    {
      provide: GetInternshipHistoryUseCase,
      useFactory: (
        history: IInternshipStatusHistoryRepository,
        internships: IInternshipRepository,
      ) => new GetInternshipHistoryUseCase(history, internships),
      inject: [IInternshipStatusHistoryRepository, IInternshipRepository],
    },
    {
      provide: EmployerApproveApplicationUseCase,
      useFactory: (
        tokens: IEmployerTokenRepository,
        internships: IInternshipRepository,
        companies: ICompanyRepository,
        dates: IDateProvider,
      ) => new EmployerApproveApplicationUseCase(tokens, internships, companies, dates),
      inject: [IEmployerTokenRepository, IInternshipRepository, ICompanyRepository, IDateProvider],
    },
    {
      provide: CompleteInternshipUseCase,
      useFactory: (
        internships: IInternshipRepository,
        history: IInternshipStatusHistoryRepository,
        tokens: IEmployerTokenRepository,
        companies: ICompanyRepository,
        tokenGenerator: ITokenGenerator,
        emailSender: IEmailSender,
        config: IConfigProvider,
        dates: IDateProvider,
        logger: IApplicationLogger,
        completion: IInternshipCompletionPersistence,
      ) => new CompleteInternshipUseCase(
        internships, history, tokens, companies, tokenGenerator, emailSender, config, dates, logger, completion,
      ),
      inject: [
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
      ],
    },
    {
      provide: FinalizeInternshipUseCase,
      useFactory: (
        internships: IInternshipRepository,
        history: IInternshipStatusHistoryRepository,
        dates: IDateProvider,
      ) => new FinalizeInternshipUseCase(internships, history, dates),
      inject: [IInternshipRepository, IInternshipStatusHistoryRepository, IDateProvider],
    },
    {
      provide: VerifyInternshipSignatureUseCase,
      useFactory: (
        internships: IInternshipRepository,
        users: IUserRepository,
        companies: ICompanyRepository,
        departments: IDepartmentRepository,
      ) => new VerifyInternshipSignatureUseCase(internships, users, companies, departments),
      inject: [IInternshipRepository, IUserRepository, ICompanyRepository, IDepartmentRepository],
    },
    {
      provide: GenerateApplicationFormUseCase,
      useFactory: (
        internships: IInternshipRepository,
        users: IUserRepository,
        companies: ICompanyRepository,
        departments: IDepartmentRepository,
        pdfCompiler: IPdfCompiler,
        config: IConfigProvider,
        qrCode: IQrCodeGenerator,
        localFileReader: ILocalFileReader,
        storage: IFileStorage,
      ) => new GenerateApplicationFormUseCase(
        internships, users, companies, departments, pdfCompiler, config, qrCode, localFileReader, storage,
      ),
      inject: [
        IInternshipRepository,
        IUserRepository,
        ICompanyRepository,
        IDepartmentRepository,
        IPdfCompiler,
        IConfigProvider,
        IQrCodeGenerator,
        ILocalFileReader,
        IFileStorage,
      ],
    },
    {
      provide: GenerateZorunluStajBelgesiUseCase,
      useFactory: (
        users: IUserRepository,
        departments: IDepartmentRepository,
        pdfCompiler: IPdfCompiler,
        dates: IDateProvider,
        config: IConfigProvider,
        qrCode: IQrCodeGenerator,
      ) => new GenerateZorunluStajBelgesiUseCase(users, departments, pdfCompiler, dates, config, qrCode),
      inject: [IUserRepository, IDepartmentRepository, IPdfCompiler, IDateProvider, IConfigProvider, IQrCodeGenerator],
    },
    {
      provide: GenerateSicilFisiUseCase,
      useFactory: (
        internships: IInternshipRepository,
        users: IUserRepository,
        companies: ICompanyRepository,
        departments: IDepartmentRepository,
        evaluations: IEmployerEvaluationRepository,
        pdfCompiler: IPdfCompiler,
        config: IConfigProvider,
        qrCode: IQrCodeGenerator,
      ) => new GenerateSicilFisiUseCase(
        internships, users, companies, departments, evaluations, pdfCompiler, config, qrCode,
      ),
      inject: [
        IInternshipRepository,
        IUserRepository,
        ICompanyRepository,
        IDepartmentRepository,
        IEmployerEvaluationRepository,
        IPdfCompiler,
        IConfigProvider,
        IQrCodeGenerator,
      ],
    },
    {
      provide: VerifyZorunluStajBelgesiUseCase,
      useFactory: (users: IUserRepository, departments: IDepartmentRepository) =>
        new VerifyZorunluStajBelgesiUseCase(users, departments),
      inject: [IUserRepository, IDepartmentRepository],
    },
    RolesGuard,
  ],
  exports: [
    IInternshipRepository,
    IInternshipStatusHistoryRepository,
    IDocumentTypeRepository,
    IApplicationDocumentRepository,
    IEmployerTokenRepository,
    ICompanyRepository,
    ISgkTrackingRepository,
    IEmployerEvaluationRepository,
  ],
})
export class InternshipModule {}
