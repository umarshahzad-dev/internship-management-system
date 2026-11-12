import { describe, expect, it, vi } from 'vitest';
import { MoreThanOrEqual } from 'typeorm';
import { TypeOrmAcademicEmployerLinkQueryRepository } from './typeorm-academic-employer-link-query.repository';

describe('TypeOrmAcademicEmployerLinkQueryRepository', () => {
  it('loads the internship with company relation by id', async () => {
    const internships = { findOne: vi.fn() };
    const tokens = { count: vi.fn() };
    const repository = new TypeOrmAcademicEmployerLinkQueryRepository(internships as never, tokens as never);
    const internship = { id: 'internship-1' };
    internships.findOne.mockResolvedValue(internship);

    await expect(repository.findInternshipWithCompany('internship-1')).resolves.toBe(internship);
    expect(internships.findOne).toHaveBeenCalledWith({
      where: { id: 'internship-1' },
      relations: { company: true },
    });
  });

  it('counts tokens at or after the supplied cutoff', async () => {
    const internships = { findOne: vi.fn() };
    const tokens = { count: vi.fn().mockResolvedValue(1) };
    const repository = new TypeOrmAcademicEmployerLinkQueryRepository(internships as never, tokens as never);
    const createdAt = new Date('2026-11-12T12:00:00.000Z');

    await expect(repository.countTokensCreatedOnOrAfter('internship-1', createdAt)).resolves.toBe(1);
    expect(tokens.count).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1', createdAt: MoreThanOrEqual(createdAt) },
    });
  });
});
