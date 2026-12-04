import { MODULE_METADATA } from '@nestjs/common/constants'
import type { Provider } from '@nestjs/common'
import { getRepositoryToken } from '@nestjs/typeorm'
import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { IAcademicCalendarRepository } from '../../application/ports/academic-calendar.repository.port'
import { IDateProvider } from '../../application/ports/date-provider.port'
import { CreateCalendarUseCase } from '../../application/use-cases/calendar/create-calendar.use-case'
import { DeleteCalendarUseCase } from '../../application/use-cases/calendar/delete-calendar.use-case'
import { GetNextTermUseCase } from '../../application/use-cases/calendar/get-next-term.use-case'
import { ListCalendarsUseCase } from '../../application/use-cases/calendar/list-calendars.use-case'
import { UpdateCalendarUseCase } from '../../application/use-cases/calendar/update-calendar.use-case'
import { AcademicCalendarEntity } from '../../infrastructure/database/entities/academic-calendar.entity'
import { AcademicCalendarRepository } from '../../infrastructure/repositories/academic-calendar.repository'
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service'
import { PlatformModule } from '../../infrastructure/platform/platform.module'
import { AcademicCalendarModule } from './academic-calendar.module'
import { RolesGuard } from '../user/guards/roles.guard'

describe('AcademicCalendarModule provider wiring', () => {
  it('resolves its repository adapter, date provider, and calendar use cases', async () => {
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      AcademicCalendarModule,
    ) as Provider[]
    const testingModule = await Test.createTestingModule({
      imports: [PlatformModule],
      providers: [
        ...providers.filter((provider) => provider !== RolesGuard),
        { provide: getRepositoryToken(AcademicCalendarEntity), useValue: {} },
      ],
    }).compile()

    expect(testingModule.get(IAcademicCalendarRepository)).toBeInstanceOf(
      AcademicCalendarRepository,
    )
    expect(testingModule.get(IDateProvider)).toBeInstanceOf(SystemDateProvider)
    expect(testingModule.get(ListCalendarsUseCase)).toBeInstanceOf(ListCalendarsUseCase)
    expect(testingModule.get(CreateCalendarUseCase)).toBeInstanceOf(CreateCalendarUseCase)
    expect(testingModule.get(UpdateCalendarUseCase)).toBeInstanceOf(UpdateCalendarUseCase)
    expect(testingModule.get(DeleteCalendarUseCase)).toBeInstanceOf(DeleteCalendarUseCase)
    expect(testingModule.get(GetNextTermUseCase)).toBeInstanceOf(GetNextTermUseCase)

    await testingModule.close()
  })
})
