import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { Company } from '../../../domain/entities/company.entity';
import { CreateCompanyUseCase } from './create-company.use-case';

const validInput = {
  name: '  Example Ltd  ',
  taxNumber: '1234567890',
  sgkNumber: ' SGK-1 ',
  iban: ' TR00 ',
  city: ' Konya ',
  industry: ' Software ',
  address: ' Address ',
  website: ' https://example.test ',
  contactPerson: ' Ada ',
  contactEmail: ' ada@example.test ',
  contactPhone: ' +905551112233 ',
};

describe('CreateCompanyUseCase', () => {
  it('validates uniqueness and creates a normalized, unverified active company', async () => {
    const now = new Date('2026-11-12T10:00:00.000Z');
    const repository = {
      findByTaxNumber: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(async (company) => company),
    };
    const dates = { now: vi.fn().mockReturnValue(now) };

    const result = await new CreateCompanyUseCase(repository, dates).execute(validInput);

    expect(repository.findByTaxNumber).toHaveBeenCalledWith('1234567890');
    const created = repository.create.mock.calls[0][0] as Company;
    expect(created.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(created).toMatchObject({
      name: 'Example Ltd', taxNumber: '1234567890', sgkNumber: 'SGK-1', iban: 'TR00',
      city: 'Konya', industry: 'Software', address: 'Address', website: 'https://example.test',
      contactPerson: 'Ada', contactEmail: 'ada@example.test', contactPhone: '+905551112233',
      isVerified: false, isActive: true, createdAt: now, updatedAt: now,
    });
    expect(result).toEqual({
      id: created.id, name: 'Example Ltd', taxNumber: '1234567890', sgkNumber: 'SGK-1',
      iban: 'TR00', city: 'Konya', industry: 'Software', isVerified: false, isActive: true,
    });
  });

  it('rejects invalid VKN before repository, date, or persistence calls', async () => {
    const repository = { findByTaxNumber: vi.fn(), create: vi.fn() };
    const dates = { now: vi.fn() };

    await expect(new CreateCompanyUseCase(repository, dates).execute({
      ...validInput, taxNumber: '9876543210',
    })).rejects.toMatchObject(new DomainException('VALIDATION_ERROR', 'Invalid tax number', 400));

    expect(repository.findByTaxNumber).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
    expect(dates.now).not.toHaveBeenCalled();
  });

  it('rejects duplicate VKN before date and persistence calls', async () => {
    const repository = {
      findByTaxNumber: vi.fn().mockResolvedValue({ id: 'existing-company' }),
      create: vi.fn(),
    };
    const dates = { now: vi.fn() };

    await expect(new CreateCompanyUseCase(repository, dates).execute(validInput))
      .rejects.toMatchObject(new DomainException(
        'CONFLICT', 'Company with this tax number already exists', 409,
      ));

    expect(repository.findByTaxNumber).toHaveBeenCalledWith('1234567890');
    expect(repository.create).not.toHaveBeenCalled();
    expect(dates.now).not.toHaveBeenCalled();
  });

  it('preserves null defaults for omitted optional fields', async () => {
    const repository = {
      findByTaxNumber: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(async (company) => company),
    };
    const dates = { now: vi.fn().mockReturnValue(new Date('2026-11-12T10:00:00.000Z')) };

    const result = await new CreateCompanyUseCase(repository, dates).execute({
      name: 'Example', taxNumber: '1234567890',
    });

    expect(result).toMatchObject({
      sgkNumber: null, iban: null, city: null, industry: null,
      isVerified: false, isActive: true,
    });
  });
});
