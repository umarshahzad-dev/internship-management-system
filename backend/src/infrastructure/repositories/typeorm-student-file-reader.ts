import { InjectRepository } from '@nestjs/typeorm';
import { Injectable } from '@nestjs/common';
import { IsNull, Repository } from 'typeorm';
import {
  IStudentFileReader,
  StudentFileInternshipDetails,
} from '../../application/ports/student-file-reader.port';
import { UserRole } from '../../domain/value-objects/role.vo';
import { UserEntity } from '../database/entities/user.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { ApplicationDocumentEntity } from '../database/entities/application-document.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { SgkTrackingEntity } from '../database/entities/sgk-tracking.entity';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { FinalGradeEntity } from '../database/entities/final-grade.entity';

@Injectable()
export class TypeOrmStudentFileReader extends IStudentFileReader {
  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(ApplicationDocumentEntity) private readonly documents: Repository<ApplicationDocumentEntity>,
    @InjectRepository(InternshipStatusHistoryEntity) private readonly history: Repository<InternshipStatusHistoryEntity>,
    @InjectRepository(SgkTrackingEntity) private readonly sgk: Repository<SgkTrackingEntity>,
    @InjectRepository(EmployerEvaluationEntity) private readonly evaluations: Repository<EmployerEvaluationEntity>,
    @InjectRepository(FinalGradeEntity) private readonly grades: Repository<FinalGradeEntity>,
  ) {
    super();
  }

  findStudent(studentId: string) {
    return this.users.findOne({
      where: { id: studentId, role: UserRole.STUDENT },
      relations: { department: true },
    });
  }

  findInternships(studentId: string) {
    return this.internships.find({
      where: { studentId },
      relations: { company: true },
      order: { startDate: 'DESC' },
    });
  }

  async findInternshipDetails(internshipId: string): Promise<StudentFileInternshipDetails> {
    const [documents, history, sgk, evaluation, finalGrade] = await Promise.all([
      this.documents.find({
        where: { internshipId },
        relations: { documentType: true },
        order: { uploadedAt: 'DESC' },
      }),
      this.history.find({
        where: { internshipId },
        order: { changedAt: 'ASC' },
      }),
      this.sgk.findOne({ where: { internshipId } }),
      this.evaluations.findOne({ where: { internshipId, supersededAt: IsNull() } }),
      this.grades.findOne({ where: { internshipId } }),
    ]);

    return {
      documents,
      history,
      sgkStatus: sgk?.status || null,
      evaluation,
      finalGrade,
    };
  }
}
