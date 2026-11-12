import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { GetNextTermUseCase } from './get-next-term.use-case';

describe('GetNextTermUseCase', () => {
  const now = new Date('2026-06-15T09:30:00.000Z');

  it('queries using the current date and returns the existing date-only projection', async () => {
    const calendarRepository = {
      findNextTerm: vi.fn().mockResolvedValue({
        id: 'term-1',
        termName: '2026 Summer',
        applicationStart: new Date('2026-05-01T12:00:00.000Z'),
        applicationEnd: new Date('2026-06-01T12:00:00.000Z'),
        internshipStart: new Date('2026-07-01T12:00:00.000Z'),
        internshipEnd: new Date('2026-08-01T12:00:00.000Z'),
      }),
    };
    const dateProvider = { now: vi.fn().mockReturnValue(now) };

    const result = await new GetNextTermUseCase(calendarRepository, dateProvider).execute();

    expect(calendarRepository.findNextTerm).toHaveBeenCalledWith(now);
    expect(result).toEqual({
      id: 'term-1',
      termName: '2026 Summer',
      applicationStart: '2026-05-01',
      applicationEnd: '2026-06-01',
      internshipStart: '2026-07-01',
      internshipEnd: '2026-08-01',
    });
  });

  it('preserves the not-found error when no future term exists', async () => {
    const calendarRepository = { findNextTerm: vi.fn().mockResolvedValue(null) };
    const dateProvider = { now: vi.fn().mockReturnValue(now) };

    await expect(new GetNextTermUseCase(calendarRepository, dateProvider).execute())
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'No future term found', 404));
  });
});
