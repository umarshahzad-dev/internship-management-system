import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import {
  IStudentInternshipQueryRepository,
  StudentInternshipDetailRecord,
  StudentInternshipDocumentRecord,
  StudentInternshipEvaluationRecord,
  StudentInternshipHistoryRecord,
  StudentInternshipListRecord,
  StudentInternshipTokenRecord,
} from '../../application/ports/student-internship-query-repository.port';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { ApplicationDocumentEntity } from '../database/entities/application-document.entity';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { HolidayEntity } from '../database/entities/holiday.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { SgkTrackingEntity } from '../database/entities/sgk-tracking.entity';

@Injectable()
export class TypeOrmStudentInternshipQueryRepository implements IStudentInternshipQueryRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(HolidayEntity) private readonly holidays: Repository<HolidayEntity>,
    @InjectRepository(ApplicationDocumentEntity) private readonly documents: Repository<ApplicationDocumentEntity>,
    @InjectRepository(InternshipStatusHistoryEntity) private readonly history: Repository<InternshipStatusHistoryEntity>,
    @InjectRepository(EmployerEvaluationEntity) private readonly evaluations: Repository<EmployerEvaluationEntity>,
    @InjectRepository(EmployerTokenEntity) private readonly tokens: Repository<EmployerTokenEntity>,
    @Optional()
    @InjectRepository(SgkTrackingEntity)
    private readonly sgkTracking?: Repository<SgkTrackingEntity>,
  ) {}

  findForCompanyName(internshipId: string): Promise<StudentInternshipDetailRecord | null> {
    return this.internships.findOne({ where: { id: internshipId }, relations: { company: true } });
  }

  async findPage(studentId: string, skip: number, take: number): Promise<{
    items: StudentInternshipListRecord[];
    total: number;
  }> {
    const [items, total] = await this.internships.findAndCount({
      where: { studentId },
      relations: { company: true },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip,
      take,
    });
    return { items, total };
  }

  findDetail(internshipId: string): Promise<StudentInternshipDetailRecord | null> {
    return this.internships.findOne({
      where: { id: internshipId },
      relations: { company: true, student: true, department: true },
    });
  }

  findHolidays(departmentId: string): Promise<Array<{ holidayDate: Date }>> {
    return this.holidays.find({
      where: [{ departmentId }, { departmentId: IsNull() }],
    });
  }

  findDocuments(internshipId: string): Promise<StudentInternshipDocumentRecord[]> {
    return this.documents.find({
      where: { internshipId },
      relations: { documentType: true },
      order: { uploadedAt: 'DESC' },
    });
  }

  findStatusHistory(internshipId: string): Promise<StudentInternshipHistoryRecord[]> {
    return this.history.find({ where: { internshipId }, order: { changedAt: 'ASC' } });
  }

  findEvaluation(internshipId: string): Promise<StudentInternshipEvaluationRecord | null> {
    return this.evaluations.findOne({ where: { internshipId, supersededAt: IsNull() } });
  }

  findLatestEvaluationToken(
    internshipId: string,
    tokenType: EmployerTokenType,
  ): Promise<StudentInternshipTokenRecord | null> {
    return this.tokens.findOne({
      where: { internshipId, tokenType },
      order: { createdAt: 'DESC' },
    });
  }

  async findSgkStatus(internshipId: string): Promise<string | null> {
    if (!this.sgkTracking) {
      return null;
    }
    const row = await this.sgkTracking.findOne({ where: { internshipId } });
    return row?.status ?? null;
  }
}
