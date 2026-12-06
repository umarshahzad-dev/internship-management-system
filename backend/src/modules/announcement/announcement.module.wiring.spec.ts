import { MODULE_METADATA } from '@nestjs/common/constants'
import type { Provider } from '@nestjs/common'
import { getRepositoryToken } from '@nestjs/typeorm'
import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { IAnnouncementRepository } from '../../application/ports/announcement.repository.port'
import { IDateProvider } from '../../application/ports/date-provider.port'
import { CreateAnnouncementUseCase } from '../../application/use-cases/announcement/create-announcement.use-case'
import { DeleteAnnouncementUseCase } from '../../application/use-cases/announcement/delete-announcement.use-case'
import { ListAnnouncementsForAdminUseCase } from '../../application/use-cases/announcement/list-announcements-for-admin.use-case'
import { ListAnnouncementsForUserUseCase } from '../../application/use-cases/announcement/list-announcements-for-user.use-case'
import { UpdateAnnouncementUseCase } from '../../application/use-cases/announcement/update-announcement.use-case'
import { AnnouncementEntity } from '../../infrastructure/database/entities/announcement.entity'
import { AnnouncementRepository } from '../../infrastructure/repositories/announcement.repository'
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service'
import { PlatformModule } from '../../infrastructure/platform/platform.module'
import { AnnouncementModule } from './announcement.module'

describe('AnnouncementModule provider wiring', () => {
  it('resolves its repository adapter, date provider, and application use cases', async () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AnnouncementModule) as Provider[]
    const testingModule = await Test.createTestingModule({
      imports: [PlatformModule],
      providers: [
        ...providers,
        { provide: getRepositoryToken(AnnouncementEntity), useValue: {} },
      ],
    }).compile()

    expect(testingModule.get(IAnnouncementRepository)).toBeInstanceOf(AnnouncementRepository)
    expect(testingModule.get(IDateProvider)).toBeInstanceOf(SystemDateProvider)
    expect(testingModule.get(CreateAnnouncementUseCase)).toBeInstanceOf(CreateAnnouncementUseCase)
    expect(testingModule.get(UpdateAnnouncementUseCase)).toBeInstanceOf(UpdateAnnouncementUseCase)
    expect(testingModule.get(DeleteAnnouncementUseCase)).toBeInstanceOf(DeleteAnnouncementUseCase)
    expect(testingModule.get(ListAnnouncementsForAdminUseCase)).toBeInstanceOf(
      ListAnnouncementsForAdminUseCase,
    )
    expect(testingModule.get(ListAnnouncementsForUserUseCase)).toBeInstanceOf(
      ListAnnouncementsForUserUseCase,
    )

    await testingModule.close()
  })
})
