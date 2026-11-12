import { describe, expect, it, vi } from 'vitest';
import { Company } from '../../../domain/entities/company.entity';
import { ImportCompaniesUseCase } from './import-companies.use-case';

const timestamp = new Date('2026-11-12T10:00:00.000Z');

function createHarness(existingCompany: Company | null = null) {
  const repository = {
    findByTaxNumber: vi.fn().mockResolvedValue(existingCompany),
    create: vi.fn(async (company: Company) => company),
    update: vi.fn(async (company: Company) => company),
  };
  const dates = { now: vi.fn(() => timestamp) };
  return {
    useCase: new ImportCompaniesUseCase(repository, dates),
    repository,
    dates,
  };
}

describe('ImportCompaniesUseCase', () => {
  it('normalizes CSV headers and cell values before creating a company', async () => {
    const { useCase, repository, dates } = createHarness();

    const result = await useCase.execute(Buffer.from(
      ' Name , TaxNumber , ContactEmail \n Example Ltd , 1234567890 , ada@example.test ',
    ));

    expect(result).toEqual({ imported: 1, errors: [] });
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
    const { useCase, repository } = createHarness(existing);

    const result = await useCase.execute(Buffer.from(
      'name,taxnumber,city\nNew Name,1234567890,Konya',
    ));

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
    const { useCase, repository, dates } = createHarness();

    const result = await useCase.execute(Buffer.from(
      'name,taxnumber\n,1234567890\nValid Company,1234567890',
    ));

    expect(result).toEqual({ imported: 1, errors: [{ row: 2, message: 'Missing name' }] });
    expect(repository.findByTaxNumber).toHaveBeenCalledOnce();
    expect(repository.create).toHaveBeenCalledOnce();
    expect(dates.now).toHaveBeenCalledOnce();
  });
});
