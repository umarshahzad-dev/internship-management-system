import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { Company } from '../../../domain/entities/company.entity';
import { DeactivateCompanyUseCase } from './deactivate-company.use-case';
import { VerifyCompanyUseCase } from './verify-company.use-case';

const company = () => new Company(
  'company-1', 'Example Ltd', '1234567890', 'SGK-1', 'TR00', 'Konya', 'Software',
  'Address', 'https://example.test', 'Ada', 'ada@example.test', '+905551112233',
  false, true, new Date('2025-01-01T00:00:00.000Z'), new Date('2025-02-01T00:00:00.000Z'),
);

describe('Company status use cases', () => {
  it('deactivates while preserving all existing company fields and createdAt', async () => {
    const current = company();
    const now = new Date('2026-11-12T10:00:00.000Z');
    const repository = {
      findById: vi.fn().mockResolvedValue(current),
      update: vi.fn().mockResolvedValue(undefined),
    };
    const dates = { now: vi.fn().mockReturnValue(now) };

    await expect(new DeactivateCompanyUseCase(repository, dates).execute('company-1'))
      .resolves.toBeUndefined();

    const updated = repository.update.mock.calls[0][0] as Company;
    expect(repository.findById).toHaveBeenCalledWith('company-1');
    expect(updated).toMatchObject({
      id: current.id, name: current.name, taxNumber: current.taxNumber, sgkNumber: current.sgkNumber,
      iban: current.iban, city: current.city, industry: current.industry, address: current.address,
      website: current.website, contactPerson: current.contactPerson, contactEmail: current.contactEmail,
      contactPhone: current.contactPhone, isVerified: current.isVerified, isActive: false,
      createdAt: current.createdAt, updatedAt: now,
    });
  });

  it('verifies while preserving active state and all existing company fields', async () => {
    const current = company();
    const now = new Date('2026-11-12T10:00:00.000Z');
    const repository = {
      findById: vi.fn().mockResolvedValue(current),
      update: vi.fn().mockResolvedValue(undefined),
    };
    const dates = { now: vi.fn().mockReturnValue(now) };

    await expect(new VerifyCompanyUseCase(repository, dates).execute('company-1'))
      .resolves.toBeUndefined();

    const updated = repository.update.mock.calls[0][0] as Company;
    expect(updated.isVerified).toBe(true);
    expect(updated.isActive).toBe(current.isActive);
    expect(updated.createdAt).toBe(current.createdAt);
    expect(updated.updatedAt).toBe(now);
    expect(updated.iban).toBe(current.iban);
    expect(updated.contactPhone).toBe(current.contactPhone);
  });

  it.each([
    ['deactivation', DeactivateCompanyUseCase],
    ['verification', VerifyCompanyUseCase],
  ])('preserves not-found behavior for %s', async (_operation, UseCase) => {
    const repository = { findById: vi.fn().mockResolvedValue(null), update: vi.fn() };
    const dates = { now: vi.fn() };

    await expect(new UseCase(repository, dates).execute('missing'))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Company not found', 404));
    expect(dates.now).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
  });
});
