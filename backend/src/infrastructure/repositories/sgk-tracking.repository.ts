import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SgkTracking } from '../../domain/entities/sgk-tracking.entity';
import { ISgkTrackingRepository } from '../../application/ports/sgk-tracking.repository.port';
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
    await this.sgkTrackingRepository.update({ id: tracking.id }, entity);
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
      .getMany();
    return entities.map(SgkTrackingMapper.toDomain);
  }

  async findAllByDepartmentWithProjection(departmentId: string) {
    try {
      // Auto-heal missing sgk_tracking records for approved internships
      await this.sgkTrackingRepository.query(
        `INSERT INTO sgk_tracking (id, internship_id, status, created_at, updated_at)
         SELECT gen_random_uuid(), i.id, 'PENDING', NOW(), NOW()
         FROM internships i
         WHERE i.department_id = $1
           AND i.status IN ('APPROVED_PENDING_SGK', 'ONGOING', 'COMPLETED', 'PENDING_EVALUATION', 'EVALUATION', 'GRADED')
           AND NOT EXISTS (SELECT 1 FROM sgk_tracking s WHERE s.internship_id = i.id)`,
        [departmentId],
      );
    } catch {
      // Best-effort auto-heal, continue even if query fails
    }

    const entities = await this.sgkTrackingRepository
      .createQueryBuilder('sgk')
      .innerJoinAndSelect('sgk.internship', 'internship')
      .leftJoinAndSelect('internship.student', 'student')
      .leftJoinAndSelect('internship.company', 'company')
      .where('internship.department_id = :departmentId', { departmentId })
      .orderBy('sgk.created_at', 'DESC')
      .getMany();
    return entities.map((entity) => ({
      record: SgkTrackingMapper.toDomain(entity),
      studentId: entity.internship?.studentId || null,
      studentName: `${entity.internship?.student?.firstName || ''} ${entity.internship?.student?.lastName || ''}`.trim(),
      studentNumber: entity.internship?.student?.studentNumber || null,
      tcKimlik: entity.internship?.student?.tcKimlik || null,
      companyName: entity.internship?.company?.name || '',
      taxNumber: entity.internship?.company?.taxNumber || '',
      sgkNumber: entity.internship?.company?.sgkNumber || null,
      city: entity.internship?.company?.city || null,
      startDate: entity.internship?.startDate instanceof Date ? entity.internship.startDate.toISOString().slice(0, 10) : String(entity.internship?.startDate || '').slice(0, 10),
      endDate: entity.internship?.endDate instanceof Date ? entity.internship.endDate.toISOString().slice(0, 10) : String(entity.internship?.endDate || '').slice(0, 10),
      internshipStatus: entity.internship?.status,
    }));
  }
}
