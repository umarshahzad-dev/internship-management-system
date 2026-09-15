import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { UserEntity } from '../../../infrastructure/database/entities/user.entity';
import { InternshipEntity } from '../../../infrastructure/database/entities/internship.entity';
import { ApplicationDocumentEntity } from '../../../infrastructure/database/entities/application-document.entity';
import { InternshipStatusHistoryEntity } from '../../../infrastructure/database/entities/internship-status-history.entity';
import { SgkTrackingEntity } from '../../../infrastructure/database/entities/sgk-tracking.entity';
import { EmployerEvaluationEntity } from '../../../infrastructure/database/entities/employer-evaluation.entity';
import { FinalGradeEntity } from '../../../infrastructure/database/entities/final-grade.entity';

@Injectable()
export class GetStudentFileUseCase {
  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(ApplicationDocumentEntity) private readonly documents: Repository<ApplicationDocumentEntity>,
    @InjectRepository(InternshipStatusHistoryEntity) private readonly history: Repository<InternshipStatusHistoryEntity>,
    @InjectRepository(SgkTrackingEntity) private readonly sgk: Repository<SgkTrackingEntity>,
    @InjectRepository(EmployerEvaluationEntity) private readonly evaluations: Repository<EmployerEvaluationEntity>,
    @InjectRepository(FinalGradeEntity) private readonly grades: Repository<FinalGradeEntity>,
  ) {}

  async execute(studentId: string, role: UserRole, callerDepartmentId: string | null) {
    const student = await this.users.findOne({ where: { id: studentId, role: UserRole.STUDENT }, relations: { department: true } });
    if (!student) throw new DomainException('NOT_FOUND', 'Öğrenci bulunamadı', 404);
    if (role === UserRole.ADMINISTRATIVE && (!callerDepartmentId || callerDepartmentId !== student.departmentId)) {
      throw new DomainException('FORBIDDEN', 'Bu öğrencinin dosyasına erişim izniniz yok', 403);
    }
    if (role === UserRole.ACADEMIC && (!callerDepartmentId || callerDepartmentId !== student.departmentId)) {
      throw new DomainException('FORBIDDEN', 'Bu öğrencinin dosyasına erişim izniniz yok', 403);
    }

    const internships = await this.internships.find({ where: { studentId }, relations: { company: true }, order: { startDate: 'DESC' } });
    const files = await Promise.all(internships.map(async (internship) => {
      const [documents, history, sgk, evaluation, finalGrade] = await Promise.all([
        this.documents.find({ where: { internshipId: internship.id }, relations: { documentType: true }, order: { uploadedAt: 'DESC' } }),
        this.history.find({ where: { internshipId: internship.id }, order: { changedAt: 'ASC' } }),
        this.sgk.findOne({ where: { internshipId: internship.id } }),
        this.evaluations.findOne({ where: { internshipId: internship.id } }),
        this.grades.findOne({ where: { internshipId: internship.id } }),
      ]);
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
        sgkStatus: sgk?.status || null,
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
