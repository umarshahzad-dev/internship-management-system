import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { InternshipModule } from '../internship/internship.module';
import { CompanyModule } from '../company/company.module';
import { DailyLogModule } from '../daily-log/daily-log.module';
import { EmployerEvaluationController } from './employer-evaluation.controller';
import { PublicEmployerEvaluationController } from './public-employer-evaluation.controller';
import { IEmployerTokenRepository } from '../../application/ports/employer-token.repository.port';
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { ICompanyRepository } from '../../application/ports/company.repository.port';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { IDigitalEvaluationPersistence } from '../../application/ports/digital-evaluation-persistence.port';
import { TypeOrmDigitalEvaluationPersistence } from '../../infrastructure/repositories/typeorm-digital-evaluation-persistence';
import { IUnitOfWork } from '../../application/ports/unit-of-work.port';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../../infrastructure/database/entities/employer-token.entity';
import { StorageModule } from '../../infrastructure/storage/storage.module';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { ITokenGenerator } from '../../application/ports/token-generator.port';
import { GenerateEvaluationLinkUseCase } from '../../application/use-cases/employer-evaluation/generate-evaluation-link.use-case';
import { ResendEmployerEvaluationLinkUseCase } from '../../application/use-cases/employer-evaluation/resend-employer-evaluation-link.use-case';
import { ValidateEmployerTokenUseCase } from '../../application/use-cases/employer-evaluation/validate-employer-token.use-case';
import { SubmitDigitalEvaluationUseCase } from '../../application/use-cases/employer-evaluation/submit-digital-evaluation.use-case';
import { CreateManualEvaluationUseCase } from '../../application/use-cases/employer-evaluation/create-manual-evaluation.use-case';
import { GetEmployerEvaluationUseCase } from '../../application/use-cases/employer-evaluation/get-employer-evaluation.use-case';
import { RolesGuard } from '../user/guards/roles.guard';
import { IDailyLogRepository } from '../../application/ports/daily-log.repository.port';
import { GetEmployerEvaluationDailyLogsUseCase } from '../../application/use-cases/employer-evaluation/get-employer-evaluation-daily-logs.use-case';
import { DownloadEmployerEvaluationDailyLogAttachmentUseCase } from '../../application/use-cases/employer-evaluation/download-employer-evaluation-daily-log-attachment.use-case';

@Module({
  imports: [
    AuthModule,
    InternshipModule,
    CompanyModule,
    DailyLogModule,
    StorageModule,
    TypeOrmModule.forFeature([
      InternshipEntity,
      InternshipStatusHistoryEntity,
      EmployerEvaluationEntity,
      EmployerTokenEntity,
    ]),
  ],
  controllers: [
    EmployerEvaluationController,
    PublicEmployerEvaluationController,
  ],
  providers: [
    {
      provide: IDigitalEvaluationPersistence,
      useClass: TypeOrmDigitalEvaluationPersistence,
    },
    {
      provide: GenerateEvaluationLinkUseCase,
      useFactory: (
        tokens: IEmployerTokenRepository,
        internships: IInternshipRepository,
        dates: IDateProvider,
        evaluations: IEmployerEvaluationRepository,
      ) => new GenerateEvaluationLinkUseCase(tokens, internships, dates, evaluations),
      inject: [
        IEmployerTokenRepository,
        IInternshipRepository,
        IDateProvider,
        IEmployerEvaluationRepository,
      ],
    },
    {
      provide: ValidateEmployerTokenUseCase,
      useFactory: (
        tokens: IEmployerTokenRepository,
        internships: IInternshipRepository,
        companies: ICompanyRepository,
        users: IUserRepository,
        evaluations: IEmployerEvaluationRepository,
      ) => new ValidateEmployerTokenUseCase(tokens, internships, companies, users, evaluations),
      inject: [
        IEmployerTokenRepository,
        IInternshipRepository,
        ICompanyRepository,
        IUserRepository,
        IEmployerEvaluationRepository,
      ],
    },
    {
      provide: SubmitDigitalEvaluationUseCase,
      useFactory: (
        tokens: IEmployerTokenRepository,
        evaluations: IEmployerEvaluationRepository,
        internships: IInternshipRepository,
        dates: IDateProvider,
        persistence: IDigitalEvaluationPersistence,
      ) => new SubmitDigitalEvaluationUseCase(tokens, evaluations, internships, dates, persistence),
      inject: [
        IEmployerTokenRepository,
        IEmployerEvaluationRepository,
        IInternshipRepository,
        IDateProvider,
        IDigitalEvaluationPersistence,
      ],
    },
    {
      provide: CreateManualEvaluationUseCase,
      useFactory: (
        unitOfWork: IUnitOfWork,
        storage: IFileStorage,
        dates: IDateProvider,
      ) => new CreateManualEvaluationUseCase(unitOfWork, storage, dates),
      inject: [IUnitOfWork, IFileStorage, IDateProvider],
    },
    {
      provide: ResendEmployerEvaluationLinkUseCase,
      useFactory: (
        unitOfWork: IUnitOfWork,
        tokenGenerator: ITokenGenerator,
        configProvider: IConfigProvider,
        dates: IDateProvider,
        logger: IApplicationLogger,
      ) =>
        new ResendEmployerEvaluationLinkUseCase(
          unitOfWork,
          tokenGenerator,
          configProvider,
          dates,
          logger,
        ),
      inject: [
        IUnitOfWork,
        ITokenGenerator,
        IConfigProvider,
        IDateProvider,
        IApplicationLogger,
      ],
    },
    {
      provide: GetEmployerEvaluationUseCase,
      useFactory: (
        evaluations: IEmployerEvaluationRepository,
        internships: IInternshipRepository,
      ) => new GetEmployerEvaluationUseCase(evaluations, internships),
      inject: [IEmployerEvaluationRepository, IInternshipRepository],
    },
    {
      provide: GetEmployerEvaluationDailyLogsUseCase,
      useFactory: (
        validateToken: ValidateEmployerTokenUseCase,
        dailyLogs: IDailyLogRepository,
      ) => new GetEmployerEvaluationDailyLogsUseCase(validateToken, dailyLogs),
      inject: [ValidateEmployerTokenUseCase, IDailyLogRepository],
    },
    {
      provide: DownloadEmployerEvaluationDailyLogAttachmentUseCase,
      useFactory: (
        validateToken: ValidateEmployerTokenUseCase,
        dailyLogs: IDailyLogRepository,
        storage: IFileStorage,
      ) => new DownloadEmployerEvaluationDailyLogAttachmentUseCase(validateToken, dailyLogs, storage),
      inject: [ValidateEmployerTokenUseCase, IDailyLogRepository, IFileStorage],
    },
    RolesGuard,
  ],
  exports: [CreateManualEvaluationUseCase, ResendEmployerEvaluationLinkUseCase],
})
export class EmployerEvaluationModule {}
