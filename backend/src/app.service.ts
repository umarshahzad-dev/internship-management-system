import {
  Injectable,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { IApplicationLogger } from './application/ports/application-logger.port';
import { IFileStorage } from './application/ports/file-storage.port';
import { NestApplicationLogger } from './infrastructure/services/nest-application-logger.service';

export interface ReadinessStatus {
  status: 'ok' | 'error';
  checks: {
    database: 'ok' | 'unavailable';
    storage: 'ok' | 'unavailable';
  };
  timestamp: string;
}

@Injectable()
export class AppService {
  private readonly logger: IApplicationLogger;

  constructor(
    private readonly dataSource: DataSource,
    @Optional() private readonly fileStorage?: IFileStorage,
    @Optional() logger?: IApplicationLogger,
  ) {
    this.logger = logger ?? new NestApplicationLogger();
  }

  getHealth(): { status: 'ok'; timestamp: string } {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  async getReadiness(): Promise<ReadinessStatus> {
    let databaseOk = false;
    let storageOk = false;

    try {
      await this.dataSource.query('SELECT 1');
      databaseOk = true;
    } catch (error) {
      this.logger.error(
        AppService.name,
        'Readiness database check failed',
        error instanceof Error ? error.stack : String(error),
      );
    }

    try {
      if (this.fileStorage) {
        await this.fileStorage.checkHealth();
      }
      storageOk = true;
    } catch (error) {
      this.logger.error(
        AppService.name,
        'Readiness file storage check failed',
        error instanceof Error ? error.stack : String(error),
      );
    }

    const payload: ReadinessStatus = {
      status: databaseOk && storageOk ? 'ok' : 'error',
      checks: {
        database: databaseOk ? 'ok' : 'unavailable',
        storage: storageOk ? 'ok' : 'unavailable',
      },
      timestamp: new Date().toISOString(),
    };

    if (!databaseOk || !storageOk) {
      throw new ServiceUnavailableException(payload);
    }

    return payload;
  }

  async getDatabaseHealth(): Promise<{ status: string; dbTime: string }> {
    try {
      const result = await this.dataSource.query('SELECT NOW() as now');
      return {
        status: 'ok',
        dbTime: result[0].now,
      };
    } catch (error) {
      this.logger.error(
        AppService.name,
        'Database health check failed',
        error instanceof Error ? error.stack : String(error),
      );
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'unavailable',
      });
    }
  }
}
