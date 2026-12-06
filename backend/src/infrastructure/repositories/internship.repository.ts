import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Internship } from '../../domain/entities/internship.entity';
import {
  IInternshipRepository,
  InternshipProjectedRow,
} from '../../application/ports/internship.repository.port';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipMapper } from '../mappers/internship.mapper';
import { ACTIVE_INTERNSHIP_STATUSES } from '../../domain/policies/active-internship-statuses';

@Injectable()
export class InternshipRepository extends IInternshipRepository {
  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internshipRepository: Repository<InternshipEntity>,
  ) {
    super();
  }

  async findById(id: string): Promise<Internship | null> {
    const entity = await this.internshipRepository.findOne({ where: { id } });
    return entity ? InternshipMapper.toDomain(entity) : null;
  }

  async findAllByStudent(studentId: string): Promise<Internship[]> {
    const entities = await this.internshipRepository.find({
      where: { studentId },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return entities.map(InternshipMapper.toDomain);
  }

  async findAllByDepartment(departmentId: string): Promise<Internship[]> {
    const entities = await this.internshipRepository.find({
      where: { departmentId },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return entities.map(InternshipMapper.toDomain);
  }

  private createProjectionQuery(filter: {
    studentId?: string;
    departmentId?: string;
  }) {
    const query = this.internshipRepository
      .createQueryBuilder('internship')
      .innerJoinAndSelect('internship.student', 'student')
      .innerJoinAndSelect('internship.company', 'company')
      .orderBy('internship.created_at', 'DESC')
      .addOrderBy('internship.id', 'DESC');
    if (filter.studentId) {
      query.andWhere('internship.student_id = :studentId', {
        studentId: filter.studentId,
      });
    }
    if (filter.departmentId) {
      query.andWhere('internship.department_id = :departmentId', {
        departmentId: filter.departmentId,
      });
    }
    return query;
  }

  private mapProjection(entity: InternshipEntity): InternshipProjectedRow {
    return {
      internship: InternshipMapper.toDomain(entity),
      studentName: `${entity.student.firstName} ${entity.student.lastName}`.trim(),
      studentNumber: entity.student.studentNumber,
      companyName: entity.company.name,
    };
  }

  async findAllWithProjection(filter: {
    studentId?: string;
    departmentId?: string;
  }): Promise<InternshipProjectedRow[]> {
    const entities = await this.createProjectionQuery(filter).getMany();
    return entities.map((entity) => this.mapProjection(entity));
  }

  async findPageWithProjection(filter: {
    studentId?: string;
    departmentId?: string;
    skip: number;
    take: number;
  }): Promise<{ items: InternshipProjectedRow[]; total: number }> {
    const [entities, total] = await this.createProjectionQuery(filter)
      .skip(filter.skip)
      .take(filter.take)
      .getManyAndCount();
    return {
      items: entities.map((entity) => this.mapProjection(entity)),
      total,
    };
  }

  async findActiveByStudent(studentId: string): Promise<Internship[]> {
    const entities = await this.internshipRepository.find({
      where: {
        studentId,
        status: In(ACTIVE_INTERNSHIP_STATUSES),
      },
    });
    return entities.map(InternshipMapper.toDomain);
  }

  async create(internship: Internship): Promise<Internship> {
    const entity = InternshipMapper.toPersistence(internship);
    const saved = await this.internshipRepository.save(entity);
    return InternshipMapper.toDomain(saved);
  }

  async update(internship: Internship): Promise<Internship> {
    const entity = InternshipMapper.toPersistence(internship);
    await this.internshipRepository.update(
      { id: internship.id },
      {
        departmentId: entity.departmentId,
        studentId: entity.studentId,
        companyId: entity.companyId,
        status: entity.status,
        startDate: entity.startDate,
        endDate: entity.endDate,
        isRemote: entity.isRemote,
        isPaidInternship: entity.isPaidInternship,
        scope: entity.scope,
        scopeOtherNote: entity.scopeOtherNote,
        supervisor: entity.supervisor,
        supervisorEmail: entity.supervisorEmail,
        academicNote: entity.academicNote,
        gradingData: entity.gradingData,
        locked: entity.locked,
        approvedAt: entity.approvedAt,
        approvedBy: entity.approvedBy,
        employerApprovalIp: entity.employerApprovalIp,
        employerApprovalTimestamp: entity.employerApprovalTimestamp,
        commissionApprovalUserId: entity.commissionApprovalUserId,
        commissionApprovalTimestamp: entity.commissionApprovalTimestamp,
        employerLogsApprovedAt: entity.employerLogsApprovedAt,
        academicFinalizedAt: entity.academicFinalizedAt,
        academicFinalizedBy: entity.academicFinalizedBy,
        updatedAt: entity.updatedAt,
      },
    );
    const updated = await this.internshipRepository.findOne({
      where: { id: internship.id },
    });
    return updated ? InternshipMapper.toDomain(updated) : internship;
  }
}
