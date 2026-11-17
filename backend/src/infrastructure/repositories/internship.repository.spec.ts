import { In } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { ACTIVE_INTERNSHIP_STATUSES } from '../../domain/policies/active-internship-statuses';
import { InternshipRepository } from './internship.repository';

describe('InternshipRepository', () => {
  it('uses the shared active statuses when checking a student for an existing application', async () => {
    const typeormRepository = {
      find: vi.fn().mockResolvedValue([]),
    };
    const repository = new InternshipRepository(typeormRepository as never);

    await expect(repository.findActiveByStudent('student-1')).resolves.toEqual([]);

    expect(typeormRepository.find).toHaveBeenCalledWith({
      where: {
        studentId: 'student-1',
        status: In([...ACTIVE_INTERNSHIP_STATUSES]),
      },
    });
  });
});
