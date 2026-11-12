import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IAnnouncementRepository } from '../../application/ports/announcement.repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { ListAnnouncementsForUserUseCase } from '../../application/use-cases/announcement/list-announcements-for-user.use-case';
import { AnnouncementModule } from './announcement.module';

describe('AnnouncementModule application wiring', () => {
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
