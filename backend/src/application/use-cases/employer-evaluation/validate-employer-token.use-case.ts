import { createHash } from 'crypto';
import { IEmployerTokenRepository } from '../../ports/employer-token.repository.port';
import { IInternshipRepository } from '../../ports/internship.repository.port';
import { ICompanyRepository } from '../../ports/company.repository.port';
import { IUserRepository } from '../../ports/user.repository.port';
import { IEmployerEvaluationRepository } from '../../ports/employer-evaluation.repository.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';

export interface ValidateEmployerTokenInput {
  plainToken: string;
}

export interface ValidateEmployerTokenResult {
  valid: true;
  internshipId: string;
  studentName: string;
  companyName: string;
  startDate: string;
  endDate: string;
}

export class ValidateEmployerTokenUseCase {
  constructor(
    private readonly employerTokenRepository: IEmployerTokenRepository,
    private readonly internshipRepository: IInternshipRepository,
    private readonly companyRepository: ICompanyRepository,
    private readonly userRepository: IUserRepository,
    private readonly employerEvaluationRepository?: IEmployerEvaluationRepository,
  ) {}

  async execute(
    input: ValidateEmployerTokenInput,
  ): Promise<ValidateEmployerTokenResult> {
    const tokenHash = createHash('sha256')
      .update(input.plainToken)
      .digest('hex');
    const token = await this.employerTokenRepository.findByTokenHash(tokenHash);

    if (!token) {
      throw new DomainException('NOT_FOUND', 'Invalid token');
    }
    if (token.type !== EmployerTokenType.EVALUATION) {
      throw new DomainException(
        'FORBIDDEN',
        'Token cannot be used for employer evaluation',
      );
    }
    if (token.isUsed) {
      throw new DomainException('TOKEN_USED', 'Token already used');
    }
    if (token.isExpired(new Date())) {
      throw new DomainException('TOKEN_EXPIRED', 'Token expired');
    }

    const internship = await this.internshipRepository.findById(
      token.internshipId,
    );
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found');
    }

    if (internship.status !== InternshipStatus.PENDING_EVALUATION) {
      throw new DomainException(
        'INVALID_STATE',
        'Bu staj şu anda işveren değerlendirmesi aşamasında değil',
      );
    }

    if (this.employerEvaluationRepository) {
      const existingEvaluation =
        await this.employerEvaluationRepository.findByInternship(internship.id);
      if (existingEvaluation) {
        throw new DomainException(
          'CONFLICT',
          'Bu staj için işveren değerlendirmesi zaten tamamlanmış',
        );
      }
    }

    const company = await this.companyRepository.findById(internship.companyId);
    if (!company) {
      throw new DomainException('NOT_FOUND', 'Company not found');
    }

    const student = await this.userRepository.findById(internship.studentId);
    if (!student) {
      throw new DomainException('NOT_FOUND', 'Student not found');
    }

    return {
      valid: true,
      internshipId: internship.id,
      studentName: `${student.firstName} ${student.lastName}`,
      companyName: company.name,
      startDate: internship.startDate.toISOString().slice(0, 10),
      endDate: internship.endDate.toISOString().slice(0, 10),
    };
  }
}
