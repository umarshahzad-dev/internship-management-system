import { Injectable, Optional } from '@nestjs/common';
import * as fs from 'fs/promises';
import { constants as fsConstants } from 'fs';
import * as path from 'path';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { resolveLocalStoragePath } from './local-file-storage-path';
import { NestApplicationLogger } from './nest-application-logger.service';

@Injectable()
export class LocalFileStorageService extends IFileStorage {
  private readonly logger: IApplicationLogger;
  private readonly baseDir = process.env.UPLOAD_DIR || './uploads';

  constructor(@Optional() logger?: IApplicationLogger) {
    super();
    this.logger = logger ?? new NestApplicationLogger();
  }

  async save(
    file: Buffer,
    directory: string,
    filename: string,
  ): Promise<string> {
    const relativePath = path.join(directory, filename);
    const targetPath = resolveLocalStoragePath(this.baseDir, relativePath);
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, file);
    const canonicalKey = (directory ? `${directory}/${filename}` : filename)
      .replace(/\\/g, '/')
      .replace(/^\/+/, '');
    this.logger.log(LocalFileStorageService.name, 'Saved file to local storage', {
      directory,
    });
    return canonicalKey;
  }

  async get(filePath: string): Promise<Buffer> {
    try {
      return await fs.readFile(resolveLocalStoragePath(this.baseDir, filePath));
    } catch (error) {
      if ((error as NodeJS.ErrnoException | null)?.code === 'ENOENT') {
        throw new DomainException('NOT_FOUND', 'File not found in storage');
      }
      throw error;
    }
  }

  async delete(filePath: string): Promise<void> {
    try {
      await fs.unlink(resolveLocalStoragePath(this.baseDir, filePath));
    } catch (error) {
      this.logger.warn(LocalFileStorageService.name, 'Failed to delete local file', {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  override async checkHealth(): Promise<void> {
    const resolvedBase = path.resolve(this.baseDir);
    await fs.mkdir(resolvedBase, { recursive: true });
    await fs.access(resolvedBase, fsConstants.R_OK | fsConstants.W_OK);
  }
}
