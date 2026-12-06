import { InternshipStatus } from '../../domain/enums/internship-status.enum';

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

export interface VerificationInputFixture {
  internship: {
    id: string;
    studentId: string;
    companyId: string;
    departmentId: string;
    status: InternshipStatus;
    startDate: Date;
    endDate: Date;
    createdAt?: Date | null;
    employerApprovalTimestamp?: Date | null;
    employerApprovalIp?: string | null;
    commissionApprovalTimestamp?: Date | null;
    academicFinalizedAt?: Date | null;
    studentDeclarationTimestamp?: Date | null;
  };
  student: {
    id: string;
    firstName: string;
    lastName: string;
    studentNumber?: string | null;
    tcKimlik?: string | null;
  };
  company: {
    name: string;
    iban?: string | null;
    taxNumber?: string | null;
  };
  department?: {
    name: string;
    facultyName?: string | null;
  } | null;
}

export class PublicVerificationMapper {
  static maskWord(w: string): string {
    return w && w.length > 0 ? `${w[0].toUpperCase()}****` : '****';
  }

  static maskStudentNumber(value: string | null | undefined): string | null {
    const trimmed = value?.trim();
    if (!trimmed) return null;
    if (trimmed.length > 6) {
      return `${trimmed.slice(0, 4)}${'*'.repeat(trimmed.length - 6)}${trimmed.slice(-2)}`;
    }
    if (trimmed.length >= 3) {
      return `${trimmed[0]}${'*'.repeat(trimmed.length - 2)}${trimmed[trimmed.length - 1]}`;
    }
    return '****';
  }

  static toResponse(input: VerificationInputFixture): VerifySignatureResponse {
    const { internship, student, company, department } = input;

    const isValid = [
      InternshipStatus.APPROVED,
      InternshipStatus.APPROVED_PENDING_SGK,
      InternshipStatus.ONGOING,
      InternshipStatus.EVALUATION,
      InternshipStatus.PENDING_EVALUATION,
      InternshipStatus.GRADED,
      InternshipStatus.COMPLETED,
    ].includes(internship.status);

    const maskedName = `${this.maskWord(student.firstName)} ${this.maskWord(student.lastName)}`;

    return {
      valid: isValid,
      university: 'Konya Teknik Üniversitesi',
      faculty: department?.facultyName || 'Mühendislik ve Doğa Bilimleri Fakültesi',
      department: department?.name || 'Bölüm',
      student: {
        name: maskedName,
        number: PublicVerificationMapper.maskStudentNumber(student.studentNumber) ?? 'N/A',
      },
      internship: {
        company: company.name,
        startDate: (internship.startDate instanceof Date ? internship.startDate : new Date(internship.startDate))
          .toISOString()
          .slice(0, 10),
        endDate: (internship.endDate instanceof Date ? internship.endDate : new Date(internship.endDate))
          .toISOString()
          .slice(0, 10),
      },
      audit: {
        uuid: internship.id,
        studentDeclarationAt:
          internship.studentDeclarationTimestamp instanceof Date
            ? internship.studentDeclarationTimestamp.toISOString()
            : internship.createdAt instanceof Date
              ? internship.createdAt.toISOString()
              : null,
        employerApprovalAt:
          internship.employerApprovalTimestamp instanceof Date
            ? internship.employerApprovalTimestamp.toISOString()
            : null,
        commissionApprovalAt:
          internship.commissionApprovalTimestamp instanceof Date
            ? internship.commissionApprovalTimestamp.toISOString()
            : null,
        finalizationAt:
          internship.academicFinalizedAt instanceof Date
            ? internship.academicFinalizedAt.toISOString()
            : null,
      },
    };
  }
}
