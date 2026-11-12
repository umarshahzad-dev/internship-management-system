import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { IApplicationDocumentRepository } from '../../application/ports/application-document.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { IDocumentTypeRepository } from '../../application/ports/document-type.repository.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { UploadApplicationDocumentUseCase } from '../../application/use-cases/application-document/upload-application-document.use-case';
import { ListApplicationDocumentsUseCase } from '../../application/use-cases/application-document/list-application-documents.use-case';
import { AcceptApplicationDocumentUseCase } from '../../application/use-cases/application-document/accept-application-document.use-case';
import { RejectApplicationDocumentUseCase } from '../../application/use-cases/application-document/reject-application-document.use-case';
import { ApplicationDocumentModule } from './application-document.module';

describe('ApplicationDocumentModule application wiring', () => {
  const providers = () => Reflect.getMetadata(MODULE_METADATA.PROVIDERS, ApplicationDocumentModule) as Array<{
    provide?: unknown;
    inject?: unknown[];
    useFactory?: (...dependencies: unknown[]) => unknown;
  }>;

  it('constructs uploads from this module’s existing local-storage ports', () => {
    const binding = providers().find((provider) => provider.provide === UploadApplicationDocumentUseCase);

    expect(binding?.inject).toEqual([
      IApplicationDocumentRepository, IInternshipRepository, IDocumentTypeRepository, IFileStorage, IDateProvider,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {}, {})).toBeInstanceOf(UploadApplicationDocumentUseCase);
  });

  it('constructs document lists from this module’s repository ports', () => {
    const binding = providers().find((provider) => provider.provide === ListApplicationDocumentsUseCase);

    expect(binding?.inject).toEqual([
      IApplicationDocumentRepository, IInternshipRepository, IDocumentTypeRepository,
    ]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(ListApplicationDocumentsUseCase);
  });

  it('constructs document acceptance from this module’s repository and clock ports', () => {
    const binding = providers().find((provider) => provider.provide === AcceptApplicationDocumentUseCase);

    expect(binding?.inject).toEqual([IApplicationDocumentRepository, IInternshipRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(AcceptApplicationDocumentUseCase);
  });

  it('constructs document rejection from this module’s repository and clock ports', () => {
    const binding = providers().find((provider) => provider.provide === RejectApplicationDocumentUseCase);

    expect(binding?.inject).toEqual([IApplicationDocumentRepository, IInternshipRepository, IDateProvider]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(RejectApplicationDocumentUseCase);
  });
});
