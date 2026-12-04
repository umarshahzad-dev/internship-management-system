import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AcademicDashboardStats,
  AcademicApplicationListItem,
  AcademicEvaluationListItem,
  AcademicStudentListItem,
  AcademicCompanyListItem,
  AcademicArchiveListItem,
  IAcademicRepository,
  PaginatedResult,
} from '../../application/ports/academic.repository.port';
import { InternshipEntity } from '../database/entities/internship.entity';
import { UserEntity } from '../database/entities/user.entity';
import { CompanyEntity } from '../database/entities/company.entity';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { UserRole } from '../../domain/value-objects/role.vo';
import { toDateOnly } from '../../application/mappers/date-only.mapper';

@Injectable()
export class AcademicRepository implements IAcademicRepository {
  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internshipRepository: Repository<InternshipEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(CompanyEntity)
    private readonly companyRepository: Repository<CompanyEntity>,
    @InjectRepository(EmployerEvaluationEntity)
    private readonly evaluationRepository: Repository<EmployerEvaluationEntity>,
  ) {}

  async getDashboardStats(departmentId: string): Promise<AcademicDashboardStats> {
    // Single repository query with COUNT + GROUP BY status. Do not loop.
    const rawCounts: Array<{ status: string; count: string }> =
      await this.internshipRepository
        .createQueryBuilder('i')
        .select('i.status', 'status')
        .addSelect('COUNT(i.id)', 'count')
        .where('i.department_id = :departmentId', { departmentId })
        .groupBy('i.status')
        .getRawMany();

    const counts: Record<string, number> = {};
    for (const row of rawCounts) {
      counts[row.status] = parseInt(row.count, 10) || 0;
    }

    return {
      pendingApplications: counts[InternshipStatus.PENDING_COMMISSION] || 0,
      pendingEvaluations:
        (counts[InternshipStatus.PENDING_EVALUATION] || 0) +
        (counts[InternshipStatus.EVALUATION] || 0),
      revisionRequested:
        (counts[InternshipStatus.REVISION_REQUESTED] || 0) +
        (counts[InternshipStatus.REVISION] || 0),
      activeInternships: counts[InternshipStatus.ONGOING] || 0,
    };
  }

  async findApplications(
    departmentId: string,
    params: { status?: string; search?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicApplicationListItem>> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const qb = this.internshipRepository
      .createQueryBuilder('i')
      .innerJoinAndSelect('i.student', 'student')
      .innerJoinAndSelect('i.company', 'company')
      .where('i.department_id = :departmentId', { departmentId });

    if (params.status && params.status !== 'ALL') {
      qb.andWhere('i.status = :status', { status: params.status });
    }

    if (params.search && params.search.trim()) {
      const search = `%${params.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(student.firstName) LIKE :search OR LOWER(student.lastName) LIKE :search OR student.studentNumber LIKE :search OR LOWER(company.name) LIKE :search)',
        { search },
      );
    }

    qb.orderBy('i.createdAt', 'DESC').addOrderBy('i.id', 'DESC').skip(skip).take(limit);

    const [entities, total] = await qb.getManyAndCount();

    const items: AcademicApplicationListItem[] = entities.map((entity) => ({
      id: entity.id,
      studentNumber: entity.student.studentNumber,
      studentName: `${entity.student.firstName} ${entity.student.lastName}`.trim(),
      companyName: entity.company.name,
      startDate: toDateOnly(entity.startDate),
      endDate: toDateOnly(entity.endDate),
      submittedAt: entity.createdAt ? (entity.createdAt instanceof Date ? entity.createdAt.toISOString() : String(entity.createdAt)) : null,
      status: entity.status,
    }));

    return { items, total, page, limit };
  }

  async findEvaluations(
    departmentId: string,
    params: { status?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicEvaluationListItem>> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const qb = this.internshipRepository
      .createQueryBuilder('i')
      .innerJoinAndSelect('i.student', 'student')
      .innerJoinAndSelect('i.company', 'company')
      .where('i.department_id = :departmentId', { departmentId });

    if (params.status && params.status !== 'ALL') {
      qb.andWhere('i.status = :status', { status: params.status });
    } else {
      qb.andWhere('i.status IN (:...evalStatuses)', {
        evalStatuses: [
          InternshipStatus.PENDING_EVALUATION,
          InternshipStatus.EVALUATION,
          InternshipStatus.GRADED,
        ],
      });
    }

    qb.orderBy('i.updatedAt', 'DESC').addOrderBy('i.id', 'DESC').skip(skip).take(limit);

    const [entities, total] = await qb.getManyAndCount();

    // Fetch employer evaluations for these internships
    const internshipIds = entities.map((e) => e.id);
    const evaluations = internshipIds.length > 0
      ? await this.evaluationRepository
          .createQueryBuilder('e')
          .where('e.internship_id IN (:...internshipIds)', { internshipIds })
          .andWhere('e.superseded_at IS NULL')
          .getMany()
      : [];
    const evalMap = new Map(evaluations.map((e) => [e.internshipId, e]));

    const items: AcademicEvaluationListItem[] = entities.map((entity) => {
      const evalRow = evalMap.get(entity.id);
      let employerEvaluationStatus: 'SUBMITTED' | 'PENDING' | 'MANUAL' = 'PENDING';
      if (evalRow) {
        employerEvaluationStatus =
          evalRow.method === 'MANUAL' || evalRow.method === 'MANUAL_OVERRIDE'
            ? 'MANUAL'
            : 'SUBMITTED';
      }

      return {
        internshipId: entity.id,
        studentName: `${entity.student.firstName} ${entity.student.lastName}`.trim(),
        studentNumber: entity.student.studentNumber,
        companyName: entity.company.name,
        endDate: toDateOnly(entity.endDate),
        employerEvaluationStatus,
        submittedAt: entity.updatedAt ? (entity.updatedAt instanceof Date ? entity.updatedAt.toISOString() : String(entity.updatedAt)) : null,
      };
    });

    return { items, total, page, limit };
  }

  async findStudentsRoster(
    departmentId: string,
    params: { search?: string; status?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicStudentListItem>> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const qb = this.userRepository
      .createQueryBuilder('u')
      .where('u.department_id = :departmentId', { departmentId })
      .andWhere('u.role = :role', { role: UserRole.STUDENT });

    if (params.search && params.search.trim()) {
      const search = `%${params.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(u.firstName) LIKE :search OR LOWER(u.lastName) LIKE :search OR u.studentNumber LIKE :search)',
        { search },
      );
    }

    if (params.status && params.status !== 'ALL') {
      if (params.status === 'NONE') {
        qb.andWhere((subQb) => {
          const subQuery = subQb
            .subQuery()
            .select('1')
            .from(InternshipEntity, 'i')
            .where('i.student_id = u.id')
            .getQuery();
          return `NOT EXISTS (${subQuery})`;
        });
      } else {
        qb.andWhere((subQb) => {
          const subQuery = subQb
            .subQuery()
            .select('1')
            .from(InternshipEntity, 'i')
            .where('i.student_id = u.id AND i.status = :internStatus')
            .getQuery();
          return `EXISTS (${subQuery})`;
        }).setParameter('internStatus', params.status);
      }
    }

    qb.orderBy('u.studentNumber', 'ASC').addOrderBy('u.id', 'ASC').skip(skip).take(limit);

    const [students, total] = await qb.getManyAndCount();
    const studentIds = students.map((s) => s.id);

    const latestInternships = studentIds.length > 0
      ? await this.internshipRepository
          .createQueryBuilder('i')
          .where('i.student_id IN (:...studentIds)', { studentIds })
          .orderBy('i.created_at', 'DESC')
          .getMany()
      : [];

    const internshipMap = new Map<string, InternshipEntity>();
    for (const intern of latestInternships) {
      if (!internshipMap.has(intern.studentId)) {
        internshipMap.set(intern.studentId, intern);
      }
    }

    const items: AcademicStudentListItem[] = students.map((student) => {
      const intern = internshipMap.get(student.id);
      return {
        id: student.id,
        studentNumber: student.studentNumber,
        fullName: `${student.firstName} ${student.lastName}`.trim(),
        classYear: '-',
        currentInternshipStatus: intern ? intern.status : null,
        lastInternshipAt: intern?.createdAt ? intern.createdAt.toISOString() : null,
      };
    });

    return { items, total, page, limit };
  }

  async findCompanies(
    departmentId: string,
    params: { search?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicCompanyListItem>> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const qb = this.companyRepository
      .createQueryBuilder('c')
      .innerJoin('internships', 'i', 'i.company_id = c.id')
      .where('i.department_id = :departmentId', { departmentId })
      .distinct(true);

    if (params.search && params.search.trim()) {
      const search = `%${params.search.trim().toLowerCase()}%`;
      qb.andWhere('(LOWER(c.name) LIKE :search OR c.tax_number LIKE :search)', {
        search,
      });
    }

    qb.orderBy('c.name', 'ASC').addOrderBy('c.id', 'ASC').skip(skip).take(limit);

    const [companies, total] = await qb.getManyAndCount();

    const items: AcademicCompanyListItem[] = companies.map((c) => ({
      id: c.id,
      name: c.name,
      taxNumber: c.taxNumber,
      sgkNumber: c.sgkNumber,
      city: c.city,
    }));

    return { items, total, page, limit };
  }

  private buildArchiveQuery(
    departmentId: string,
    params: { search?: string; result?: string; termId?: string },
  ) {
    const qb = this.internshipRepository
      .createQueryBuilder('i')
      .innerJoinAndSelect('i.student', 's')
      .innerJoinAndSelect('i.company', 'c')
      .where('i.department_id = :departmentId', { departmentId });

    if (params.result === 'PASS') {
      qb.andWhere('i.status = :status', { status: InternshipStatus.COMPLETED });
    } else if (params.result === 'FAIL') {
      qb.andWhere('i.status = :status', { status: InternshipStatus.REJECTED });
      qb.andWhere('i.academic_finalized_at IS NOT NULL');
    } else {
      qb.andWhere(
        '(i.status = :completedStatus OR (i.status = :rejectedStatus AND i.academic_finalized_at IS NOT NULL))',
        {
          completedStatus: InternshipStatus.COMPLETED,
          rejectedStatus: InternshipStatus.REJECTED,
        },
      );
    }

    if (params.search && params.search.trim()) {
      const search = `%${params.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(s.firstName) LIKE :search OR LOWER(s.lastName) LIKE :search OR s.studentNumber LIKE :search OR LOWER(c.name) LIKE :search)',
        { search },
      );
    }

    if (params.termId && params.termId.trim()) {
      qb.andWhere('i.start_date::text LIKE :term', { term: `%${params.termId.trim()}%` });
    }

    return qb
      .orderBy('i.academic_finalized_at', 'DESC', 'NULLS LAST')
      .addOrderBy('i.updated_at', 'DESC')
      .addOrderBy('i.id', 'DESC');
  }

  private mapArchiveEntities(entities: InternshipEntity[]): AcademicArchiveListItem[] {
    return entities.map((entity) => {
      const result = entity.status === InternshipStatus.COMPLETED ? 'PASS' : 'FAIL';
      return {
        id: entity.id,
        studentNumber: entity.student.studentNumber,
        studentName: `${entity.student.firstName} ${entity.student.lastName}`.trim(),
        companyName: entity.company.name,
        startDate: toDateOnly(entity.startDate),
        endDate: toDateOnly(entity.endDate),
        status: entity.status,
        result,
        finalizedAt: entity.academicFinalizedAt
          ? entity.academicFinalizedAt.toISOString()
          : entity.updatedAt instanceof Date
            ? entity.updatedAt.toISOString()
            : null,
        academicNote: entity.academicNote,
      };
    });
  }

  async findArchive(
    departmentId: string,
    params: { search?: string; result?: string; termId?: string; page: number; limit: number },
  ): Promise<PaginatedResult<AcademicArchiveListItem>> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const qb = this.buildArchiveQuery(departmentId, params).skip(skip).take(limit);
    const [entities, total] = await qb.getManyAndCount();

    return { items: this.mapArchiveEntities(entities), total, page, limit };
  }

  async findArchiveForExport(
    departmentId: string,
    params: { search?: string; result?: string; termId?: string; maxRows?: number },
  ): Promise<AcademicArchiveListItem[]> {
    const qb = this.buildArchiveQuery(departmentId, params);
    if (params.maxRows && params.maxRows > 0) {
      qb.take(params.maxRows);
    }
    const entities = await qb.getMany();
    return this.mapArchiveEntities(entities);
  }
}
