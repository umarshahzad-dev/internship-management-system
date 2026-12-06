import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department } from '../../domain/entities/department.entity';
import {
  DepartmentPageParams,
  IDepartmentRepository,
} from '../../application/ports/department.repository.port';
import { DepartmentEntity } from '../database/entities/department.entity';
import { DepartmentMapper } from '../mappers/department.mapper';

@Injectable()
export class DepartmentRepository extends IDepartmentRepository {
  constructor(
    @InjectRepository(DepartmentEntity)
    private readonly departmentRepository: Repository<DepartmentEntity>,
  ) {
    super();
  }

  async findById(id: string): Promise<Department | null> {
    const entity = await this.departmentRepository.findOne({ where: { id } });
    return entity ? DepartmentMapper.toDomain(entity) : null;
  }

  async findByName(name: string): Promise<Department | null> {
    const entity = await this.departmentRepository.findOne({
      where: { name },
    });
    return entity ? DepartmentMapper.toDomain(entity) : null;
  }

  async findAll(): Promise<Department[]> {
    const entities = await this.departmentRepository.find({
      order: { name: 'ASC', id: 'ASC' },
    });
    return entities.map(DepartmentMapper.toDomain);
  }

  async findPage(
    params: DepartmentPageParams,
  ): Promise<{ items: Department[]; total: number }> {
    const qb = this.departmentRepository.createQueryBuilder('dept');
    const rawSearch = params.search?.trim();
    if (rawSearch) {
      const searchLower = `%${rawSearch.toLowerCase()}%`;
      const searchTr = `%${rawSearch.toLocaleLowerCase('tr-TR')}%`;
      const haystack = "concat_ws(' ', dept.name, dept.faculty_name)";
      qb.andWhere(
        `(LOWER(${haystack}) LIKE :searchLower OR LOWER(${haystack}) LIKE :searchTr OR ${haystack} ILIKE :searchRaw)`,
        {
          searchLower,
          searchTr,
          searchRaw: `%${rawSearch}%`,
        },
      );
    }

    const orderColumn =
      params.sortBy === 'facultyName' ? 'dept.faculty_name' : 'dept.name';
    const orderDirection = params.sortDir === 'desc' ? 'DESC' : 'ASC';

    qb.orderBy(orderColumn, orderDirection)
      .addOrderBy('dept.id', 'ASC')
      .skip(params.skip)
      .take(params.take);

    const [entities, total] = await qb.getManyAndCount();
    return {
      items: entities.map(DepartmentMapper.toDomain),
      total,
    };
  }

  async create(department: Department): Promise<Department> {
    const entity = DepartmentMapper.toPersistence(department);
    const saved = await this.departmentRepository.save(entity);
    return DepartmentMapper.toDomain(saved);
  }

  async update(department: Department): Promise<Department> {
    const entity = DepartmentMapper.toPersistence(department);
    await this.departmentRepository.update({ id: department.id }, entity);
    const updated = await this.departmentRepository.findOne({
      where: { id: department.id },
    });
    return updated ? DepartmentMapper.toDomain(updated) : department;
  }
}
