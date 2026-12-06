import { describe, expect, it, vi } from 'vitest';
import { Company } from '../../../domain/entities/company.entity';
import { ImportCompaniesUseCase } from './import-companies.use-case';

const timestamp = new Date('2026-11-12T10:00:00.000Z');

function createHarness(
  existingCompany: Company | null = null,
  rows: Array<Record<string, string>> = [],
) {
  const repository = {
    findByTaxNumber: vi.fn().mockResolvedValue(existingCompany),
    create: vi.fn(async (company: Company) => company),
    update: vi.fn(async (company: Company) => company),
  };
  const dates = { now: vi.fn(() => timestamp) };
  const csvParser = { parse: vi.fn().mockReturnValue(rows) };
  return {
    useCase: new ImportCompaniesUseCase(repository, dates, csvParser as never),
    repository,
    dates,
    csvParser,
  };
}

describe('ImportCompaniesUseCase', () => {
  it('normalizes CSV headers and cell values before creating a company', async () => {
    const rows = [{ name: ' Example Ltd ', taxnumber: '1234567890', contactemail: ' ada@example.test ' }];
    const { useCase, repository, dates, csvParser } = createHarness(null, rows);

    const csvContent = ' Name , TaxNumber , ContactEmail \n Example Ltd , 1234567890 , ada@example.test ';
    const result = await useCase.execute(Buffer.from(csvContent));

    expect(result).toEqual({ imported: 1, errors: [] });
    expect(csvParser.parse).toHaveBeenCalledWith(csvContent);
    expect(repository.findByTaxNumber).toHaveBeenCalledWith('1234567890');
    const created = repository.create.mock.calls[0][0];
    expect(created).toBeInstanceOf(Company);
    expect(created).toMatchObject({
      name: 'Example Ltd',
      taxNumber: '1234567890',
      contactEmail: 'ada@example.test',
      isVerified: false,
      isActive: true,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    expect(created.id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(dates.now).toHaveBeenCalledOnce();
  });

  it('keeps existing verification, activation, and creation values when updating a company', async () => {
    const createdAt = new Date('2024-01-01T00:00:00.000Z');
    const existing = new Company(
      'company-1', 'Old Name', '1234567890', null, null, 'Old City', null,
      null, null, null, null, null, true, false, createdAt, createdAt,
    );
    const rows = [{ name: 'New Name', taxnumber: '1234567890', city: 'Konya' }];
    const { useCase, repository } = createHarness(existing, rows);

    const result = await useCase.execute(Buffer.from('name,taxnumber,city\nNew Name,1234567890,Konya'));

    expect(result).toEqual({ imported: 1, errors: [] });
    expect(repository.create).not.toHaveBeenCalled();
    expect(repository.update).toHaveBeenCalledOnce();
    expect(repository.update.mock.calls[0][0]).toMatchObject({
      id: 'company-1',
      name: 'New Name',
      taxNumber: '1234567890',
      city: 'Konya',
      isVerified: true,
      isActive: false,
      createdAt,
      updatedAt: timestamp,
    });
  });

  it('reports a bad row and continues importing later rows', async () => {
    const rows = [
      { name: '', taxnumber: '1234567890' },
      { name: 'Valid Company', taxnumber: '1234567890' },
    ];
    const { useCase, repository, dates } = createHarness(null, rows);

    const result = await useCase.execute(Buffer.from('csv input supplied by parser port'));

    expect(result).toEqual({ imported: 1, errors: [{ row: 2, message: 'Missing name' }] });
    expect(repository.findByTaxNumber).toHaveBeenCalledOnce();
    expect(repository.create).toHaveBeenCalledOnce();
    expect(dates.now).toHaveBeenCalledOnce();
  });
});
