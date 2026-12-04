import { IUserRepository } from '../../ports/user.repository.port';
import { IDepartmentRepository } from '../../ports/department.repository.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { PublicVerificationMapper } from '../../mappers/public-verification.mapper';

export interface VerifyZorunluStajBelgesiResult {
  studentId: string;
  studentName: string;
  studentNumber: string | null;
  department: string;
  departmentId: string | null;
  university: string;
  universityName: string;
  faculty: string;
  isValid: true;
}

export class VerifyZorunluStajBelgesiUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly departmentRepository: IDepartmentRepository,
  ) {}

  private maskString(str: string): string {
    if (!str) return '';
    const trimmed = str.trim();
    if (trimmed.length <= 1) return trimmed + '*';
    return trimmed[0] + '*'.repeat(Math.max(1, trimmed.length - 1));
  }

  private maskFullName(firstName: string, lastName: string): string {
    const fnParts = (firstName || '').trim().split(/\s+/).map((p) => this.maskString(p)).join(' ');
    const lnParts = (lastName || '').trim().split(/\s+/).map((p) => this.maskString(p)).join(' ');
    return `${fnParts} ${lnParts}`.trim();
  }

  async execute(studentId: string): Promise<VerifyZorunluStajBelgesiResult> {
    const student = await this.userRepository.findById(studentId);
    if (!student || student.role.getValue() !== 'STUDENT') {
      throw new DomainException('NOT_FOUND', 'Student record not found');
    }

    const department = student.departmentId
      ? await this.departmentRepository.findById(student.departmentId)
      : null;

    return {
      studentId: student.id,
      studentName: this.maskFullName(student.firstName, student.lastName),
      studentNumber: PublicVerificationMapper.maskStudentNumber(student.studentNumber),
      department: department?.name || 'Mühendislik Bölümü',
      departmentId: student.departmentId,
      university: 'Konya Teknik Üniversitesi',
      universityName: 'Konya Teknik Üniversitesi',
      faculty: department?.facultyName || 'Mühendislik ve Doğa Bilimleri Fakültesi',
      isValid: true,
    };
  }
}
