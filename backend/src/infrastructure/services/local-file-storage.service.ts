import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs/promises';
import * as path from 'path';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { resolveLocalStoragePath } from './local-file-storage-path';

@Injectable()
export class LocalFileStorageService extends IFileStorage {
  private readonly logger = new Logger(LocalFileStorageService.name);
  private readonly baseDir = process.env.UPLOAD_DIR || './uploads';

  // Local storage is process-local and is not shared across replicas; use MinIO/S3 in production.
  async save(
    file: Buffer,
    directory: string,
    filename: string,
  ): Promise<string> {
    const dirPath = path.join(this.baseDir, directory);
    await fs.mkdir(dirPath, { recursive: true });
    const filePath = path.join(dirPath, filename);
    await fs.writeFile(filePath, file);
    this.logger.log(`Saved file to ${filePath}`);
    return filePath;
  }

  async get(filePath: string): Promise<Buffer> {
    return fs.readFile(resolveLocalStoragePath(this.baseDir, filePath));
  }

  async delete(filePath: string): Promise<void> {
    try {
      await fs.unlink(resolveLocalStoragePath(this.baseDir, filePath));
    } catch (error) {
      this.logger.warn(`Failed to delete file ${filePath}: ${error}`);
    }
  }
}
