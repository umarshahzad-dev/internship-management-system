import { DomainException } from '../../../common/exceptions/domain.exception';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { IStudentFileReader } from '../../ports/student-file-reader.port';

export class GetStudentFileUseCase {
  constructor(private readonly studentFileReader: IStudentFileReader) {}

  async execute(
    studentId: string,
    role: UserRole,
    callerDepartmentId: string | null,
    callerUserId?: string,
  ) {
    const student = await this.studentFileReader.findStudent(studentId);
    if (!student) throw new DomainException('NOT_FOUND', 'Öğrenci bulunamadı');
    if (role === UserRole.ADMIN) {
      // System admins may inspect student files across departments.
    } else if (role === UserRole.ADMINISTRATIVE || role === UserRole.ACADEMIC) {
      if (!callerDepartmentId || callerDepartmentId !== student.departmentId) {
        throw new DomainException('FORBIDDEN', 'Bu öğrencinin dosyasına erişim izniniz yok');
      }
    } else if (role === UserRole.STUDENT) {
      if (!callerUserId || callerUserId !== studentId) {
        throw new DomainException('FORBIDDEN', 'Bu öğrencinin dosyasına erişim izniniz yok');
      }
    } else {
      throw new DomainException('FORBIDDEN', 'Bu öğrencinin dosyasına erişim izniniz yok');
    }

    const internships = await this.studentFileReader.findInternships(studentId);
    const files = await Promise.all(internships.map(async (internship) => {
      const { documents, history, sgkStatus, evaluation, finalGrade } =
        await this.studentFileReader.findInternshipDetails(internship.id);
      const generated = [
        { name: 'Staj Başvuru Formu', type: 'SYSTEM_GENERATED', source: 'generated', downloadUrl: `/api/v1/internships/${internship.id}/application-form` },
        { name: 'Zorunlu Staj Belgesi', type: 'SYSTEM_GENERATED', source: 'generated', downloadUrl: `/api/v1/internships/documents/zorunlu-staj-belgesi?studentId=${student.id}` },
        { name: 'Staj Defteri', type: 'SYSTEM_GENERATED', source: 'generated', downloadUrl: `/api/v1/internships/${internship.id}/staj-defteri` },
        { name: 'Sicil Fişi', type: 'SYSTEM_GENERATED', source: 'generated', downloadUrl: `/api/v1/internships/${internship.id}/sicil-fisi` },
      ];
      return {
        id: internship.id,
        status: internship.status,
        startDate: internship.startDate,
        endDate: internship.endDate,
        companyName: internship.company?.name || null,
        documents: [
          ...documents.map((document) => ({ id: document.id, name: document.documentType?.name || document.originalFilename, type: 'UPLOAD', source: 'uploaded', uploadedAt: document.uploadedAt, downloadUrl: `/api/v1/internships/${internship.id}/documents/${document.id}/download` })),
          ...generated,
        ],
        statusHistory: history.map((entry) => ({ fromStatus: entry.fromStatus, toStatus: entry.toStatus, reason: entry.reason, changedAt: entry.changedAt, changedBy: entry.changedBy })),
        sgkStatus: sgkStatus || null,
        employerEvaluation: evaluation ? { method: evaluation.method, employerName: evaluation.employerName, grades: evaluation.grades, submittedAt: evaluation.submittedAt } : null,
        finalGrade: finalGrade ? { result: finalGrade.letterGrade, notes: null, finalizedAt: finalGrade.calculatedAt, finalScore: finalGrade.finalScore } : null,
      };
    }));

    return {
      student: {
        id: student.id,
        firstName: student.firstName,
        lastName: student.lastName,
        studentNumber: student.studentNumber,
        tcKimlik: student.tcKimlik,
        email: student.email,
        phone: student.phone,
        address: student.address,
        departmentId: student.departmentId,
        departmentName: student.department?.name || null,
      },
      internships: files,
    };
  }
}
