import {
  ISgkTrackingRepository,
  SgkTrackingProjection,
} from '../../ports/sgk-tracking.repository.port';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { SgkTracking } from '../../../domain/entities/sgk-tracking.entity';
import {
  paginate,
  PaginatedResult,
  parsePaginationParams,
} from '../../../common/pagination/paginate';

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

export interface ListSgkRecordsFilters {
  search?: string;
  status?: string;
}

export class ListSgkRecordsUseCase {
  constructor(private readonly sgkTrackingRepository: ISgkTrackingRepository) {}

  private mapItem(projection: {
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
  }): SgkRecordListItem {
    return {
      id: projection.record.id,
      internshipId: projection.record.internshipId,
      studentId: projection.studentId ?? null,
      status: projection.record.status,
      documentPath: projection.record.documentPath,
      studentName: projection.studentName,
      studentNumber: projection.studentNumber,
      tcKimlik: projection.tcKimlik,
      companyName: projection.companyName,
      taxNumber: projection.taxNumber,
      sgkNumber: projection.sgkNumber,
      city: projection.city,
      startDate: projection.startDate,
      endDate: projection.endDate,
      internshipStatus: projection.internshipStatus,
    };
  }

  async execute(
    academicDepartmentId: string,
    filters: ListSgkRecordsFilters = {},
  ): Promise<SgkRecordListItem[]> {
    const projections: Array<Partial<SgkTrackingProjection> & { record: SgkTracking }> =
      this.sgkTrackingRepository.findAllByDepartmentWithProjection
        ? await this.sgkTrackingRepository.findAllByDepartmentWithProjection(
            academicDepartmentId,
          )
        : (
            await this.sgkTrackingRepository.findAllByDepartment(
              academicDepartmentId,
            )
          ).map((record) => ({ record }));

    const mapped = projections.map((p) => this.mapItem(p));

    const trimmedStatus = filters.status?.trim();
    const trimmedSearch = filters.search?.trim().toLocaleLowerCase('tr-TR');

    return mapped.filter((item) => {
      if (trimmedStatus && item.status !== trimmedStatus) {
        return false;
      }
      if (!trimmedSearch) {
        return true;
      }
      const haystack = [
        item.studentName,
        item.studentNumber,
        item.companyName,
        item.taxNumber,
        item.status,
      ]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase('tr-TR');
      return haystack.includes(trimmedSearch);
    });
  }

  async executePaginated(
    academicDepartmentId: string,
    options: ListSgkRecordsFilters & { page?: string; pageSize?: string } = {},
  ): Promise<PaginatedResult<SgkRecordListItem>> {
    const { page, pageSize, skip, take } = parsePaginationParams(
      options.page,
      options.pageSize,
    );

    if (this.sgkTrackingRepository.findPageByDepartmentWithProjection) {
      const result =
        await this.sgkTrackingRepository.findPageByDepartmentWithProjection(
          academicDepartmentId,
          {
            search: options.search,
            status: options.status,
            skip,
            take,
          },
        );
      return {
        items: result.items.map((p) => this.mapItem(p)),
        total: result.total,
        page,
        pageSize,
      };
    }

    const records = await this.execute(academicDepartmentId, {
      search: options.search,
      status: options.status,
    });
    return paginate(records, options.page, options.pageSize);
  }
}
