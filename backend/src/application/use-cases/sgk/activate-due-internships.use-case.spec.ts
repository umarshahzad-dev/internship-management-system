import { describe, expect, it, vi } from 'vitest';
import { ActivateDueInternshipsUseCase } from './activate-due-internships.use-case';

describe('ActivateDueInternshipsUseCase', () => {
  it('passes current clock timestamp and optional studentId to the activation repository', async () => {
    const now = new Date('2026-07-01T08:30:00.000Z');
    const dateProvider = { now: vi.fn().mockReturnValue(now) };
    const activationRepository = {
      activateDueInternships: vi.fn().mockResolvedValue(['internship-1']),
    };

    const useCase = new ActivateDueInternshipsUseCase(
      activationRepository as never,
      dateProvider as never,
    );

    await expect(useCase.execute('student-1')).resolves.toEqual(['internship-1']);
    expect(dateProvider.now).toHaveBeenCalledOnce();
    expect(activationRepository.activateDueInternships).toHaveBeenCalledWith(
      now,
      'student-1',
    );

    await useCase.execute();
    expect(activationRepository.activateDueInternships).toHaveBeenLastCalledWith(
      now,
      undefined,
    );
  });
});
