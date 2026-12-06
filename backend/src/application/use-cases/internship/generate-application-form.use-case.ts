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

function countWeekdaysInclusive(start: Date, end: Date): number {
  const current = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));
  const finish = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
  let count = 0;
  while (current <= finish) {
    const day = current.getUTCDay();
    if (day !== 0 && day !== 6) count++;
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return count;
}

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
    private readonly fileStorage?: IFileStorage,
  ) {}

  async execute(
    internshipId: string,
    currentUserId: string,
    currentUserRole: string,
    currentUserDepartmentId?: string | null,
  ): Promise<Buffer> {
    const internship = await this.internshipRepository.findById(internshipId);
    if (!internship)
      throw new DomainException('NOT_FOUND', 'Internship not found');
    if (currentUserRole === 'STUDENT' && internship.studentId !== currentUserId) {
      throw new DomainException('FORBIDDEN', 'Access denied');
    }
    if (
      internship.status === InternshipStatus.DRAFT ||
      internship.status === InternshipStatus.REVISION_REQUESTED
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Application form cannot be generated for unsubmitted drafts',
      );
    }

    const [student, company, department] = await Promise.all([
      this.userRepository.findById(internship.studentId),
      this.companyRepository.findById(internship.companyId),
      this.departmentRepository.findById(internship.departmentId),
    ]);
    if (!student || !company)
      throw new DomainException('INTERNAL_ERROR', 'Data integrity failure');
    if (currentUserRole === 'ACADEMIC' || currentUserRole === 'ADMINISTRATIVE') {
      if (currentUserDepartmentId !== internship.departmentId || student.departmentId !== internship.departmentId) {
        throw new DomainException('FORBIDDEN', 'Department access denied');
      }
    }

    const rawInternship = internship as unknown as {
      isRemote?: boolean;
      totalWorkingDays?: number;
      supervisor?: { fullName?: string; branch?: string; title?: string; email?: string };
      supervisorEmail?: string;
      studentDeclarationTimestamp?: Date;
    };

    const tcKimlik = student.tcKimlik?.trim();
    if (!tcKimlik) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Student TC Kimlik number is required to generate application form',
      );
    }
    const studentNumber = student.studentNumber?.trim();
    if (!studentNumber) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Student number is required to generate application form',
      );
    }
    const supervisorName =
      rawInternship.supervisor?.fullName?.trim() || company.contactPerson?.trim();
    if (!supervisorName) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Supervisor or company contact person is required to generate application form',
      );
    }
    const durationDays =
      typeof rawInternship.totalWorkingDays === 'number' && rawInternship.totalWorkingDays > 0
        ? rawInternship.totalWorkingDays
        : countWeekdaysInclusive(internship.startDate, internship.endDate);
    if (durationDays <= 0) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Internship working days must be greater than zero',
      );
    }

    const configuredAcademicYear = await this.config.get<string>('ACADEMIC_YEAR');
    const startYear = internship.startDate.getUTCFullYear();
    const fallbackAcademicYear =
      internship.startDate.getUTCMonth() >= 8
        ? `${startYear}-${startYear + 1}`
        : `${startYear - 1}-${startYear}`;
    const academicYear =
      configuredAcademicYear && /^\d{4}-\d{4}$/.test(configuredAcademicYear.trim())
        ? configuredAcademicYear.trim()
        : fallbackAcademicYear;

    const frontendUrls = await this.config.get<string>(
      'FRONTEND_URLS',
      'http://localhost:5183',
    );
    const verificationUrl = `${frontendUrls.split(',')[0].trim()}/verify/${internship.id}`;
    const qrCodeBase64 = await this.qrCodeService.generateBase64(verificationUrl);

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
        tcKimlik,
        studentNumber,
        email: student.email.toValue(),
        phone: student.phone?.trim() || '-',
        address: student.address?.trim() || '-',
        classYear: '-',
        academicYear,
      },
      company: {
        name: company.name,
        address: company.address?.trim() || '-',
        industry: company.industry?.trim() || '-',
        taxNumber: company.taxNumber || '-',
        sgkNumber: company.sgkNumber?.trim() || '-',
        phone: company.contactPhone?.trim() || '-',
        email: company.contactEmail?.trim() || '-',
        website: company.website?.trim() || '-',
      },
      supervisor: {
        name: supervisorName,
        title: rawInternship.supervisor?.title?.trim() || '-',
        branch: rawInternship.supervisor?.branch?.trim() || '-',
        email:
          rawInternship.supervisorEmail?.trim() ||
          rawInternship.supervisor?.email?.trim() ||
          company.contactEmail?.trim() ||
          '-',
        phone: company.contactPhone?.trim() || '-',
        fax: '-',
        web: company.website?.trim() || '-',
      },
      department: {
        name: department?.name?.trim() || '-',
        faculty: department?.facultyName?.trim() || '-',
        headName: department?.headFullName?.trim() || '-',
        headTitle: department?.headTitle?.trim() || '-',
      },
      internship: {
        startDate: internship.startDate.toISOString().slice(0, 10),
        endDate: internship.endDate.toISOString().slice(0, 10),
        durationDays,
        status: internship.status,
        isRemote: Boolean(rawInternship.isRemote),
      },
      signatures: {
        employerName: supervisorName,
        employerTitle: rawInternship.supervisor?.title?.trim() || '-',
        employerIp: internship.employerApprovalIp || null,
        studentDeclarationTimestamp:
          rawInternship.studentDeclarationTimestamp?.toISOString() ||
          internship.createdAt?.toISOString() ||
          null,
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
