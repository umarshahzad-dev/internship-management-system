import { MODULE_METADATA } from '@nestjs/common/constants';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { ISystemConfigRepository } from '../../application/ports/system-config.repository.port';
import { IDepartmentConfigRepository } from '../../application/ports/department-config.repository.port';
import { IMaintenanceModeCacheInvalidator } from '../../application/ports/maintenance-mode-cache-invalidator.port';
import { ManageSystemConfigUseCase } from '../../application/use-cases/system-config/manage-system-config.use-case';
import { ResolveConfigValueUseCase } from '../../application/use-cases/system-config/resolve-config-value.use-case';
import { MaintenanceModeCacheInvalidator } from '../../infrastructure/services/maintenance-mode-cache-invalidator.service';
import { MaintenanceModeMiddleware } from '../../common/middleware/maintenance-mode.middleware';
import { SystemConfigModule } from './system-config.module';

describe('SystemConfigModule application wiring', () => {
  const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, SystemConfigModule) as Array<{
    provide?: unknown;
    useClass?: unknown;
    inject?: unknown[];
    useFactory?: (...dependencies: unknown[]) => unknown;
  }>;

  it('binds maintenance-cache invalidation to the existing middleware adapter', () => {
    const binding = providers.find((provider) => provider.provide === IMaintenanceModeCacheInvalidator);

    expect(binding?.useClass).toBe(MaintenanceModeCacheInvalidator);
  });

  it('constructs configuration management from its repository, invalidation, and resolve-config ports', () => {
    const binding = providers.find((provider) => provider.provide === ManageSystemConfigUseCase);

    expect(binding?.inject).toEqual([
      ISystemConfigRepository,
      IMaintenanceModeCacheInvalidator,
      ResolveConfigValueUseCase,
    ]);
    expect(
      binding?.useFactory?.({}, {}, { invalidateCache: vi.fn() }),
    ).toBeInstanceOf(ManageSystemConfigUseCase);
  });

  it('constructs department resolution from the global and department repositories', () => {
    const binding = providers.find((provider) => provider.provide === ResolveConfigValueUseCase);

    expect(binding?.inject).toEqual([ISystemConfigRepository, IDepartmentConfigRepository]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(ResolveConfigValueUseCase);
  });

  it('resolves the declared use-case factories through the Nest dependency injector', async () => {
    const configManagement = providers.find((provider) => provider.provide === ManageSystemConfigUseCase);
    const configResolution = providers.find((provider) => provider.provide === ResolveConfigValueUseCase);
    const maintenanceInvalidator = providers.find(
      (provider) => provider.provide === IMaintenanceModeCacheInvalidator,
    );
    const testingModule = await Test.createTestingModule({
      providers: [
        { provide: ISystemConfigRepository, useValue: {} },
        { provide: IDepartmentConfigRepository, useValue: {} },
        configManagement as never,
        configResolution as never,
        maintenanceInvalidator as never,
      ],
    }).compile();

    const invalidateAll = vi.spyOn(MaintenanceModeMiddleware, 'invalidateAll');
    const manager = testingModule.get(ManageSystemConfigUseCase);

    expect(manager).toBeInstanceOf(ManageSystemConfigUseCase);
    expect(testingModule.get(ResolveConfigValueUseCase)).toBeInstanceOf(ResolveConfigValueUseCase);
    manager.invalidateMaintenanceCache();
    expect(invalidateAll).toHaveBeenCalledOnce();

    await testingModule.close();
    invalidateAll.mockRestore();
  });
});
