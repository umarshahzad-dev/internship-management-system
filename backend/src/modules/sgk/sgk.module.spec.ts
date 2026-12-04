import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { ISgkTrackingRepository } from '../../application/ports/sgk-tracking.repository.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { ListSgkRecordsUseCase } from '../../application/use-cases/sgk/list-sgk-records.use-case';
import { GetSgkHistoryUseCase } from '../../application/use-cases/sgk/get-sgk-history.use-case';
import { ISgkStatusHistoryRepository } from '../../application/ports/sgk-status-history.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { DownloadSgkDocumentUseCase } from '../../application/use-cases/sgk/download-sgk-document.use-case';
import { UpdateSgkStatusUseCase } from '../../application/use-cases/sgk/update-sgk-status.use-case';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { ISgkDocumentUploadPersistence } from '../../application/ports/sgk-document-upload-persistence.port';
import { ISgkStatusPersistence } from '../../application/ports/sgk-status-persistence.port';
import { IUnitOfWork } from '../../application/ports/unit-of-work.port';
import { TransitionToOngoingUseCase } from '../../application/use-cases/sgk/transition-to-ongoing.use-case';
import { IInternshipStatusHistoryRepository } from '../../application/ports/internship-status-history.repository.port';
import { CreateSgkRecordUseCase } from '../../application/use-cases/sgk/create-sgk-record.use-case';
import { UploadSgkDocumentUseCase } from '../../application/use-cases/sgk/upload-sgk-document.use-case';
import { ExportSgkRecordsUseCase } from '../../application/use-cases/sgk/export-sgk-records.use-case';
import { ISgkRecordsWorkbookExporter } from '../../application/ports/sgk-records-workbook-exporter.port';
import { ExcelJsSgkRecordsWorkbookExporter } from '../../infrastructure/services/exceljs-sgk-records-workbook-exporter.service';
import { SgkModule } from './sgk.module';
import { InternshipModule } from '../internship/internship.module';

describe('SgkModule application wiring', () => {
  it('reuses the InternshipModule repository instead of registering a duplicate', () => {
    const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, SgkModule) as unknown[];
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, SgkModule) as Array<{
      provide?: unknown;
    }>;
    const exports = Reflect.getMetadata(MODULE_METADATA.EXPORTS, SgkModule) as unknown[];

    expect(imports).toContain(InternshipModule);
    expect(providers.some((provider) => provider.provide === ISgkTrackingRepository)).toBe(false);
    expect(exports).not.toContain(ISgkTrackingRepository);
  });

  it('binds the SGK workbook port to ExcelJS and wires the export use case', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, SgkModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useClass?: unknown;
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const exporterBinding = providers.find((provider) => provider.provide === ISgkRecordsWorkbookExporter);
    const useCaseBinding = providers.find((provider) => provider.provide === ExportSgkRecordsUseCase);

    expect(exporterBinding?.useClass).toBe(ExcelJsSgkRecordsWorkbookExporter);
    expect(useCaseBinding?.inject).toEqual([ISgkTrackingRepository, ISgkRecordsWorkbookExporter]);
    expect(useCaseBinding?.useFactory?.({}, new ExcelJsSgkRecordsWorkbookExporter()))
      .toBeInstanceOf(ExportSgkRecordsUseCase);
  });

  it('constructs SGK document upload from its existing ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, SgkModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === UploadSgkDocumentUseCase);

    expect(binding?.inject).toEqual([
      ISgkTrackingRepository,
      ISgkStatusHistoryRepository,
      IInternshipRepository,
      IFileStorage,
      IDateProvider,
      ISgkDocumentUploadPersistence,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {}, {}, {})).toBeInstanceOf(UploadSgkDocumentUseCase);
  });

  it('constructs SGK record creation from its existing repository and date ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, SgkModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === CreateSgkRecordUseCase);

    expect(binding?.inject).toEqual([
      ISgkTrackingRepository,
      IInternshipRepository,
      IDateProvider,
    ]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(CreateSgkRecordUseCase);
  });

  it('constructs the internship transition from its unit of work and clock ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, SgkModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === TransitionToOngoingUseCase);

    expect(binding?.inject).toEqual([IUnitOfWork, IDateProvider]);
    expect(binding?.useFactory?.({}, {})).toBeInstanceOf(TransitionToOngoingUseCase);
  });

  it('constructs the SGK status transition from its existing ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, SgkModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (...dependencies: unknown[]) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === UpdateSgkStatusUseCase);

    expect(binding?.inject).toEqual([
      ISgkTrackingRepository,
      IInternshipRepository,
      IDateProvider,
      ISgkStatusPersistence,
    ]);
    expect(binding?.useFactory?.({}, {}, {}, {})).toBeInstanceOf(UpdateSgkStatusUseCase);
  });

  it('constructs SGK document downloads from their existing ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, SgkModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (trackingRepository: unknown, internshipRepository: unknown, fileStorage: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === DownloadSgkDocumentUseCase);

    expect(binding?.inject).toEqual([
      ISgkTrackingRepository,
      IInternshipRepository,
      IFileStorage,
    ]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(DownloadSgkDocumentUseCase);
  });

  it('constructs SGK history queries from their existing repository ports', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, SgkModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (trackingRepository: unknown, historyRepository: unknown, internshipRepository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GetSgkHistoryUseCase);

    expect(binding?.inject).toEqual([
      ISgkTrackingRepository,
      ISgkStatusHistoryRepository,
      IInternshipRepository,
    ]);
    expect(binding?.useFactory?.({}, {}, {})).toBeInstanceOf(GetSgkHistoryUseCase);
  });

  it('constructs the SGK list query from its existing repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, SgkModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ListSgkRecordsUseCase);

    expect(binding?.inject).toEqual([ISgkTrackingRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(ListSgkRecordsUseCase);
  });
});
