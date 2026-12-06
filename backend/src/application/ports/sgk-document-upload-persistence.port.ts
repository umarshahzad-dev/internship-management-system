import { SgkStatus } from '../../domain/enums/sgk-status.enum';

export interface PersistSgkDocumentUploadInput {
  sgkTrackingId: string;
  userId: string;
  departmentId: string;
  documentPath: string;
  now: Date;
  activate?: boolean;
}

export interface PersistSgkDocumentUploadResult {
  id: string;
  internshipId: string;
  status: SgkStatus;
  documentPath: string;
}

export abstract class ISgkDocumentUploadPersistence {
  abstract persistUpload(
    input: PersistSgkDocumentUploadInput,
  ): Promise<PersistSgkDocumentUploadResult>;
}
