import { describe, expect, it, vi } from 'vitest';
import { SystemConfigController } from './system-config.controller';
import { UserRole } from '../../domain/value-objects/role.vo';

describe('SystemConfigController admin list', () => {
  function createController(configs: unknown[]) {
    const manageUseCase = { listAdminConfigs: vi.fn().mockResolvedValue(configs) };
    const resolveUseCase = { execute: vi.fn(), override: vi.fn(), remove: vi.fn() };
    return {
      controller: new SystemConfigController(manageUseCase as never, resolveUseCase as never),
      manageUseCase,
    };
  }

  it('passes filters to the query operation and preserves pagination metadata', async () => {
    const configs = [
      { key: 'ZETA', value: 'last', description: 'Third', isPublic: false },
      { key: 'BETA', value: 'middle', description: 'Second', isPublic: true },
      { key: 'ALPHA', value: 'first', description: 'First', isPublic: true },
    ];
    const { controller, manageUseCase } = createController(configs);

    const result = await controller.getAdminConfigs(
      { user: { role: UserRole.ADMIN } } as never,
      undefined,
      '2',
      '1',
      'key',
      'asc',
    );

    expect(manageUseCase.listAdminConfigs).toHaveBeenCalledWith(UserRole.ADMIN, {
      search: undefined,
      sortBy: 'key',
      sortDir: 'asc',
    });
    expect(result).toEqual({ items: [configs[1]], page: 2, pageSize: 1, total: 3 });
  });

  it('preserves the route search and sort query arguments', async () => {
    const configs = [
      { key: 'İNŞAAT', value: 'Mühendislik Fakültesi', description: 'Bölüm ayarı', isPublic: true },
      { key: 'BİLGİSAYAR', value: 'Yazılım', description: 'Diğer bölüm', isPublic: true },
    ];
    const { controller, manageUseCase } = createController(configs);

    const result = await controller.getAdminConfigs(
      { user: { role: UserRole.ADMIN } } as never,
      'mühendİslİk',
      undefined,
      undefined,
      undefined,
      undefined,
    );

    expect(manageUseCase.listAdminConfigs).toHaveBeenCalledWith(UserRole.ADMIN, {
      search: 'mühendİslİk',
      sortBy: undefined,
      sortDir: undefined,
    });
    expect(result).toEqual({ items: configs, page: 1, pageSize: 20, total: 2 });
  });
});
