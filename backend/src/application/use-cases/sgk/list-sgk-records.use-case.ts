import { Injectable } from '@nestjs/common';
import { ISgkTrackingRepository } from '../../ports/sgk-tracking.repository.port';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { SgkTracking } from '../../../domain/entities/sgk-tracking.entity';

export interface SgkRecordListItem {
  id: string;
  internshipId: string;
  studentId: string | null;
  status: SgkStatus;
  documentPath: string | null;
  studentName?: string;
  studentNumber?: string | null;
  tcKimlik?: string | null;
  companyName?: string;
  taxNumber?: string;
  sgkNumber?: string | null;
  city?: string | null;
  startDate?: string;
  endDate?: string;
  internshipStatus?: string;
}

@Injectable()
export class ListSgkRecordsUseCase {
  constructor(private readonly sgkTrackingRepository: ISgkTrackingRepository) {}

  async execute(academicDepartmentId: string): Promise<SgkRecordListItem[]> {
    const projections: Array<{
      record: SgkTracking;
      studentId?: string | null;
      studentName?: string;
      studentNumber?: string | null;
      tcKimlik?: string | null;
      companyName?: string;
      taxNumber?: string;
      sgkNumber?: string | null;
      city?: string | null;
      startDate?: string;
      endDate?: string;
      internshipStatus?: string;
    }> = this.sgkTrackingRepository.findAllByDepartmentWithProjection
      ? await this.sgkTrackingRepository.findAllByDepartmentWithProjection(
          academicDepartmentId,
        )
      : (
          await this.sgkTrackingRepository.findAllByDepartment(
            academicDepartmentId,
          )
        ).map((record) => ({ record }));

    return projections.map(
      ({
        record,
        studentId,
        studentName,
        studentNumber,
        tcKimlik,
        companyName,
        taxNumber,
        sgkNumber,
        city,
        startDate,
        endDate,
        internshipStatus,
      }) => ({
        id: record.id,
        internshipId: record.internshipId,
        studentId: studentId ?? null,
        status: record.status,
        documentPath: record.documentPath,
        studentName,
        studentNumber,
        tcKimlik,
        companyName,
        taxNumber,
        sgkNumber,
        city,
        startDate,
        endDate,
        internshipStatus,
      }),
    );
  }
}
