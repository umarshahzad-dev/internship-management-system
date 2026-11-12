export interface AcademicResourceRecord {
  id: string;
  departmentId: string;
  title: string;
  description: string | null;
  filePath: string;
  mimeType: string;
  sizeBytes: number | string;
  uploadedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface NewAcademicResource {
  departmentId: string;
  title: string;
  description: string | null;
  filePath: string;
  mimeType: string;
  sizeBytes: number;
  uploadedBy: string;
}

export abstract class IAcademicResourceRepository {
  abstract findByDepartment(departmentId: string): Promise<AcademicResourceRecord[]>;
  abstract create(resource: NewAcademicResource): AcademicResourceRecord;
  abstract save(resource: AcademicResourceRecord): Promise<AcademicResourceRecord>;
  abstract findByIdAndDepartment(
    id: string,
    departmentId: string,
  ): Promise<AcademicResourceRecord | null>;
  abstract deleteById(id: string): Promise<void>;
}
