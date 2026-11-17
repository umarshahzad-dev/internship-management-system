import {
  ISystemConfigRepository,
  SystemConfigData,
} from '../../ports/system-config.repository.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { IMaintenanceModeCacheInvalidator } from '../../ports/maintenance-mode-cache-invalidator.port';
import { validateSystemConfigValue } from '../../services/system-config-validation';

export interface AdminSystemConfigListOptions {
  search?: string;
  sortBy?: string;
  sortDir?: string;
}

export class ManageSystemConfigUseCase {
  // This cache is process-local; replace with Redis or another shared cache when scaling horizontally.
  private cache: { data: SystemConfigData[]; expiresAt: number } | null = null;
  private readonly TTL_MS = 5 * 60 * 1000; // 5 minutes

  constructor(
    private readonly configRepo: ISystemConfigRepository,
    private readonly maintenanceCache: IMaintenanceModeCacheInvalidator,
  ) {}

  async getAllConfigs(role?: string): Promise<SystemConfigData[]> {
    const isAdmin = role === 'ADMIN';
    const now = Date.now();

    if (!this.cache || this.cache.expiresAt < now) {
      const allData = await this.configRepo.findAll(true);
      this.cache = { data: allData, expiresAt: now + this.TTL_MS };
    }

    if (isAdmin) {
      return this.cache.data;
    }
    return this.cache.data.filter((config) => config.isPublic);
  }

  async listAdminConfigs(
    role: string,
    options: AdminSystemConfigListOptions,
  ): Promise<SystemConfigData[]> {
    const configs = await this.getAllConfigs(role);
    const filtered = configs.filter(
      (config) =>
        !options.search ||
        `${config.key} ${config.value} ${config.description}`
          .toLocaleLowerCase('tr-TR')
          .includes(options.search.toLocaleLowerCase('tr-TR')),
    );

    return [...filtered].sort((a, b) => {
      const key =
        options.sortBy === 'value'
          ? 'value'
          : options.sortBy === 'description'
            ? 'description'
            : 'key';
      const result = String(a[key]).localeCompare(String(b[key]), 'tr-TR');
      return options.sortDir === 'desc' ? -result : result;
    });
  }

  async updateConfig(key: string, value: string, role: string): Promise<void> {
    if (role !== 'ADMIN') {
      throw new DomainException(
        'FORBIDDEN',
        'Only administrators can modify system configurations',
        403,
      );
    }

    const configs = await this.configRepo.findAll(true);
    const target = configs.find((c) => c.key === key);

    if (!target) {
      throw new DomainException(
        'NOT_FOUND',
        `Configuration key '${key}' does not exist`,
        404,
      );
    }

    const validationError = validateSystemConfigValue(key, value, configs);
    if (validationError) throw new DomainException('VALIDATION_ERROR', validationError, 400);

    await this.configRepo.upsert(
      key,
      value,
      target.description,
      target.isPublic,
    );

    // Invalidate cache immediately on mutation
    this.cache = null;
    if (key === 'MAINTENANCE_MODE') this.maintenanceCache.invalidate();
  }

  async createConfig(
    key: string,
    value: string,
    description: string,
    isPublic: boolean,
    role: string,
  ): Promise<void> {
    if (role !== 'ADMIN') {
      throw new DomainException(
        'FORBIDDEN',
        'Only administrators can create system configurations',
        403,
      );
    }
    const configs = await this.configRepo.findAll(true);
    if (configs.some((c) => c.key === key)) {
      throw new DomainException(
        'CONFLICT',
        `Configuration key '${key}' already exists`,
        409,
      );
    }
    const validationError = validateSystemConfigValue(key, value, configs);
    if (validationError) throw new DomainException('VALIDATION_ERROR', validationError, 400);

    await this.configRepo.upsert(key, value, description || key, isPublic);
    this.cache = null;
  }

  invalidateMaintenanceCache() { this.maintenanceCache.invalidate(); }
}
