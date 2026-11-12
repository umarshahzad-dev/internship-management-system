import { describe, expect, it, vi } from 'vitest';
import { TypeOrmStudentCompanyDirectoryRepository } from './typeorm-student-company-directory.repository';

function createRepository(results: [any[], number] = [[], 0]) {
  const builder = {
    where: vi.fn(), andWhere: vi.fn(), orderBy: vi.fn(), addOrderBy: vi.fn(),
    skip: vi.fn(), take: vi.fn(), getManyAndCount: vi.fn().mockResolvedValue(results),
  };
  for (const method of ['where', 'andWhere', 'orderBy', 'addOrderBy', 'skip', 'take'] as const) {
    builder[method].mockReturnValue(builder);
  }
  const companies = {
    createQueryBuilder: vi.fn().mockReturnValue(builder),
    findOne: vi.fn(),
  };
  return { repository: new TypeOrmStudentCompanyDirectoryRepository(companies as never), companies, builder };
}

describe('TypeOrmStudentCompanyDirectoryRepository', () => {
  it('preserves the current filters, ordering, pagination, and result count query', async () => {
    const items = [{ id: 'company-1' }];
    const { repository, companies, builder } = createRepository([items, 23]);

    await expect(repository.findPage({
      search: 'Ex', city: 'Kon', industry: 'Soft', isVerified: true, skip: 10, take: 10,
    })).resolves.toEqual({ items, total: 23 });

    expect(companies.createQueryBuilder).toHaveBeenCalledWith('c');
    expect(builder.where).toHaveBeenCalledWith('c.isActive = :isActive', { isActive: true });
    expect(builder.andWhere).toHaveBeenNthCalledWith(1,
      '(c.name ILIKE :search OR c.industry ILIKE :search OR c.city ILIKE :search)',
      { search: '%Ex%' },
    );
    expect(builder.andWhere).toHaveBeenNthCalledWith(2, 'c.city ILIKE :city', { city: '%Kon%' });
    expect(builder.andWhere).toHaveBeenNthCalledWith(3, 'c.industry ILIKE :industry', { industry: '%Soft%' });
    expect(builder.andWhere).toHaveBeenNthCalledWith(4, 'c.isVerified = :verified', { verified: true });
    expect(builder.orderBy).toHaveBeenCalledWith('c.isVerified', 'DESC');
    expect(builder.addOrderBy).toHaveBeenCalledWith('c.name', 'ASC');
    expect(builder.skip).toHaveBeenCalledWith(10);
    expect(builder.take).toHaveBeenCalledWith(10);
  });

  it('leaves optional filters absent when the query does not supply them', async () => {
    const { repository, builder } = createRepository();

    await repository.findPage({ skip: 0, take: 20 });

    expect(builder.andWhere).not.toHaveBeenCalled();
  });

  it('finds a company by id using the existing lookup', async () => {
    const company = { id: 'company-1' };
    const { repository, companies } = createRepository();
    companies.findOne.mockResolvedValue(company);

    await expect(repository.findById('company-1')).resolves.toBe(company);
    expect(companies.findOne).toHaveBeenCalledWith({ where: { id: 'company-1' } });
  });
});
