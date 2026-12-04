import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { DepartmentModule } from './modules/department/department.module';
import { UserModule } from './modules/user/user.module';
import { CompanyModule } from './modules/company/company.module';
import { AcademicCalendarModule } from './modules/calendar/academic-calendar.module';
import { HolidayModule } from './modules/holiday/holiday.module';
import { DocumentTypeModule } from './modules/document-type/document-type.module';
import { ApplicationDocumentModule } from './modules/application-document/application-document.module';
import { InternshipModule } from './modules/internship/internship.module';
import { DailyLogModule } from './modules/daily-log/daily-log.module';
import { SgkModule } from './modules/sgk/sgk.module';
import { EmployerEvaluationModule } from './modules/employer-evaluation/employer-evaluation.module';
import { ScoringModule } from './modules/scoring/scoring.module';
import { NotificationModule } from './modules/notification/notification.module';
import { AuditModule } from './modules/audit/audit.module';
import { SystemConfigModule } from './modules/system-config/system-config.module';
import { AuditInterceptor } from './infrastructure/interceptors/audit.interceptor';
import { ReportModule } from './modules/report/report.module';
import { SeedModule } from './seed/seed.module';
import { AnnouncementModule } from './modules/announcement/announcement.module';
import { AdminModule } from './modules/admin/admin.module';
import { AcademicModule } from './modules/academic/academic.module';
import { StudentModule } from './modules/student/student.module';
import { StudentFileModule } from './modules/student-file/student-file.module';
import { CorrelationIdMiddleware } from './common/middleware/correlation-id.middleware';
import { MaintenanceModeMiddleware } from './common/middleware/maintenance-mode.middleware';
import { PlatformModule } from './infrastructure/platform/platform.module';
import { StorageModule } from './infrastructure/storage/storage.module';
import { DATABASE_MIGRATIONS } from './infrastructure/database/migrations';
import { AuthGuard } from './modules/auth/guards/auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [`.env.${process.env.NODE_ENV || 'development'}`, '.env'],
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const isProd = configService.get('NODE_ENV') === 'production';
        return {
          type: 'postgres',
          host: configService.get('DB_HOST', 'localhost'),
          port: configService.get<number>('DB_PORT', 5432),
          username: configService.get('DB_USER', 'postgres'),
          password: isProd
            ? configService.get<string>('DB_PASSWORD')
            : configService.get('DB_PASSWORD', 'postgres'),
          database: configService.get('DB_NAME', 'imas'),
          autoLoadEntities: true,
          synchronize: !isProd,
          migrations: DATABASE_MIGRATIONS,
          migrationsRun: configService.get('RUN_MIGRATIONS') === 'true',
        };
      },
    }),
    PlatformModule,
    StorageModule,
    AuthModule,
    DepartmentModule,
    UserModule,
    CompanyModule,
    AcademicCalendarModule,
    HolidayModule,
    DocumentTypeModule,
    ApplicationDocumentModule,
    InternshipModule,
    DailyLogModule,
    SgkModule,
    EmployerEvaluationModule,
    ScoringModule,
    NotificationModule,
    AuditModule,
    SystemConfigModule,
    ReportModule,
    SeedModule,
    AnnouncementModule,
    AdminModule,
    AcademicModule,
    StudentModule,
    StudentFileModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useExisting: AuthGuard },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
    CorrelationIdMiddleware,
    MaintenanceModeMiddleware,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(CorrelationIdMiddleware, MaintenanceModeMiddleware).forRoutes('*');
  }
}
