import { Injectable } from '@nestjs/common';
import { IUserRepository } from '../../ports/user.repository.port';
import { IDepartmentRepository } from '../../ports/department.repository.port';
import { IPdfCompiler } from '../../ports/pdf-compiler.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { IConfigProvider } from '../../ports/config-provider.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { QrCodeService } from '../../../infrastructure/services/qr-code.service';

@Injectable()
export class GenerateZorunluStajBelgesiUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly departmentRepository: IDepartmentRepository,
    private readonly pdfCompiler: IPdfCompiler,
    private readonly dateProvider: IDateProvider,
    private readonly config: IConfigProvider,
    private readonly qrCodeService: QrCodeService,
  ) {}

  async execute(
    studentId: string,
    requester?: { role: string; departmentId?: string | null },
    companyName?: string,
  ): Promise<Buffer> {
    const student = await this.userRepository.findById(studentId);
    if (!student)
      throw new DomainException('NOT_FOUND', 'Student not found', 404);
    if (requester?.role === 'ACADEMIC' && requester.departmentId !== student.departmentId) {
      throw new DomainException('FORBIDDEN', 'Department access denied', 403);
    }
    if (requester && !['STUDENT', 'ACADEMIC', 'ADMIN'].includes(requester.role)) {
      throw new DomainException('FORBIDDEN', 'Access denied', 403);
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
      name: department?.name || 'Bölüm',
      faculty: department?.facultyName || 'Mühendislik ve Doğa Bilimleri Fakültesi',
      headName: department?.headFullName || 'Bölüm Başkanı',
      headTitle: department?.headTitle || 'Bölüm Başkanı',
    };

    const payload = {
      department: departmentConfig,
      student: {
        name: `${student.firstName} ${student.lastName}`,
        number: student.studentNumber || 'N/A',
        tc: student.tcKimlik || '10000000146',
        department: department?.name || 'Bilgisayar Mühendisliği',
      },
      companyName: companyName || '...........................................',
      academicYear,
      date: now.toLocaleDateString('tr-TR'),
      qrCodeBase64,
      verificationUrl,
    };

    return this.pdfCompiler.compile('zorunlu_staj_belgesi.typ', payload);
  }
}
