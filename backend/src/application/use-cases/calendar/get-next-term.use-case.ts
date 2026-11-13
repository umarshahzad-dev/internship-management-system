import { IAcademicCalendarRepository } from '../../ports/academic-calendar.repository.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { mapCalendarResult } from '../../mappers/calendar-result.mapper';

export class GetNextTermUseCase {
  constructor(
    private readonly calendarRepository: IAcademicCalendarRepository,
    private readonly dateProvider: IDateProvider,
  ) {}

  async execute() {
    const nextTerm = await this.calendarRepository.findNextTerm(this.dateProvider.now());
    if (!nextTerm) {
      throw new DomainException('NOT_FOUND', 'No future term found', 404);
    }
    return mapCalendarResult(nextTerm);
  }
}
