import { describe, expect, it, vi } from 'vitest';
import { ManageSystemConfigUseCase } from './manage-system-config.use-case';

const configs = [
  { key: 'MAINTENANCE_MODE', value: 'false', description: 'Maintenance', isPublic: true },
  { key: 'MIN_INTERNSHIP_DAYS', value: '20', description: 'Minimum', isPublic: false },
  { key: 'MAX_INTERNSHIP_DAYS', value: '120', description: 'Maximum', isPublic: false },
];

function createUseCase(rows = configs) {
  const repository = {
    findAll: vi.fn().mockResolvedValue(rows),
    upsert: vi.fn().mockResolvedValue(undefined),
  };
  const maintenanceCache = { invalidate: vi.fn() };
  return {
    useCase: new ManageSystemConfigUseCase(repository as never, maintenanceCache as never),
    repository,
    maintenanceCache,
  };
}

describe('ManageSystemConfigUseCase', () => {
  it('returns all configurations to administrators and public configurations to other callers', async () => {
    const { useCase, repository } = createUseCase();

    await expect(useCase.getAllConfigs('ADMIN')).resolves.toEqual(configs);
    await expect(useCase.getAllConfigs('STUDENT')).resolves.toEqual([configs[0]]);

    expect(repository.findAll).toHaveBeenCalledOnce();
  });

  it('rejects non-admin updates before reading or writing configurations', async () => {
    const { useCase, repository, maintenanceCache } = createUseCase();

    await expect(useCase.updateConfig('MAINTENANCE_MODE', 'true', 'ACADEMIC'))
      .rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 });

    expect(repository.findAll).not.toHaveBeenCalled();
    expect(repository.upsert).not.toHaveBeenCalled();
    expect(maintenanceCache.invalidate).not.toHaveBeenCalled();
  });

  it('preserves maintenance invalidation after a valid maintenance-mode update', async () => {
    const { useCase, repository, maintenanceCache } = createUseCase();

    await useCase.updateConfig('MAINTENANCE_MODE', 'true', 'ADMIN');

    expect(repository.upsert).toHaveBeenCalledWith('MAINTENANCE_MODE', 'true', 'Maintenance', true);
    expect(maintenanceCache.invalidate).toHaveBeenCalledOnce();
  });

  it('preserves cross-field day-range validation before persistence', async () => {
    const { useCase, repository } = createUseCase();

    await expect(useCase.updateConfig('MAX_INTERNSHIP_DAYS', '10', 'ADMIN'))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR', statusCode: 400 });

    expect(repository.upsert).not.toHaveBeenCalled();
  });
});
