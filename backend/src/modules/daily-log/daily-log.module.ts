import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { InternshipModule } from '../internship/internship.module';
import { DepartmentModule } from '../department/department.module';
import { CompanyModule } from '../company/company.module';
import { DailyLogController } from './daily-log.controller';
import { CreateDailyLogUseCase } from '../../application/use-cases/daily-log/create-daily-log.use-case';
import { ListDailyLogsUseCase } from '../../application/use-cases/daily-log/list-daily-logs.use-case';
import { UpdateDailyLogUseCase } from '../../application/use-cases/daily-log/update-daily-log.use-case';
import { GenerateStajDefteriUseCase } from '../../application/use-cases/daily-log/generate-staj-defteri.use-case';
import { DownloadDailyLogAttachmentUseCase } from '../../application/use-cases/daily-log/download-daily-log-attachment.use-case';
import { DailyLogRepository } from '../../infrastructure/repositories/daily-log.repository';
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity';
import { IDailyLogRepository } from '../../application/ports/daily-log.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { ICompanyRepository } from '../../application/ports/company.repository.port';
import { IDepartmentRepository } from '../../application/ports/department.repository.port';
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port';
import { IPdfCompiler } from '../../application/ports/pdf-compiler.port';
import { TypstCompilerService } from '../../infrastructure/services/typst-compiler.service';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { EnvConfigProvider } from '../../infrastructure/services/env-config-provider.service';
import { RolesGuard } from '../user/guards/roles.guard';
import { QrCodeService } from '../../infrastructure/services/qr-code.service';
import { IQrCodeGenerator } from '../../application/ports/qr-code-generator.port';

import { IFileStorage } from '../../application/ports/file-storage.port';
import { MinioFileStorageService } from '../../infrastructure/services/minio-file-storage.service';

@Module({
  imports: [
    AuthModule,
    InternshipModule,
    DepartmentModule,
    CompanyModule,
    TypeOrmModule.forFeature([DailyLogEntity]),
  ],
  controllers: [DailyLogController],
  providers: [
    { provide: IQrCodeGenerator, useClass: QrCodeService },
    { provide: IDailyLogRepository, useClass: DailyLogRepository },
    { provide: IFileStorage, useClass: MinioFileStorageService },
    { provide: IPdfCompiler, useClass: TypstCompilerService },
    { provide: IDateProvider, useClass: SystemDateProvider },
    { provide: IConfigProvider, useClass: EnvConfigProvider },
    {
      provide: CreateDailyLogUseCase,
      useFactory: (
        dailyLogRepository: IDailyLogRepository,
        internshipRepository: IInternshipRepository,
        dateProvider: IDateProvider,
      ) => new CreateDailyLogUseCase(dailyLogRepository, internshipRepository, dateProvider),
      inject: [IDailyLogRepository, IInternshipRepository, IDateProvider],
    },
    {
      provide: ListDailyLogsUseCase,
      useFactory: (dailyLogRepository: IDailyLogRepository, internshipRepository: IInternshipRepository) =>
        new ListDailyLogsUseCase(dailyLogRepository, internshipRepository),
      inject: [IDailyLogRepository, IInternshipRepository],
    },
    {
      provide: DownloadDailyLogAttachmentUseCase,
      useFactory: (dailyLogRepository: IDailyLogRepository, fileStorage: IFileStorage) =>
        new DownloadDailyLogAttachmentUseCase(dailyLogRepository, fileStorage),
      inject: [IDailyLogRepository, IFileStorage],
    },
    {
      provide: UpdateDailyLogUseCase,
      useFactory: (
        dailyLogRepository: IDailyLogRepository,
        internshipRepository: IInternshipRepository,
        dateProvider: IDateProvider,
      ) => new UpdateDailyLogUseCase(dailyLogRepository, internshipRepository, dateProvider),
      inject: [IDailyLogRepository, IInternshipRepository, IDateProvider],
    },
    {
      provide: GenerateStajDefteriUseCase,
      useFactory: (
        dailyLogRepository: IDailyLogRepository,
        internshipRepository: IInternshipRepository,
        userRepository: IUserRepository,
        companyRepository: ICompanyRepository,
        departmentRepository: IDepartmentRepository,
        evaluationRepository: IEmployerEvaluationRepository,
        pdfCompiler: IPdfCompiler,
        config: IConfigProvider,
        qrCodeGenerator: IQrCodeGenerator,
      ) => new GenerateStajDefteriUseCase(
        dailyLogRepository,
        internshipRepository,
        userRepository,
        companyRepository,
        departmentRepository,
        evaluationRepository,
        pdfCompiler,
        config,
        qrCodeGenerator,
      ),
      inject: [
        IDailyLogRepository,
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
    RolesGuard,
  ],
  exports: [IDailyLogRepository],
})
export class DailyLogModule {}
