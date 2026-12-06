import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DocumentTypeModule } from '../document-type/document-type.module';
import { InternshipModule } from '../internship/internship.module';
import { ApplicationDocumentController } from './application-document.controller';
import { UploadApplicationDocumentUseCase } from '../../application/use-cases/application-document/upload-application-document.use-case';
import { ListApplicationDocumentsUseCase } from '../../application/use-cases/application-document/list-application-documents.use-case';
import { AcceptApplicationDocumentUseCase } from '../../application/use-cases/application-document/accept-application-document.use-case';
import { RejectApplicationDocumentUseCase } from '../../application/use-cases/application-document/reject-application-document.use-case';
import { IApplicationDocumentRepository } from '../../application/ports/application-document.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { IDocumentTypeRepository } from '../../application/ports/document-type.repository.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { StorageModule } from '../../infrastructure/storage/storage.module';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { RolesGuard } from '../user/guards/roles.guard';

@Module({
  imports: [
    AuthModule,
    DocumentTypeModule,
    InternshipModule,
    StorageModule,
  ],
  controllers: [ApplicationDocumentController],
  providers: [
    {
      provide: UploadApplicationDocumentUseCase,
      useFactory: (
        documents: IApplicationDocumentRepository,
        internships: IInternshipRepository,
        documentTypes: IDocumentTypeRepository,
        storage: IFileStorage,
        dates: IDateProvider,
      ) => new UploadApplicationDocumentUseCase(documents, internships, documentTypes, storage, dates),
      inject: [
        IApplicationDocumentRepository,
        IInternshipRepository,
        IDocumentTypeRepository,
        IFileStorage,
        IDateProvider,
      ],
    },
    {
      provide: ListApplicationDocumentsUseCase,
      useFactory: (
        documents: IApplicationDocumentRepository,
        internships: IInternshipRepository,
        documentTypes: IDocumentTypeRepository,
      ) => new ListApplicationDocumentsUseCase(documents, internships, documentTypes),
      inject: [IApplicationDocumentRepository, IInternshipRepository, IDocumentTypeRepository],
    },
    {
      provide: AcceptApplicationDocumentUseCase,
      useFactory: (
        documents: IApplicationDocumentRepository,
        internships: IInternshipRepository,
        dates: IDateProvider,
      ) => new AcceptApplicationDocumentUseCase(documents, internships, dates),
      inject: [IApplicationDocumentRepository, IInternshipRepository, IDateProvider],
    },
    {
      provide: RejectApplicationDocumentUseCase,
      useFactory: (
        documents: IApplicationDocumentRepository,
        internships: IInternshipRepository,
        dates: IDateProvider,
      ) => new RejectApplicationDocumentUseCase(documents, internships, dates),
      inject: [IApplicationDocumentRepository, IInternshipRepository, IDateProvider],
    },
    RolesGuard,
  ],
})
export class ApplicationDocumentModule {}
