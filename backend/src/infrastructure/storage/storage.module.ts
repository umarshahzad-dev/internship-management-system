import { Module } from '@nestjs/common';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { LocalFileStorageService } from '../services/local-file-storage.service';
import { MinioFileStorageService } from '../services/minio-file-storage.service';

export function resolveStorageDriver(
  env: NodeJS.ProcessEnv = process.env,
): string {
  return (env.STORAGE_DRIVER || 'local').trim().toLowerCase();
}

export function createFileStorage(): IFileStorage {
  const driver = resolveStorageDriver();
  if (driver === 'local') {
    return new LocalFileStorageService();
  }
  if (driver === 'minio') {
    return new MinioFileStorageService();
  }
  throw new Error(
    `Unsupported STORAGE_DRIVER: "${driver}". Expected "local" or "minio".`,
  );
}

@Module({
  providers: [
    {
      provide: IFileStorage,
      useFactory: createFileStorage,
    },
  ],
  exports: [IFileStorage],
})
export class StorageModule {}
