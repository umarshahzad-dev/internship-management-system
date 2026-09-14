import { Injectable } from '@nestjs/common';
import { IInternshipRepository } from '../../ports/internship.repository.port';
import { IUserRepository } from '../../ports/user.repository.port';
import { ICompanyRepository } from '../../ports/company.repository.port';
import { IDepartmentRepository } from '../../ports/department.repository.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { PublicVerificationMapper } from '../../../infrastructure/mappers/public-verification.mapper';

export interface VerifySignatureResponse {
  valid: boolean;
  university: string;
  faculty: string;
  department: string;
  student: {
    name: string;
    number: string;
  };
  internship: {
    company: string;
    startDate: string;
    endDate: string;
  };
  audit: {
    uuid: string;
    studentDeclarationAt: string | null;
    employerApprovalAt: string | null;
    commissionApprovalAt: string | null;
    finalizationAt: string | null;
  };
}

@Injectable()
export class VerifyInternshipSignatureUseCase {
  constructor(
    private readonly internshipRepository: IInternshipRepository,
    private readonly userRepository: IUserRepository,
    private readonly companyRepository: ICompanyRepository,
    private readonly departmentRepository: IDepartmentRepository,
  ) {}

  async execute(internshipId: string): Promise<VerifySignatureResponse> {
    const internship = await this.internshipRepository.findById(internshipId);
    if (!internship) {
      throw new DomainException(
        'NOT_FOUND',
        'Internship record not found',
        404,
      );
    }

    const [student, company, department] = await Promise.all([
      this.userRepository.findById(internship.studentId),
      this.companyRepository.findById(internship.companyId),
      this.departmentRepository.findById(internship.departmentId),
    ]);

    if (!student || !company) {
      throw new DomainException(
        'INTERNAL_ERROR',
        'Data integrity failure',
        500,
      );
    }

    return PublicVerificationMapper.toResponse({
      internship,
      student,
      company,
      department,
    });
  }
}
