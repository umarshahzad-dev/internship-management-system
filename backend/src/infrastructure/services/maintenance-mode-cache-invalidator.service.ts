import { Injectable } from '@nestjs/common';
import { IMaintenanceModeCacheInvalidator } from '../../application/ports/maintenance-mode-cache-invalidator.port';
import { MaintenanceModeMiddleware } from '../../common/middleware/maintenance-mode.middleware';

@Injectable()
export class MaintenanceModeCacheInvalidator extends IMaintenanceModeCacheInvalidator {
  invalidate(): void {
    MaintenanceModeMiddleware.invalidateAll();
  }
}
