import { describe, expect, it, vi } from 'vitest';
import { StudentCompanyDirectoryService } from './student-company-directory.service';

function createService(options: {
  companies?: any[];
  total?: number;
  company?: Record<string, any> | null;
} = {}) {
  const queryBuilder = {
    where: vi.fn(),
    andWhere: vi.fn(),
    orderBy: vi.fn(),
    addOrderBy: vi.fn(),
    skip: vi.fn(),
    take: vi.fn(),
    getManyAndCount: vi.fn().mockResolvedValue([options.companies ?? [], options.total ?? 0]),
  };
  for (const method of ['where', 'andWhere', 'orderBy', 'addOrderBy', 'skip', 'take'] as const) {
    queryBuilder[method].mockReturnValue(queryBuilder);
  }
  const companyRepository = {
    createQueryBuilder: vi.fn().mockReturnValue(queryBuilder),
    findOne: vi.fn().mockResolvedValue(options.company ?? null),
  };

  return {
    service: new StudentCompanyDirectoryService(companyRepository as never),
    companyRepository,
    queryBuilder,
  };
}

describe('StudentCompanyDirectoryService', () => {
  it('applies the current active, text, city, industry, verification, sort, and page query', async () => {
    const company = {
      id: 'company-1',
      name: 'Example Ltd.',
      city: 'Konya',
      industry: 'Software',
      isVerified: true,
      address: 'Campus Road',
      website: 'https://example.test',
      contactEmail: 'contact@example.test',
      contactPhone: '+90 555 000 00 00',
      taxNumber: '1234567890',
    };
    const { service, companyRepository, queryBuilder } = createService({ companies: [company], total: 21 });

    await expect(service.getCompanies({
      page: '2',
      limit: '10',
      search: 'Ex',
      city: 'Kon',
      industry: 'Soft',
      isVerified: 'true',
    })).resolves.toEqual({
      data: [{
        id: 'company-1',
        name: 'Example Ltd.',
        city: 'Konya',
        industry: 'Software',
        isVerified: true,
        address: 'Campus Road',
        website: 'https://example.test',
        contactEmail: 'contact@example.test',
        contactPhone: '+90 555 000 00 00',
      }],
      meta: { total: 21, page: 2, limit: 10, totalPages: 3 },
    });

    expect(companyRepository.createQueryBuilder).toHaveBeenCalledWith('c');
    expect(queryBuilder.where).toHaveBeenCalledWith('c.isActive = :isActive', { isActive: true });
    expect(queryBuilder.andWhere).toHaveBeenNthCalledWith(1,
      '(c.name ILIKE :search OR c.industry ILIKE :search OR c.city ILIKE :search)',
      { search: '%Ex%' },
    );
    expect(queryBuilder.andWhere).toHaveBeenNthCalledWith(2, 'c.city ILIKE :city', { city: '%Kon%' });
    expect(queryBuilder.andWhere).toHaveBeenNthCalledWith(3, 'c.industry ILIKE :industry', { industry: '%Soft%' });
    expect(queryBuilder.andWhere).toHaveBeenNthCalledWith(4, 'c.isVerified = :verified', { verified: true });
    expect(queryBuilder.orderBy).toHaveBeenCalledWith('c.isVerified', 'DESC');
    expect(queryBuilder.addOrderBy).toHaveBeenCalledWith('c.name', 'ASC');
    expect(queryBuilder.skip).toHaveBeenCalledWith(10);
    expect(queryBuilder.take).toHaveBeenCalledWith(10);
  });

  it('keeps the existing default and bounded pagination values', async () => {
    const { service, queryBuilder } = createService();

    await service.getCompanies({ page: '-2', limit: '500' });

    expect(queryBuilder.skip).toHaveBeenCalledWith(0);
    expect(queryBuilder.take).toHaveBeenCalledWith(100);
    expect(queryBuilder.andWhere).not.toHaveBeenCalled();
  });

  it('uses one page when the result set is empty', async () => {
    const { service } = createService({ total: 0 });

    await expect(service.getCompanies({})).resolves.toMatchObject({
      data: [],
      meta: { total: 0, page: 1, limit: 20, totalPages: 1 },
    });
  });

  it('returns the existing company detail projection', async () => {
    const company = {
      id: 'company-1',
      name: 'Example Ltd.',
      taxNumber: '1234567890',
      sgkNumber: 'SGK-1',
      city: 'Konya',
      industry: 'Software',
      address: 'Campus Road',
      website: 'https://example.test',
      contactPerson: 'Ada Lovelace',
      contactEmail: 'contact@example.test',
      contactPhone: '+90 555 000 00 00',
      isVerified: true,
      isActive: false,
    };
    const { service, companyRepository } = createService({ company });

    await expect(service.getCompanyDetail('company-1')).resolves.toEqual({
      id: 'company-1',
      name: 'Example Ltd.',
      taxNumber: '1234567890',
      sgkNumber: 'SGK-1',
      city: 'Konya',
      industry: 'Software',
      address: 'Campus Road',
      website: 'https://example.test',
      contactPerson: 'Ada Lovelace',
      contactEmail: 'contact@example.test',
      contactPhone: '+90 555 000 00 00',
      isVerified: true,
    });
    expect(companyRepository.findOne).toHaveBeenCalledWith({ where: { id: 'company-1' } });
  });

  it('keeps the existing not-found response for company detail', async () => {
    const { service } = createService({ company: null });

    await expect(service.getCompanyDetail('missing-company')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      statusCode: 404,
      message: 'Firma bulunamadı',
    });
  });
});
