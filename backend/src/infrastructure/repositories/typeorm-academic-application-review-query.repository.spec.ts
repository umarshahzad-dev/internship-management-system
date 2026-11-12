import { describe, expect, it, vi } from 'vitest';
import { TypeOrmAcademicApplicationReviewQueryRepository } from './typeorm-academic-application-review-query.repository';

describe('TypeOrmAcademicApplicationReviewQueryRepository', () => {
  it('loads the internship with student and company for approval', async () => {
    const internships = { findOne: vi.fn() };
    const repository = new TypeOrmAcademicApplicationReviewQueryRepository(internships as never);
    const internship = { id: 'internship-1' };
    internships.findOne.mockResolvedValue(internship);

    await expect(repository.findInternshipWithStudentAndCompany('internship-1')).resolves.toBe(internship);
    expect(internships.findOne).toHaveBeenCalledWith({
      where: { id: 'internship-1' },
      relations: { student: true, company: true },
    });
  });

  it('loads the internship with student for rejection and revision', async () => {
    const internships = { findOne: vi.fn() };
    const repository = new TypeOrmAcademicApplicationReviewQueryRepository(internships as never);
    const internship = { id: 'internship-2' };
    internships.findOne.mockResolvedValue(internship);

    await expect(repository.findInternshipWithStudent('internship-2')).resolves.toBe(internship);
    expect(internships.findOne).toHaveBeenCalledWith({
      where: { id: 'internship-2' },
      relations: { student: true },
    });
  });
});
