import { MODULE_METADATA } from '@nestjs/common/constants';
import type { Provider } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { LocalFileStorageService } from '../services/local-file-storage.service';
import { MinioFileStorageService } from '../services/minio-file-storage.service';
import { StorageModule } from './storage.module';
import { ApplicationDocumentModule } from '../../modules/application-document/application-document.module';
import { DailyLogModule } from '../../modules/daily-log/daily-log.module';
import { DocumentTypeModule } from '../../modules/document-type/document-type.module';
import { EmployerEvaluationModule } from '../../modules/employer-evaluation/employer-evaluation.module';
import { SgkModule } from '../../modules/sgk/sgk.module';

describe('StorageModule', () => {
  const originalDriver = process.env.STORAGE_DRIVER;
  const originalAccessKey = process.env.MINIO_ACCESS_KEY;
  const originalSecretKey = process.env.MINIO_SECRET_KEY;

  afterEach(() => {
    if (originalDriver === undefined) delete process.env.STORAGE_DRIVER;
    else process.env.STORAGE_DRIVER = originalDriver;

    if (originalAccessKey === undefined) delete process.env.MINIO_ACCESS_KEY;
    else process.env.MINIO_ACCESS_KEY = originalAccessKey;

    if (originalSecretKey === undefined) delete process.env.MINIO_SECRET_KEY;
    else process.env.MINIO_SECRET_KEY = originalSecretKey;
  });

  it('defaults to LocalFileStorageService when STORAGE_DRIVER is unset or local', async () => {
    delete process.env.STORAGE_DRIVER;
    const moduleRef = await Test.createTestingModule({
      imports: [StorageModule],
    }).compile();

    expect(moduleRef.get(IFileStorage)).toBeInstanceOf(LocalFileStorageService);
    await moduleRef.close();
  });

  it('selects MinioFileStorageService when STORAGE_DRIVER=minio and credentials are configured', async () => {
    process.env.STORAGE_DRIVER = 'minio';
    process.env.MINIO_ACCESS_KEY = 'test-access-key';
    process.env.MINIO_SECRET_KEY = 'test-secret-key';

    const moduleRef = await Test.createTestingModule({
      imports: [StorageModule],
    }).compile();

    expect(moduleRef.get(IFileStorage)).toBeInstanceOf(MinioFileStorageService);
    await moduleRef.close();
  });

  it('fails fast when STORAGE_DRIVER=minio without credentials or when driver is invalid', async () => {
    process.env.STORAGE_DRIVER = 'minio';
    delete process.env.MINIO_ACCESS_KEY;
    delete process.env.MINIO_SECRET_KEY;

    await expect(
      Test.createTestingModule({ imports: [StorageModule] }).compile(),
    ).rejects.toThrow('MINIO_ACCESS_KEY and MINIO_SECRET_KEY');

    process.env.STORAGE_DRIVER = 's3-invalid';
    await expect(
      Test.createTestingModule({ imports: [StorageModule] }).compile(),
    ).rejects.toThrow('Unsupported STORAGE_DRIVER');
  });

  it('is imported without duplicate IFileStorage bindings across feature modules', () => {
    for (const moduleType of [
      ApplicationDocumentModule,
      DailyLogModule,
      DocumentTypeModule,
      EmployerEvaluationModule,
      SgkModule,
    ]) {
      const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, moduleType) as unknown[];
      const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, moduleType) as Provider[];

      expect(imports).toContain(StorageModule);
      expect(
        providers.some(
          (provider) =>
            typeof provider === 'object' &&
            provider !== null &&
            'provide' in provider &&
            provider.provide === IFileStorage,
        ),
      ).toBe(false);
    }
  });
});
