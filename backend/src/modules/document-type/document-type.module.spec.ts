import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IDocumentTypeRepository } from '../../application/ports/document-type.repository.port';
import { ListDocumentTypesUseCase } from '../../application/use-cases/document-type/list-document-types.use-case';
import { DeleteDocumentTypeUseCase } from '../../application/use-cases/document-type/delete-document-type.use-case';
import { DocumentTypeModule } from './document-type.module';

describe('DocumentTypeModule application wiring', () => {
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
