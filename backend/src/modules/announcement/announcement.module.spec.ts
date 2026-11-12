import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IAnnouncementRepository } from '../../application/ports/announcement.repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { ListAnnouncementsForUserUseCase } from '../../application/use-cases/announcement/list-announcements-for-user.use-case';
import { ListAnnouncementsForAdminUseCase } from '../../application/use-cases/announcement/list-announcements-for-admin.use-case';
import { CreateAnnouncementUseCase } from '../../application/use-cases/announcement/create-announcement.use-case';
import { UpdateAnnouncementUseCase } from '../../application/use-cases/announcement/update-announcement.use-case';
import { DeleteAnnouncementUseCase } from '../../application/use-cases/announcement/delete-announcement.use-case';
import { AnnouncementModule } from './announcement.module';

describe('AnnouncementModule application wiring', () => {
  it('constructs the delete announcement use case from its existing repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AnnouncementModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === DeleteAnnouncementUseCase);

    expect(binding?.inject).toEqual([IAnnouncementRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(DeleteAnnouncementUseCase);
  });

  it('constructs the update announcement use case from its existing ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AnnouncementModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown, dateProvider: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === UpdateAnnouncementUseCase);

    expect(binding?.inject).toEqual([IAnnouncementRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(UpdateAnnouncementUseCase);
  });

  it('constructs the create announcement use case from its existing ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AnnouncementModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown, dateProvider: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === CreateAnnouncementUseCase);

    expect(binding?.inject).toEqual([IAnnouncementRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(CreateAnnouncementUseCase);
  });

  it('constructs the admin announcement query from its existing repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AnnouncementModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ListAnnouncementsForAdminUseCase);

    expect(binding?.inject).toEqual([IAnnouncementRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(ListAnnouncementsForAdminUseCase);
  });

  it('constructs the user announcement query from its existing ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AnnouncementModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown, dateProvider: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ListAnnouncementsForUserUseCase);

    expect(binding?.inject).toEqual([IAnnouncementRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(ListAnnouncementsForUserUseCase);
  });
});
