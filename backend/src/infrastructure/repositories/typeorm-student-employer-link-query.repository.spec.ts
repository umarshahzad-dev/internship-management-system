import { describe, expect, it, vi } from 'vitest';
import { MoreThan } from 'typeorm';
import { TypeOrmStudentEmployerLinkQueryRepository } from './typeorm-student-employer-link-query.repository';

describe('TypeOrmStudentEmployerLinkQueryRepository', () => {
  it('loads the internship and company relation by id', async () => {
    const internships = { findOne: vi.fn() };
    const tokens = { count: vi.fn() };
    const repository = new TypeOrmStudentEmployerLinkQueryRepository(internships as never, tokens as never);
    const internship = { id: 'internship-1' };
    internships.findOne.mockResolvedValue(internship);

    await expect(repository.findInternshipWithContactDetails('internship-1')).resolves.toBe(internship);
    expect(internships.findOne).toHaveBeenCalledWith({
      where: { id: 'internship-1' },
      relations: { company: true },
    });
  });

  it('counts internship tokens created after the supplied timestamp', async () => {
    const internships = { findOne: vi.fn() };
    const tokens = { count: vi.fn().mockResolvedValue(2) };
    const repository = new TypeOrmStudentEmployerLinkQueryRepository(internships as never, tokens as never);
    const createdAfter = new Date('2026-11-12T11:00:00.000Z');

    await expect(repository.countTokensCreatedAfter('internship-1', createdAfter)).resolves.toBe(2);
    expect(tokens.count).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1', createdAt: MoreThan(createdAfter) },
    });
  });
});
