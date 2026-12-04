import { IsNull } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { TypeOrmAcademicEvaluationReviewQueryRepository } from './typeorm-academic-evaluation-review-query.repository';

describe('TypeOrmAcademicEvaluationReviewQueryRepository', () => {
  it('loads the internship with its student for review', async () => {
    const internships = { findOne: vi.fn() };
    const evaluations = { findOne: vi.fn() };
    const repository = new TypeOrmAcademicEvaluationReviewQueryRepository(internships as never, evaluations as never);
    const internship = { id: 'internship-1' };
    internships.findOne.mockResolvedValue(internship);

    await expect(repository.findInternshipWithStudent('internship-1')).resolves.toBe(internship);
    expect(internships.findOne).toHaveBeenCalledWith({
      where: { id: 'internship-1' },
      relations: { student: true },
    });
  });

  it('loads an employer evaluation by internship id', async () => {
    const internships = { findOne: vi.fn() };
    const evaluations = { findOne: vi.fn() };
    const repository = new TypeOrmAcademicEvaluationReviewQueryRepository(internships as never, evaluations as never);
    const evaluation = { id: 'evaluation-1' };
    evaluations.findOne.mockResolvedValue(evaluation);

    await expect(repository.findEvaluation('internship-1')).resolves.toBe(evaluation);
    expect(evaluations.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1', supersededAt: IsNull() },
    });
  });
});
