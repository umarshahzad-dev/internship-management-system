import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { InternshipModule } from '../internship/internship.module';
import { CompanyModule } from '../company/company.module';
import { EmployerEvaluationController } from './employer-evaluation.controller';
import { PublicEmployerEvaluationController } from './public-employer-evaluation.controller';
import { EmployerTokenEntity } from '../../infrastructure/database/entities/employer-token.entity';
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity';
import { EmployerTokenRepository } from '../../infrastructure/repositories/employer-token.repository';
import { EmployerEvaluationRepository } from '../../infrastructure/repositories/employer-evaluation.repository';
import { IEmployerTokenRepository } from '../../application/ports/employer-token.repository.port';
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { ICompanyRepository } from '../../application/ports/company.repository.port';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { MinioFileStorageService } from '../../infrastructure/services/minio-file-storage.service';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service';
import { GenerateEvaluationLinkUseCase } from '../../application/use-cases/employer-evaluation/generate-evaluation-link.use-case';
import { ValidateEmployerTokenUseCase } from '../../application/use-cases/employer-evaluation/validate-employer-token.use-case';
import { SubmitDigitalEvaluationUseCase } from '../../application/use-cases/employer-evaluation/submit-digital-evaluation.use-case';
import { CreateManualEvaluationUseCase } from '../../application/use-cases/employer-evaluation/create-manual-evaluation.use-case';
import { GetEmployerEvaluationUseCase } from '../../application/use-cases/employer-evaluation/get-employer-evaluation.use-case';
import { RolesGuard } from '../user/guards/roles.guard';
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity';
import { DailyLogRepository } from '../../infrastructure/repositories/daily-log.repository';
import { IDailyLogRepository } from '../../application/ports/daily-log.repository.port';
import { GetEmployerEvaluationDailyLogsUseCase } from '../../application/use-cases/employer-evaluation/get-employer-evaluation-daily-logs.use-case';

@Module({
  imports: [
    AuthModule,
    InternshipModule,
    CompanyModule,
    TypeOrmModule.forFeature([
      EmployerTokenEntity,
      EmployerEvaluationEntity,
      DailyLogEntity,
    ]),
  ],
  controllers: [
    EmployerEvaluationController,
    PublicEmployerEvaluationController,
  ],
  providers: [
    { provide: IEmployerTokenRepository, useClass: EmployerTokenRepository },
    {
      provide: IEmployerEvaluationRepository,
      useClass: EmployerEvaluationRepository,
    },
    { provide: IFileStorage, useClass: MinioFileStorageService },
    { provide: IDateProvider, useClass: SystemDateProvider },
    { provide: IDailyLogRepository, useClass: DailyLogRepository },
    {
      provide: GenerateEvaluationLinkUseCase,
      useFactory: (
        tokens: IEmployerTokenRepository,
        internships: IInternshipRepository,
        dates: IDateProvider,
      ) => new GenerateEvaluationLinkUseCase(tokens, internships, dates),
      inject: [IEmployerTokenRepository, IInternshipRepository, IDateProvider],
    },
    {
      provide: ValidateEmployerTokenUseCase,
      useFactory: (
        tokens: IEmployerTokenRepository,
        internships: IInternshipRepository,
        companies: ICompanyRepository,
        users: IUserRepository,
      ) => new ValidateEmployerTokenUseCase(tokens, internships, companies, users),
      inject: [IEmployerTokenRepository, IInternshipRepository, ICompanyRepository, IUserRepository],
    },
    {
      provide: SubmitDigitalEvaluationUseCase,
      useFactory: (
        tokens: IEmployerTokenRepository,
        evaluations: IEmployerEvaluationRepository,
        internships: IInternshipRepository,
        dates: IDateProvider,
      ) => new SubmitDigitalEvaluationUseCase(tokens, evaluations, internships, dates),
      inject: [
        IEmployerTokenRepository,
        IEmployerEvaluationRepository,
        IInternshipRepository,
        IDateProvider,
      ],
    },
    {
      provide: CreateManualEvaluationUseCase,
      useFactory: (
        evaluations: IEmployerEvaluationRepository,
        internships: IInternshipRepository,
        storage: IFileStorage,
        dates: IDateProvider,
      ) => new CreateManualEvaluationUseCase(evaluations, internships, storage, dates),
      inject: [IEmployerEvaluationRepository, IInternshipRepository, IFileStorage, IDateProvider],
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
    RolesGuard,
  ],
  exports: [IEmployerEvaluationRepository],
})
export class EmployerEvaluationModule {}
