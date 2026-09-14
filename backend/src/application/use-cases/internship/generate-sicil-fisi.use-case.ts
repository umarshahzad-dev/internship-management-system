import { Injectable } from '@nestjs/common';
import { IInternshipRepository } from '../../ports/internship.repository.port';
import { IUserRepository } from '../../ports/user.repository.port';
import { ICompanyRepository } from '../../ports/company.repository.port';
import { IDepartmentRepository } from '../../ports/department.repository.port';
import { IEmployerEvaluationRepository } from '../../ports/employer-evaluation.repository.port';
import { IPdfCompiler } from '../../ports/pdf-compiler.port';
import { IConfigProvider } from '../../ports/config-provider.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { QrCodeService } from '../../../infrastructure/services/qr-code.service';

@Injectable()
export class GenerateSicilFisiUseCase {
  constructor(
    private readonly internshipRepository: IInternshipRepository,
    private readonly userRepository: IUserRepository,
    private readonly companyRepository: ICompanyRepository,
    private readonly departmentRepository: IDepartmentRepository,
    private readonly evaluationRepository: IEmployerEvaluationRepository,
    private readonly pdfCompiler: IPdfCompiler,
    private readonly config: IConfigProvider,
    private readonly qrCodeService: QrCodeService,
  ) {}

  async execute(
    internshipId: string,
    departmentIdOrUserId: string,
    role: string,
  ): Promise<Buffer> {
    const internship = await this.internshipRepository.findById(internshipId);
    if (!internship)
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    if (role === 'STUDENT') {
      if (internship.studentId !== departmentIdOrUserId) {
        throw new DomainException('FORBIDDEN', 'Access denied', 403);
      }
    } else if (role !== 'ADMIN' && internship.departmentId !== departmentIdOrUserId) {
      throw new DomainException(
        'FORBIDDEN',
        'Cannot access records outside your department',
        403,
      );
    }

    const [student, company, department, evaluation] = await Promise.all([
      this.userRepository.findById(internship.studentId),
      this.companyRepository.findById(internship.companyId),
      this.departmentRepository.findById(internship.departmentId),
      this.evaluationRepository.findByInternship(internship.id),
    ]);
    if (!student || !company)
      throw new DomainException(
        'INTERNAL_ERROR',
        'Data integrity failure',
        500,
      );
    if (!evaluation)
      throw new DomainException(
        'EVALUATION_MISSING',
        'Employer has not submitted an evaluation yet',
        404,
      );

    const frontendUrls = await this.config.get<string>(
      'FRONTEND_URLS',
      'http://localhost:5183',
    );
    const verificationUrl = `${frontendUrls.split(',')[0].trim()}/verify/${internship.id}`;
    const qrCodeBase64 = await this.qrCodeService.generateBase64(verificationUrl);

    const grades = evaluation.grades || {};
    const getLetter = (key: string) => grades[key]?.letter || 'N/A';

    const start = new Date(internship.startDate);
    const end = new Date(internship.endDate);
    const totalDays = Math.max(
      0,
      Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)),
    );

    const payload = {
      department: {
        name: department?.name || 'Bölüm',
        faculty: department?.facultyName || 'Mühendislik ve Doğa Bilimleri Fakültesi',
        headName: department?.headFullName || 'Bölüm Başkanı',
        headTitle: department?.headTitle || 'Bölüm Başkanı',
      },
      student: {
        name: `${student.firstName} ${student.lastName}`,
        department: department?.name || 'Mühendislik',
        number: student.studentNumber || 'N/A',
        classYear: 'N/A',
        birthYear: 'N/A',
        birthPlace: 'N/A',
      },
      internship: {
        startDate: start.toISOString().slice(0, 10),
        endDate: end.toISOString().slice(0, 10),
        workedDays: totalDays.toString(),
        absentDays: '0',
        departmentsWorked: department?.name || 'Mühendislik',
      },
      company: {
        supervisorName: evaluation.employerName || 'Dijital Onay',
      },
      evaluation: {
        attendance: getLetter('attendance'),
        effort: getLetter('effort'),
        timeliness: getLetter('timeliness'),
        behavior: getLetter('conduct'),
        teamwork: getLetter('teamwork'),
        ethics: getLetter('ethics'),
        learning: getLetter('self_improvement'),
        innovation: getLetter('innovation') || 'N/A',
        timestamp: evaluation.submittedAt
          ? new Date(evaluation.submittedAt)
              .toISOString()
              .slice(0, 16)
              .replace('T', ' ')
          : 'N/A',
      },
      audit: {
        uuid: evaluation.id || internship.id,
      },
      qrCodeBase64,
      verificationUrl,
    };

    return this.pdfCompiler.compile('sicil_fisi.typ', payload);
  }
}
