import { DocumentSource } from '../../domain/enums/document-source.enum';

export interface AcademicDocumentTypeRecord {
  id: string;
  departmentId: string;
  name: string;
  description: string | null;
  isRequired: boolean;
  source: DocumentSource;
  allowedFileTypes: string[];
  maxFileSize: number;
  templatePath: string | null;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface NewAcademicDocumentType {
  departmentId: string;
  name: string;
  description: string | null;
  source: DocumentSource;
  allowedFileTypes: string[];
  maxFileSize: number;
  isRequired: boolean;
  displayOrder: number;
}

export abstract class IAcademicDocumentTypeRepository {
  abstract findByDepartment(departmentId: string): Promise<AcademicDocumentTypeRecord[]>;
  abstract create(record: NewAcademicDocumentType): AcademicDocumentTypeRecord;
  abstract findByIdAndDepartment(
    id: string,
    departmentId: string,
  ): Promise<AcademicDocumentTypeRecord | null>;
  abstract save(record: AcademicDocumentTypeRecord): Promise<AcademicDocumentTypeRecord>;
  abstract deleteById(id: string): Promise<void>;
}
