import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../user/guards/roles.guard';
import { AnnouncementEntity } from '../../infrastructure/database/entities/announcement.entity';
import { AnnouncementController } from './announcement.controller';
import { AnnouncementRepository } from '../../infrastructure/repositories/announcement.repository';
import { IAnnouncementRepository } from '../../application/ports/announcement.repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service';
import { CreateAnnouncementUseCase } from '../../application/use-cases/announcement/create-announcement.use-case';
import { UpdateAnnouncementUseCase } from '../../application/use-cases/announcement/update-announcement.use-case';
import { DeleteAnnouncementUseCase } from '../../application/use-cases/announcement/delete-announcement.use-case';
import { ListAnnouncementsForAdminUseCase } from '../../application/use-cases/announcement/list-announcements-for-admin.use-case';
import { ListAnnouncementsForUserUseCase } from '../../application/use-cases/announcement/list-announcements-for-user.use-case';
@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([AnnouncementEntity])],
  controllers: [AnnouncementController],
  providers: [
    { provide: IAnnouncementRepository, useClass: AnnouncementRepository },
    { provide: IDateProvider, useClass: SystemDateProvider },
    RolesGuard,
    {
      provide: CreateAnnouncementUseCase,
      useFactory: (repo: IAnnouncementRepository, dates: IDateProvider) =>
        new CreateAnnouncementUseCase(repo, dates),
      inject: [IAnnouncementRepository, IDateProvider],
    },
    {
      provide: UpdateAnnouncementUseCase,
      useFactory: (repo: IAnnouncementRepository, dates: IDateProvider) =>
        new UpdateAnnouncementUseCase(repo, dates),
      inject: [IAnnouncementRepository, IDateProvider],
    },
    {
      provide: DeleteAnnouncementUseCase,
      useFactory: (repo: IAnnouncementRepository) => new DeleteAnnouncementUseCase(repo),
      inject: [IAnnouncementRepository],
    },
    {
      provide: ListAnnouncementsForAdminUseCase,
      useFactory: (repo: IAnnouncementRepository) => new ListAnnouncementsForAdminUseCase(repo),
      inject: [IAnnouncementRepository],
    },
    {
      provide: ListAnnouncementsForUserUseCase,
      useFactory: (repo: IAnnouncementRepository, dates: IDateProvider) =>
        new ListAnnouncementsForUserUseCase(repo, dates),
      inject: [IAnnouncementRepository, IDateProvider],
    },
  ],
  exports: [IAnnouncementRepository],
})
export class AnnouncementModule {}
