import { IDailyLogRepository } from '../../ports/daily-log.repository.port';
import { IInternshipRepository } from '../../ports/internship.repository.port';
import { IUserRepository } from '../../ports/user.repository.port';
import { ICompanyRepository } from '../../ports/company.repository.port';
import { IDepartmentRepository } from '../../ports/department.repository.port';
import { IEmployerEvaluationRepository } from '../../ports/employer-evaluation.repository.port';
import { IPdfCompiler } from '../../ports/pdf-compiler.port';
import { IConfigProvider } from '../../ports/config-provider.port';
import { IQrCodeGenerator } from '../../ports/qr-code-generator.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';

export class GenerateStajDefteriUseCase {
  constructor(
    private readonly dailyLogRepository: IDailyLogRepository,
    private readonly internshipRepository: IInternshipRepository,
    private readonly userRepository: IUserRepository,
    private readonly companyRepository: ICompanyRepository,
    private readonly departmentRepository: IDepartmentRepository,
    private readonly evaluationRepository: IEmployerEvaluationRepository,
    private readonly pdfCompiler: IPdfCompiler,
    private readonly config: IConfigProvider,
    private readonly qrCodeService: IQrCodeGenerator,
  ) {}

  async execute(
    internshipId: string,
    currentUserId: string,
    role: string,
  ): Promise<Buffer> {
    const internship = await this.internshipRepository.findById(internshipId);
    if (!internship)
      throw new DomainException('NOT_FOUND', 'Internship not found');
    if (role === 'STUDENT' && internship.studentId !== currentUserId) {
      throw new DomainException('FORBIDDEN', 'Access denied');
    }
    if (role === 'ACADEMIC') {
      const academic = await this.userRepository.findById(currentUserId);
      if (!academic || academic.departmentId !== internship.departmentId) {
        throw new DomainException('FORBIDDEN', 'Department access denied');
      }
    }
    if (
      internship.status !== InternshipStatus.PENDING_EVALUATION &&
      internship.status !== InternshipStatus.EVALUATION &&
      internship.status !== InternshipStatus.GRADED &&
      internship.status !== InternshipStatus.COMPLETED
    ) {
      throw new DomainException(
        'INVALID_STATE_TRANSITION',
        'Staj Defteri can only be generated after the internship is completed',
      );
    }

    const [user, company, department, logs, evaluation] = await Promise.all([
      this.userRepository.findById(internship.studentId),
      this.companyRepository.findById(internship.companyId),
      this.departmentRepository.findById(internship.departmentId),
      this.dailyLogRepository.findByInternship(internshipId),
      this.evaluationRepository.findByInternship(internshipId),
    ]);
    if (!user || !company || !department)
      throw new DomainException(
        'INTERNAL_ERROR',
        'Data integrity failure',
      );

    const tcKimlik = user.tcKimlik?.trim();
    if (!tcKimlik) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Student TC Kimlik number is required to generate Staj Defteri',
      );
    }
    const studentNumber = user.studentNumber?.trim();
    if (!studentNumber) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Student number is required to generate Staj Defteri',
      );
    }

    const frontendUrls = await this.config.get<string>(
      'FRONTEND_URLS',
      'http://localhost:5183',
    );
    const verificationUrl = `${frontendUrls.split(',')[0].trim()}/verify/${internship.id}`;
    const qrCodeBase64 = await this.qrCodeService.generateBase64(verificationUrl);

    const isEmployerApproved = Boolean(internship.employerLogsApprovedAt);
    const approvalDate = isEmployerApproved
      ? (internship.employerLogsApprovedAt as Date).toISOString().slice(0, 10)
      : 'Onay Bekliyor';

    const payload = {
      student: {
        name: `${user.firstName} ${user.lastName}`,
        number: studentNumber,
        tc: tcKimlik,
      },
      department: {
        name: department.name,
        faculty: department.facultyName?.trim() || '-',
        headName: department.headFullName?.trim() || '-',
        headTitle: department.headTitle?.trim() || '-',
      },
      company: {
        name: company.name,
        address: company.address?.trim() || '-',
        supervisorName:
          evaluation?.employerName?.trim() ||
          internship.supervisor?.fullName?.trim() ||
          company.contactPerson?.trim() ||
          '-',
        supervisorTitle: internship.supervisor?.title?.trim() || '-',
      },
      internship: {
        startDate: internship.startDate.toISOString().slice(0, 10),
        endDate: internship.endDate.toISOString().slice(0, 10),
        totalDays: logs.length.toString(),
      },
      evaluation: {
        approvalDate,
        isEmployerApproved,
      },
      qrCodeBase64,
      verificationUrl,
      logs: logs.map((log) => ({
        date: log.logDate.toISOString().slice(0, 10),
        department: department.name,
        content: log.content,
      })),
    };

    return this.pdfCompiler.compile('staj_defteri.typ', payload);
  }
}
