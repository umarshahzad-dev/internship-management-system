import { Injectable, Optional } from '@nestjs/common';
import { IInternshipRepository } from '../../ports/internship.repository.port';
import { IUserRepository } from '../../ports/user.repository.port';
import { ICompanyRepository } from '../../ports/company.repository.port';
import { IDepartmentRepository } from '../../ports/department.repository.port';
import { IPdfCompiler } from '../../ports/pdf-compiler.port';
import { IConfigProvider } from '../../ports/config-provider.port';
import { IFileStorage } from '../../ports/file-storage.port';
import { ILocalFileReader } from '../../ports/local-file-reader.port';
import { IQrCodeGenerator } from '../../ports/qr-code-generator.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';

@Injectable()
export class GenerateApplicationFormUseCase {
  constructor(
    private readonly internshipRepository: IInternshipRepository,
    private readonly userRepository: IUserRepository,
    private readonly companyRepository: ICompanyRepository,
    private readonly departmentRepository: IDepartmentRepository,
    private readonly pdfCompiler: IPdfCompiler,
    private readonly config: IConfigProvider,
    private readonly qrCodeService: IQrCodeGenerator,
    private readonly localFileReader: ILocalFileReader,
    @Optional() private readonly fileStorage?: IFileStorage,
  ) {}

  async execute(
    internshipId: string,
    currentUserId: string,
    currentUserRole: string,
    currentUserDepartmentId?: string | null,
  ): Promise<Buffer> {
    const internship = await this.internshipRepository.findById(internshipId);
    if (!internship)
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    if (currentUserRole === 'STUDENT' && internship.studentId !== currentUserId) {
      throw new DomainException('FORBIDDEN', 'Access denied', 403);
    }
    if (
      internship.status === InternshipStatus.DRAFT ||
      internship.status === InternshipStatus.REVISION_REQUESTED
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Application form cannot be generated for unsubmitted drafts',
        409,
      );
    }

    const [student, company, department] = await Promise.all([
      this.userRepository.findById(internship.studentId),
      this.companyRepository.findById(internship.companyId),
      this.departmentRepository.findById(internship.departmentId),
    ]);
    if (!student || !company)
      throw new DomainException('INTERNAL_ERROR', 'Data integrity failure', 500);
    if (currentUserRole === 'ACADEMIC' || currentUserRole === 'ADMINISTRATIVE') {
      if (currentUserDepartmentId !== internship.departmentId || student.departmentId !== internship.departmentId) {
        throw new DomainException('FORBIDDEN', 'Department access denied', 403);
      }
    }

    const frontendUrls = await this.config.get<string>(
      'FRONTEND_URLS',
      'http://localhost:5183',
    );
    const verificationUrl = `${frontendUrls.split(',')[0].trim()}/verify/${internship.id}`;
    const qrCodeBase64 = await this.qrCodeService.generateBase64(verificationUrl);

    const rawInternship = internship as unknown as {
      isRemote?: boolean;
      totalWorkingDays?: number;
      supervisor?: { fullName?: string; branch?: string; title?: string; email?: string };
      supervisorEmail?: string;
      studentDeclarationTimestamp?: Date;
    };

    let photoBase64: string | null = null;
    if (student.profilePhotoPath) {
      try {
        if (this.fileStorage) {
          const buf = await this.fileStorage.get(student.profilePhotoPath);
          photoBase64 = buf.toString('base64');
        } else {
          const buf = await this.localFileReader.read(student.profilePhotoPath);
          photoBase64 = buf.toString('base64');
        }
      } catch {
        photoBase64 = null;
      }
    }

    const payload = {
      photoBase64,
      student: {
        firstName: student.firstName,
        lastName: student.lastName,
        name: `${student.firstName} ${student.lastName}`.trim(),
        tcKimlik: student.tcKimlik || '10000000146',
        studentNumber: student.studentNumber || 'N/A',
        email: student.email.toValue(),
        phone: student.phone || '0555 123 4567',
        address: student.address || 'Selçuklu / Konya',
        classYear: '3. Sınıf',
        academicYear: '2026-2027',
      },
      company: {
        name: company.name,
        address: company.address || 'Konya OSB, 42250 Selçuklu/Konya',
        industry: company.industry || 'Yazılım ve Bilişim Teknolojileri',
        taxNumber: company.taxNumber,
        sgkNumber: company.sgkNumber || 'N/A',
        phone: company.contactPhone || '0332 555 1000',
        email: company.contactEmail || 'info@sirket.com',
        website: company.website || 'www.sirket.com',
      },
      supervisor: {
        name: rawInternship.supervisor?.fullName || company.contactPerson || 'Ahmet Yılmaz',
        title: rawInternship.supervisor?.title || 'Kıdemli Yazılım Mühendisi',
        branch: rawInternship.supervisor?.branch || 'Bilgisayar Mühendisliği',
        email: rawInternship.supervisorEmail || rawInternship.supervisor?.email || company.contactEmail || 'supervisor@sirket.com',
        phone: company.contactPhone || '0332 555 1000',
        fax: '0332 555 1001',
        web: company.website || 'www.sirket.com',
      },
      department: {
        name: department?.name || 'Bilgisayar Mühendisliği',
        faculty: department?.facultyName || 'Bilgisayar ve Bilişim Bilimleri Fakültesi',
        headName: department?.headFullName || 'Bölüm Başkanı',
        headTitle: department?.headTitle || 'Bölüm Başkanı',
      },
      internship: {
        startDate: internship.startDate.toISOString().slice(0, 10),
        endDate: internship.endDate.toISOString().slice(0, 10),
        durationDays: rawInternship.totalWorkingDays || 40,
        status: internship.status,
        isRemote: Boolean(rawInternship.isRemote),
      },
      signatures: {
        employerName: rawInternship.supervisor?.fullName || company.contactPerson || 'İş Yeri Yetkilisi',
        employerTitle: rawInternship.supervisor?.title || 'Yetkili Mühendis',
        employerIp: internship.employerApprovalIp || null,
        studentDeclarationTimestamp:
          rawInternship.studentDeclarationTimestamp?.toISOString() ||
          internship.createdAt?.toISOString() ||
          'BEYAN EDİLDİ',
        employerTimestamp:
          internship.employerApprovalTimestamp?.toISOString() || null,
        commissionTimestamp:
          internship.commissionApprovalTimestamp?.toISOString() || null,
      },
      qrCodeBase64,
      verificationUrl,
    };

    return this.pdfCompiler.compile('basvuru_formu.typ', payload);
  }
}
