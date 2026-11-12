import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IDocumentTypeRepository } from '../../application/ports/document-type.repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { CreateDocumentTypeUseCase } from '../../application/use-cases/document-type/create-document-type.use-case';
import { UpdateDocumentTypeUseCase } from '../../application/use-cases/document-type/update-document-type.use-case';
import { UploadTemplateUseCase } from '../../application/use-cases/document-type/upload-template.use-case';
import { DownloadTemplateUseCase } from '../../application/use-cases/document-type/download-template.use-case';
import { ListDocumentTypesUseCase } from '../../application/use-cases/document-type/list-document-types.use-case';
import { DeleteDocumentTypeUseCase } from '../../application/use-cases/document-type/delete-document-type.use-case';
import { DocumentTypeModule } from './document-type.module';

describe('DocumentTypeModule application wiring', () => {
  it('constructs template download from its existing ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DocumentTypeModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown, fileStorage: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === DownloadTemplateUseCase);

    expect(binding?.inject).toEqual([IDocumentTypeRepository, IFileStorage]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(DownloadTemplateUseCase);
  });

  it('constructs template upload from its existing ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DocumentTypeModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown, fileStorage: unknown, dateProvider: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === UploadTemplateUseCase);

    expect(binding?.inject).toEqual([IDocumentTypeRepository, IFileStorage, IDateProvider]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(UploadTemplateUseCase);
  });

  it('constructs document-type updates from their existing ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DocumentTypeModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown, dateProvider: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === UpdateDocumentTypeUseCase);

    expect(binding?.inject).toEqual([IDocumentTypeRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(UpdateDocumentTypeUseCase);
  });

  it('constructs document-type creation from its existing ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DocumentTypeModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown, dateProvider: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === CreateDocumentTypeUseCase);

    expect(binding?.inject).toEqual([IDocumentTypeRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(CreateDocumentTypeUseCase);
  });

  it('constructs document-type deletion from the existing repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DocumentTypeModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === DeleteDocumentTypeUseCase);

    expect(binding?.inject).toEqual([IDocumentTypeRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(DeleteDocumentTypeUseCase);
  });

  it('constructs document-type queries from the existing repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DocumentTypeModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ListDocumentTypesUseCase);

    expect(binding?.inject).toEqual([IDocumentTypeRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(ListDocumentTypesUseCase);
  });
});
