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
import { DeleteDailyLogUseCase } from '../../application/use-cases/daily-log/delete-daily-log.use-case';
import { GenerateStajDefteriUseCase } from '../../application/use-cases/daily-log/generate-staj-defteri.use-case';
import { DownloadDailyLogAttachmentUseCase } from '../../application/use-cases/daily-log/download-daily-log-attachment.use-case';
import { DailyLogRepository } from '../../infrastructure/repositories/daily-log.repository';
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { IDailyLogRepository } from '../../application/ports/daily-log.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { ICompanyRepository } from '../../application/ports/company.repository.port';
import { IDepartmentRepository } from '../../application/ports/department.repository.port';
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port';
import { IPdfCompiler } from '../../application/ports/pdf-compiler.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { RolesGuard } from '../user/guards/roles.guard';
import { QrCodeService } from '../../infrastructure/services/qr-code.service';
import { IQrCodeGenerator } from '../../application/ports/qr-code-generator.port';

import { IFileStorage } from '../../application/ports/file-storage.port';
import { StorageModule } from '../../infrastructure/storage/storage.module';

@Module({
  imports: [
    AuthModule,
    InternshipModule,
    DepartmentModule,
    CompanyModule,
    StorageModule,
    TypeOrmModule.forFeature([DailyLogEntity, InternshipStatusHistoryEntity]),
  ],
  controllers: [DailyLogController],
  providers: [
    { provide: IQrCodeGenerator, useClass: QrCodeService },
    { provide: IDailyLogRepository, useClass: DailyLogRepository },
    {
      provide: CreateDailyLogUseCase,
      useFactory: (
        dailyLogRepository: IDailyLogRepository,
        internshipRepository: IInternshipRepository,
        dateProvider: IDateProvider,
        fileStorage: IFileStorage,
      ) => new CreateDailyLogUseCase(dailyLogRepository, internshipRepository, dateProvider, fileStorage),
      inject: [IDailyLogRepository, IInternshipRepository, IDateProvider, IFileStorage],
    },
    {
      provide: ListDailyLogsUseCase,
      useFactory: (dailyLogRepository: IDailyLogRepository, internshipRepository: IInternshipRepository) =>
        new ListDailyLogsUseCase(dailyLogRepository, internshipRepository),
      inject: [IDailyLogRepository, IInternshipRepository],
    },
    {
      provide: DownloadDailyLogAttachmentUseCase,
      useFactory: (
        dailyLogRepository: IDailyLogRepository,
        internshipRepository: IInternshipRepository,
        fileStorage: IFileStorage,
      ) => new DownloadDailyLogAttachmentUseCase(dailyLogRepository, internshipRepository, fileStorage),
      inject: [IDailyLogRepository, IInternshipRepository, IFileStorage],
    },
    {
      provide: UpdateDailyLogUseCase,
      useFactory: (
        dailyLogRepository: IDailyLogRepository,
        internshipRepository: IInternshipRepository,
        dateProvider: IDateProvider,
        fileStorage: IFileStorage,
      ) => new UpdateDailyLogUseCase(dailyLogRepository, internshipRepository, dateProvider, fileStorage),
      inject: [IDailyLogRepository, IInternshipRepository, IDateProvider, IFileStorage],
    },
    {
      provide: DeleteDailyLogUseCase,
      useFactory: (
        dailyLogRepository: IDailyLogRepository,
        internshipRepository: IInternshipRepository,
        fileStorage: IFileStorage,
      ) => new DeleteDailyLogUseCase(dailyLogRepository, internshipRepository, fileStorage),
      inject: [IDailyLogRepository, IInternshipRepository, IFileStorage],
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
  exports: [
    IDailyLogRepository,
    CreateDailyLogUseCase,
    UpdateDailyLogUseCase,
    DeleteDailyLogUseCase,
  ],
})
export class DailyLogModule {}
