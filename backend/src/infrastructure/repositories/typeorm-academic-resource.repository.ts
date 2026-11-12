import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AcademicResourceRecord,
  IAcademicResourceRepository,
  NewAcademicResource,
} from '../../application/ports/academic-resource-repository.port';
import { AcademicResourceEntity } from '../database/entities/academic-resource.entity';

@Injectable()
export class TypeOrmAcademicResourceRepository implements IAcademicResourceRepository {
  constructor(
    @InjectRepository(AcademicResourceEntity)
    private readonly resources: Repository<AcademicResourceEntity>,
  ) {}

  findByDepartment(departmentId: string): Promise<AcademicResourceRecord[]> {
    return this.resources.find({
      where: { departmentId },
      order: { createdAt: 'DESC' },
    });
  }

  create(resource: NewAcademicResource): AcademicResourceRecord {
    return this.resources.create(resource);
  }

  save(resource: AcademicResourceRecord): Promise<AcademicResourceRecord> {
    return this.resources.save(resource as AcademicResourceEntity);
  }

  findByIdAndDepartment(
    id: string,
    departmentId: string,
  ): Promise<AcademicResourceRecord | null> {
    return this.resources.findOne({ where: { id, departmentId } });
  }

  async deleteById(id: string): Promise<void> {
    await this.resources.delete({ id });
  }
}
