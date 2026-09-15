import { SgkTracking } from '../../domain/entities/sgk-tracking.entity';

export abstract class ISgkTrackingRepository {
  abstract findById(id: string): Promise<SgkTracking | null>;
  abstract findByInternship(internshipId: string): Promise<SgkTracking | null>;
  abstract create(tracking: SgkTracking): Promise<SgkTracking>;
  abstract update(tracking: SgkTracking): Promise<SgkTracking>;
  abstract findAllByDepartment(departmentId: string): Promise<SgkTracking[]>;
  abstract findAllByDepartmentWithProjection(departmentId: string): Promise<Array<{
    record: SgkTracking;
    studentName: string;
    studentNumber: string | null;
    tcKimlik: string | null;
    companyName: string;
    taxNumber?: string;
    sgkNumber?: string | null;
    city?: string | null;
    startDate: string;
    endDate: string;
    internshipStatus: string;
  }>>;
}
