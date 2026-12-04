import { IInternshipRepository } from '../../ports/internship.repository.port';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { IUserRepository } from '../../ports/user.repository.port';
import { ICompanyRepository } from '../../ports/company.repository.port';
import { Internship } from '../../../domain/entities/internship.entity';
import {
  paginate,
  PaginatedResult,
  parsePaginationParams,
} from '../../../common/pagination/paginate';

export interface InternshipListProjection {
  internship: Internship;
  studentName: string;
  studentNumber: string | null;
  companyName: string;
}

export interface ListInternshipsInput {
  role: string;
  userId: string;
  departmentId?: string | null;
}

export interface InternshipListItem {
  id: string;
  departmentId: string;
  studentId: string;
  companyId: string;
  status: InternshipStatus;
  startDate: string;
  endDate: string;
  locked: boolean;
  approvedAt: string | null;
  employerApprovalIp: string | null;
  employerApprovalTimestamp: string | null;
  commissionApprovalUserId: string | null;
  commissionApprovalTimestamp: string | null;
  employerLogsApprovedAt: string | null;
  studentName?: string;
  studentNumber?: string | null;
  companyName?: string;
}

export class ListInternshipsUseCase {
  constructor(
    private readonly internshipRepository: IInternshipRepository,
    private readonly userRepository?: IUserRepository,
    private readonly companyRepository?: ICompanyRepository,
  ) {}

  private resolveScope(input: ListInternshipsInput): {
    studentId?: string;
    departmentId?: string;
  } {
    if (input.role === 'STUDENT') {
      return { studentId: input.userId };
    }
    if (input.role === 'ACADEMIC') {
      if (!input.departmentId) {
        throw new Error('Department ID is required for non-student list');
      }
      return { departmentId: input.departmentId };
    }
    throw new DomainException('FORBIDDEN', 'Insufficient permissions');
  }

  private mapItem(
    internship: Internship,
    projection?: InternshipListProjection,
    student?: { firstName: string; lastName: string; studentNumber: string | null } | null,
    company?: { name: string } | null,
  ): InternshipListItem {
    return {
      id: internship.id,
      departmentId: internship.departmentId,
      studentId: internship.studentId,
      companyId: internship.companyId,
      status: internship.status,
      startDate: internship.startDate.toISOString().slice(0, 10),
      endDate: internship.endDate.toISOString().slice(0, 10),
      locked: internship.locked,
      approvedAt: internship.approvedAt
        ? internship.approvedAt.toISOString()
        : null,
      employerApprovalIp: internship.employerApprovalIp,
      employerApprovalTimestamp: internship.employerApprovalTimestamp
        ? internship.employerApprovalTimestamp.toISOString()
        : null,
      commissionApprovalUserId: internship.commissionApprovalUserId,
      commissionApprovalTimestamp: internship.commissionApprovalTimestamp
        ? internship.commissionApprovalTimestamp.toISOString()
        : null,
      employerLogsApprovedAt: internship.employerLogsApprovedAt
        ? internship.employerLogsApprovedAt.toISOString()
        : null,
      studentName:
        projection?.studentName ??
        (student ? `${student.firstName} ${student.lastName}`.trim() : undefined),
      studentNumber: projection?.studentNumber ?? student?.studentNumber,
      companyName: projection?.companyName ?? company?.name,
    };
  }

  async execute(input: ListInternshipsInput): Promise<InternshipListItem[]> {
    const scope = this.resolveScope(input);
    let internships: Internship[] = [];
    let projections: InternshipListProjection[] | undefined;

    if (this.internshipRepository.findAllWithProjection) {
      projections = await this.internshipRepository.findAllWithProjection(scope);
    }

    if (projections) {
      internships = projections.map((item) => item.internship);
    } else if (scope.studentId) {
      internships = await this.internshipRepository.findAllByStudent(scope.studentId);
    } else if (scope.departmentId) {
      internships = await this.internshipRepository.findAllByDepartment(scope.departmentId);
    }

    const projectionById = projections
      ? new Map(projections.map((item) => [item.internship.id, item]))
      : null;

    return Promise.all(
      internships.map(async (internship) => {
        const projection = projectionById?.get(internship.id);
        const [student, company] = projection
          ? [null, null]
          : await Promise.all([
              this.userRepository?.findById(internship.studentId),
              this.companyRepository?.findById(internship.companyId),
            ]);
        return this.mapItem(internship, projection, student, company);
      }),
    );
  }

  async executePaginated(
    input: ListInternshipsInput & { page?: string; pageSize?: string },
  ): Promise<PaginatedResult<InternshipListItem>> {
    const scope = this.resolveScope(input);
    const { page, pageSize, skip, take } = parsePaginationParams(
      input.page,
      input.pageSize,
    );

    if (this.internshipRepository.findPageWithProjection) {
      const result = await this.internshipRepository.findPageWithProjection({
        ...scope,
        skip,
        take,
      });
      return {
        items: result.items.map((item) => this.mapItem(item.internship, item)),
        total: result.total,
        page,
        pageSize,
      };
    }

    return paginate(await this.execute(input), input.page, input.pageSize);
  }
}
