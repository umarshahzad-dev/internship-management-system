import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SgkTracking } from '../../domain/entities/sgk-tracking.entity';
import {
  ISgkTrackingRepository,
  SgkPageParams,
  SgkTrackingProjection,
} from '../../application/ports/sgk-tracking.repository.port';
import { SgkTrackingEntity } from '../database/entities/sgk-tracking.entity';
import { SgkTrackingMapper } from '../mappers/sgk-tracking.mapper';

@Injectable()
export class SgkTrackingRepository extends ISgkTrackingRepository {
  constructor(
    @InjectRepository(SgkTrackingEntity)
    private readonly sgkTrackingRepository: Repository<SgkTrackingEntity>,
  ) {
    super();
  }

  async findById(id: string): Promise<SgkTracking | null> {
    const entity = await this.sgkTrackingRepository.findOne({ where: { id } });
    return entity ? SgkTrackingMapper.toDomain(entity) : null;
  }

  async findByInternship(internshipId: string): Promise<SgkTracking | null> {
    const entity = await this.sgkTrackingRepository.findOne({
      where: { internshipId },
    });
    return entity ? SgkTrackingMapper.toDomain(entity) : null;
  }

  async create(tracking: SgkTracking): Promise<SgkTracking> {
    const entity = SgkTrackingMapper.toPersistence(tracking);
    const saved = await this.sgkTrackingRepository.save(entity);
    return SgkTrackingMapper.toDomain(saved);
  }

  async update(tracking: SgkTracking): Promise<SgkTracking> {
    const entity = SgkTrackingMapper.toPersistence(tracking);
    await this.sgkTrackingRepository.update(
      { id: tracking.id },
      {
        internshipId: entity.internshipId,
        status: entity.status,
        documentPath: entity.documentPath,
        updatedAt: entity.updatedAt,
      },
    );
    const updated = await this.sgkTrackingRepository.findOne({
      where: { id: tracking.id },
    });
    return updated ? SgkTrackingMapper.toDomain(updated) : tracking;
  }

  async findAllByDepartment(departmentId: string): Promise<SgkTracking[]> {
    const entities = await this.sgkTrackingRepository
      .createQueryBuilder('sgk')
      .innerJoin('sgk.internship', 'internship')
      .where('internship.department_id = :departmentId', { departmentId })
      .orderBy('sgk.created_at', 'DESC')
      .addOrderBy('sgk.id', 'DESC')
      .getMany();
    return entities.map(SgkTrackingMapper.toDomain);
  }

  private mapProjection(entity: SgkTrackingEntity): SgkTrackingProjection {
    return {
      record: SgkTrackingMapper.toDomain(entity),
      studentId: entity.internship?.studentId || null,
      studentName: `${entity.internship?.student?.firstName || ''} ${entity.internship?.student?.lastName || ''}`.trim(),
      studentNumber: entity.internship?.student?.studentNumber || null,
      tcKimlik: entity.internship?.student?.tcKimlik || null,
      companyName: entity.internship?.company?.name || '',
      taxNumber: entity.internship?.company?.taxNumber || '',
      sgkNumber: entity.internship?.company?.sgkNumber || null,
      city: entity.internship?.company?.city || null,
      startDate:
        entity.internship?.startDate instanceof Date
          ? entity.internship.startDate.toISOString().slice(0, 10)
          : String(entity.internship?.startDate || '').slice(0, 10),
      endDate:
        entity.internship?.endDate instanceof Date
          ? entity.internship.endDate.toISOString().slice(0, 10)
          : String(entity.internship?.endDate || '').slice(0, 10),
      internshipStatus: entity.internship?.status,
    };
  }

  private createDepartmentProjectionQuery(departmentId: string) {
    return this.sgkTrackingRepository
      .createQueryBuilder('sgk')
      .innerJoinAndSelect('sgk.internship', 'internship')
      .leftJoinAndSelect('internship.student', 'student')
      .leftJoinAndSelect('internship.company', 'company')
      .where('internship.department_id = :departmentId', { departmentId });
  }

  async findAllByDepartmentWithProjection(
    departmentId: string,
  ): Promise<SgkTrackingProjection[]> {
    const entities = await this.createDepartmentProjectionQuery(departmentId)
      .orderBy('sgk.created_at', 'DESC')
      .addOrderBy('sgk.id', 'DESC')
      .getMany();
    return entities.map((entity) => this.mapProjection(entity));
  }

  async findPageByDepartmentWithProjection(
    departmentId: string,
    params: SgkPageParams,
  ): Promise<{ items: SgkTrackingProjection[]; total: number }> {
    const qb = this.createDepartmentProjectionQuery(departmentId);
    const trimmedStatus = params.status?.trim();
    if (trimmedStatus) {
      qb.andWhere('sgk.status = :status', { status: trimmedStatus });
    }
    const rawSearch = params.search?.trim();
    if (rawSearch) {
      const searchLower = `%${rawSearch.toLowerCase()}%`;
      const searchTr = `%${rawSearch.toLocaleLowerCase('tr-TR')}%`;
      const haystack =
        "concat_ws(' ', student.first_name, student.last_name, student.student_number, company.name, company.tax_number, sgk.status::text)";
      qb.andWhere(
        `(LOWER(${haystack}) LIKE :searchLower OR LOWER(${haystack}) LIKE :searchTr OR ${haystack} ILIKE :searchRaw)`,
        {
          searchLower,
          searchTr,
          searchRaw: `%${rawSearch}%`,
        },
      );
    }

    qb.orderBy('sgk.created_at', 'DESC')
      .addOrderBy('sgk.id', 'DESC')
      .skip(params.skip)
      .take(params.take);

    const [entities, total] = await qb.getManyAndCount();
    return {
      items: entities.map((entity) => this.mapProjection(entity)),
      total,
    };
  }
}
