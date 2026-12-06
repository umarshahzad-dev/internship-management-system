import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IDepartmentNameReader } from '../../application/ports/department-name-reader.port';
import { DepartmentEntity } from '../database/entities/department.entity';

@Injectable()
export class TypeOrmDepartmentNameReader implements IDepartmentNameReader {
  constructor(
    @InjectRepository(DepartmentEntity)
    private readonly departments: Repository<DepartmentEntity>,
  ) {}

  async findNameById(id: string) {
    const department = await this.departments.findOne({ where: { id } });
    return department ? { name: department.name } : null;
  }
}
