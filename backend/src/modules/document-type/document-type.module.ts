import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { DocumentTypeController } from './document-type.controller';
import { ListDocumentTypesUseCase } from '../../application/use-cases/document-type/list-document-types.use-case';
import { CreateDocumentTypeUseCase } from '../../application/use-cases/document-type/create-document-type.use-case';
import { UpdateDocumentTypeUseCase } from '../../application/use-cases/document-type/update-document-type.use-case';
import { DeleteDocumentTypeUseCase } from '../../application/use-cases/document-type/delete-document-type.use-case';
import { UploadTemplateUseCase } from '../../application/use-cases/document-type/upload-template.use-case';
import { DownloadTemplateUseCase } from '../../application/use-cases/document-type/download-template.use-case';
import { DocumentTypeRepository } from '../../infrastructure/repositories/document-type.repository';
import { DocumentTypeEntity } from '../../infrastructure/database/entities/document-type.entity';
import { IDocumentTypeRepository } from '../../application/ports/document-type.repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { StorageModule } from '../../infrastructure/storage/storage.module';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { RolesGuard } from '../user/guards/roles.guard';

@Module({
  imports: [AuthModule, StorageModule, TypeOrmModule.forFeature([DocumentTypeEntity])],
  controllers: [DocumentTypeController],
  providers: [
    { provide: IDocumentTypeRepository, useClass: DocumentTypeRepository },
    {
      provide: ListDocumentTypesUseCase,
      useFactory: (repository: IDocumentTypeRepository) => new ListDocumentTypesUseCase(repository),
      inject: [IDocumentTypeRepository],
    },
    {
      provide: CreateDocumentTypeUseCase,
      useFactory: (repository: IDocumentTypeRepository, dateProvider: IDateProvider) =>
        new CreateDocumentTypeUseCase(repository, dateProvider),
      inject: [IDocumentTypeRepository, IDateProvider],
    },
    {
      provide: UpdateDocumentTypeUseCase,
      useFactory: (repository: IDocumentTypeRepository, dateProvider: IDateProvider) =>
        new UpdateDocumentTypeUseCase(repository, dateProvider),
      inject: [IDocumentTypeRepository, IDateProvider],
    },
    {
      provide: DeleteDocumentTypeUseCase,
      useFactory: (repository: IDocumentTypeRepository) => new DeleteDocumentTypeUseCase(repository),
      inject: [IDocumentTypeRepository],
    },
    {
      provide: UploadTemplateUseCase,
      useFactory: (
        repository: IDocumentTypeRepository,
        fileStorage: IFileStorage,
        dateProvider: IDateProvider,
      ) => new UploadTemplateUseCase(repository, fileStorage, dateProvider),
      inject: [IDocumentTypeRepository, IFileStorage, IDateProvider],
    },
    {
      provide: DownloadTemplateUseCase,
      useFactory: (repository: IDocumentTypeRepository, fileStorage: IFileStorage) =>
        new DownloadTemplateUseCase(repository, fileStorage),
      inject: [IDocumentTypeRepository, IFileStorage],
    },
    RolesGuard,
  ],
  exports: [IDocumentTypeRepository],
})
export class DocumentTypeModule {}
