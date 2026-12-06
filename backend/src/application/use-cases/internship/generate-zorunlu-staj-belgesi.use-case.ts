import { IUserRepository } from '../../ports/user.repository.port';
import { IDepartmentRepository } from '../../ports/department.repository.port';
import { IPdfCompiler } from '../../ports/pdf-compiler.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { IConfigProvider } from '../../ports/config-provider.port';
import { IQrCodeGenerator } from '../../ports/qr-code-generator.port';
import { DomainException } from '../../../common/exceptions/domain.exception';

export class GenerateZorunluStajBelgesiUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly departmentRepository: IDepartmentRepository,
    private readonly pdfCompiler: IPdfCompiler,
    private readonly dateProvider: IDateProvider,
    private readonly config: IConfigProvider,
    private readonly qrCodeService: IQrCodeGenerator,
  ) {}

  async execute(
    studentId: string,
    requester?: { role: string; departmentId?: string | null },
    companyName?: string,
  ): Promise<Buffer> {
    const student = await this.userRepository.findById(studentId);
    if (!student)
      throw new DomainException('NOT_FOUND', 'Student not found');
    if (requester?.role === 'ACADEMIC' && requester.departmentId !== student.departmentId) {
      throw new DomainException('FORBIDDEN', 'Department access denied');
    }
    if (requester && !['STUDENT', 'ACADEMIC', 'ADMIN'].includes(requester.role)) {
      throw new DomainException('FORBIDDEN', 'Access denied');
    }

    const tcKimlik = student.tcKimlik?.trim();
    if (!tcKimlik) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Student TC Kimlik number is required to generate mandatory internship document',
      );
    }
    const studentNumber = student.studentNumber?.trim();
    if (!studentNumber) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Student number is required to generate mandatory internship document',
      );
    }

    const department = student.departmentId
      ? await this.departmentRepository.findById(student.departmentId)
      : null;

    const now = this.dateProvider.now();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const academicYear =
      currentMonth >= 8
        ? `${currentYear}-${currentYear + 1}`
        : `${currentYear - 1}-${currentYear}`;

    const frontendUrls = await this.config.get<string>(
      'FRONTEND_URLS',
      'http://localhost:5183',
    );
    const verificationUrl = `${frontendUrls.split(',')[0].trim()}/verify/zorunlu-staj/${student.id}`;
    const qrCodeBase64 = await this.qrCodeService.generateBase64(verificationUrl);

    const departmentConfig = {
      name: department?.name?.trim() || '-',
      faculty: department?.facultyName?.trim() || '-',
      headName: department?.headFullName?.trim() || '-',
      headTitle: department?.headTitle?.trim() || '-',
    };

    const payload = {
      department: departmentConfig,
      student: {
        name: `${student.firstName} ${student.lastName}`.trim(),
        number: studentNumber,
        tc: tcKimlik,
        department: department?.name?.trim() || '-',
      },
      companyName: companyName?.trim() || '...........................................',
      academicYear,
      date: now.toLocaleDateString('tr-TR'),
      qrCodeBase64,
      verificationUrl,
    };

    return this.pdfCompiler.compile('zorunlu_staj_belgesi.typ', payload);
  }
}
