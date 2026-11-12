import { describe, expect, it, vi } from 'vitest';
import { ListCompaniesUseCase } from './list-companies.use-case';

const company = () => ({
  id: 'company-1', name: 'Example Ltd', taxNumber: 'TAX-1', sgkNumber: 'SGK-1', iban: 'TR00',
  city: 'Konya', industry: 'Software', isVerified: false, isActive: false,
});

describe('ListCompaniesUseCase', () => {
  it('passes admin filters including false values and returns sensitive company fields', async () => {
    const repository = { findAll: vi.fn().mockResolvedValue([company()]) };

    const result = await new ListCompaniesUseCase(repository).execute({
      currentUserRole: 'ADMIN', search: 'Example', city: 'Konya', industry: 'Software',
      isActive: false, isVerified: false,
    });

    expect(repository.findAll).toHaveBeenCalledWith({
      search: 'Example', city: 'Konya', industry: 'Software', isActive: false, isVerified: false,
    });
    expect(result).toEqual([{
      id: 'company-1', name: 'Example Ltd', taxNumber: 'TAX-1', sgkNumber: 'SGK-1', iban: 'TR00',
      city: 'Konya', industry: 'Software', isVerified: false, isActive: false,
    }]);
  });

  it('defaults non-admin results to active companies and omits sensitive fields', async () => {
    const repository = { findAll: vi.fn().mockResolvedValue([company()]) };

    const result = await new ListCompaniesUseCase(repository).execute({ currentUserRole: 'STUDENT' });

    expect(repository.findAll).toHaveBeenCalledWith({ isActive: true });
    expect(result).toEqual([{
      id: 'company-1', name: 'Example Ltd', city: 'Konya', industry: 'Software',
      isVerified: false, isActive: false,
    }]);
    expect(result[0]).not.toHaveProperty('taxNumber');
    expect(result[0]).not.toHaveProperty('sgkNumber');
    expect(result[0]).not.toHaveProperty('iban');
  });

  it('preserves explicit inactive filter and omits empty string filters', async () => {
    const repository = { findAll: vi.fn().mockResolvedValue([]) };

    await new ListCompaniesUseCase(repository).execute({
      currentUserRole: 'ACADEMIC', search: '', city: '', industry: '', isActive: false, isVerified: false,
    });

    expect(repository.findAll).toHaveBeenCalledWith({ isActive: false, isVerified: false });
  });
});
