import { MODULE_METADATA } from '@nestjs/common/constants'
import type { Provider } from '@nestjs/common'
import { getRepositoryToken } from '@nestjs/typeorm'
import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { IDateProvider } from '../../application/ports/date-provider.port'
import { IHolidayRepository } from '../../application/ports/holiday.repository.port'
import { CalculateWorkingDaysUseCase } from '../../application/use-cases/holiday/calculate-working-days.use-case'
import { CreateHolidayUseCase } from '../../application/use-cases/holiday/create-holiday.use-case'
import { DeleteHolidayUseCase } from '../../application/use-cases/holiday/delete-holiday.use-case'
import { ListHolidaysUseCase } from '../../application/use-cases/holiday/list-holidays.use-case'
import { UpdateHolidayUseCase } from '../../application/use-cases/holiday/update-holiday.use-case'
import { HolidayEntity } from '../../infrastructure/database/entities/holiday.entity'
import { HolidayRepository } from '../../infrastructure/repositories/holiday.repository'
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service'
import { RolesGuard } from '../user/guards/roles.guard'
import { PlatformModule } from '../../infrastructure/platform/platform.module'
import { HolidayModule } from './holiday.module'

describe('HolidayModule provider wiring', () => {
  it('resolves its repository adapter, date provider, and holiday use cases', async () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, HolidayModule) as Provider[]
    const testingModule = await Test.createTestingModule({
      imports: [PlatformModule],
      providers: [
        ...providers.filter((provider) => provider !== RolesGuard),
        { provide: getRepositoryToken(HolidayEntity), useValue: {} },
      ],
    }).compile()

    expect(testingModule.get(IHolidayRepository)).toBeInstanceOf(HolidayRepository)
    expect(testingModule.get(IDateProvider)).toBeInstanceOf(SystemDateProvider)
    expect(testingModule.get(ListHolidaysUseCase)).toBeInstanceOf(ListHolidaysUseCase)
    expect(testingModule.get(CreateHolidayUseCase)).toBeInstanceOf(CreateHolidayUseCase)
    expect(testingModule.get(UpdateHolidayUseCase)).toBeInstanceOf(UpdateHolidayUseCase)
    expect(testingModule.get(DeleteHolidayUseCase)).toBeInstanceOf(DeleteHolidayUseCase)
    expect(testingModule.get(CalculateWorkingDaysUseCase)).toBeInstanceOf(
      CalculateWorkingDaysUseCase,
    )

    await testingModule.close()
  })
})
