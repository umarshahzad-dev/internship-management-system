import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { Company } from '../../../domain/entities/company.entity';
import { UpdateCompanyUseCase } from './update-company.use-case';

const currentCompany = () => new Company(
  'company-1', 'Example Ltd', '1234567890', 'SGK-1', 'TR00', 'Konya', 'Software',
  'Address', 'https://example.test', 'Ada', 'ada@example.test', '+905551112233',
  true, true, new Date('2025-01-01T00:00:00.000Z'), new Date('2025-02-01T00:00:00.000Z'),
);

describe('UpdateCompanyUseCase', () => {
  it('preserves omitted fields, avoids tax lookup when unchanged, and maps the saved result', async () => {
    const current = currentCompany();
    const now = new Date('2026-11-12T10:00:00.000Z');
    const repository = {
      findById: vi.fn().mockResolvedValue(current), findByTaxNumber: vi.fn(),
      update: vi.fn().mockImplementation(async (company) => company),
    };
    const dates = { now: vi.fn().mockReturnValue(now) };

    const result = await new UpdateCompanyUseCase(repository, dates).execute({
      companyId: 'company-1', name: ' Updated Ltd ', isActive: false,
    });

    expect(repository.findById).toHaveBeenCalledWith('company-1');
    expect(repository.findByTaxNumber).not.toHaveBeenCalled();
    const updated = repository.update.mock.calls[0][0] as Company;
    expect(updated).toMatchObject({
      id: current.id, name: 'Updated Ltd', taxNumber: current.taxNumber, sgkNumber: current.sgkNumber,
      iban: current.iban, city: current.city, industry: current.industry, address: current.address,
      website: current.website, contactPerson: current.contactPerson, contactEmail: current.contactEmail,
      contactPhone: current.contactPhone, isVerified: true, isActive: false,
      createdAt: current.createdAt, updatedAt: now,
    });
    expect(result).toEqual({
      id: 'company-1', name: 'Updated Ltd', taxNumber: '1234567890', sgkNumber: 'SGK-1',
      iban: 'TR00', city: 'Konya', industry: 'Software', isVerified: true, isActive: false,
    });
  });

  it('clears explicitly null optional fields and preserves false isActive', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(currentCompany()), findByTaxNumber: vi.fn(),
      update: vi.fn().mockImplementation(async (company) => company),
    };
    const dates = { now: vi.fn().mockReturnValue(new Date('2026-11-12T10:00:00.000Z')) };

    const result = await new UpdateCompanyUseCase(repository, dates).execute({
      companyId: 'company-1', sgkNumber: null, iban: null, city: null, industry: null,
      address: null, website: null, contactPerson: null, contactEmail: null, contactPhone: null,
      isActive: false,
    });

    expect(result).toMatchObject({
      sgkNumber: null, iban: null, city: null, industry: null, isActive: false,
    });
    const updated = repository.update.mock.calls[0][0] as Company;
    expect(updated.address).toBeNull();
    expect(updated.website).toBeNull();
    expect(updated.contactPerson).toBeNull();
    expect(updated.contactEmail).toBeNull();
    expect(updated.contactPhone).toBeNull();
  });

  it('checks changed tax numbers for duplicates before reading the clock or updating', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(currentCompany()),
      findByTaxNumber: vi.fn().mockResolvedValue({ id: 'other-company' }),
      update: vi.fn(),
    };
    const dates = { now: vi.fn() };

    await expect(new UpdateCompanyUseCase(repository, dates).execute({
      companyId: 'company-1', taxNumber: '1231231234',
    })).rejects.toMatchObject(new DomainException('CONFLICT', 'Tax number already exists', 409));

    expect(repository.findByTaxNumber).toHaveBeenCalledWith('1231231234');
    expect(dates.now).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('preserves the not-found error and does not query the changed tax number', async () => {
    const repository = { findById: vi.fn().mockResolvedValue(null), findByTaxNumber: vi.fn(), update: vi.fn() };
    const dates = { now: vi.fn() };

    await expect(new UpdateCompanyUseCase(repository, dates).execute({
      companyId: 'missing', taxNumber: '1231231234',
    })).rejects.toMatchObject(new DomainException('NOT_FOUND', 'Company not found', 404));

    expect(repository.findByTaxNumber).not.toHaveBeenCalled();
    expect(dates.now).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
  });
});
