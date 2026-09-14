import { Department } from '../../domain/entities/department.entity';
import { DepartmentEntity } from '../database/entities/department.entity';

export class DepartmentMapper {
  static toDomain(entity: DepartmentEntity): Department {
    return new Department(
      entity.id,
      entity.name,
      entity.facultyName,
      entity.createdAt,
      entity.updatedAt,
      entity.headFullName,
      entity.headTitle,
      entity.minInternshipDays,
      entity.maxInternshipDays,
    );
  }

  static toPersistence(domain: Department): DepartmentEntity {
    const entity = new DepartmentEntity();
    entity.id = domain.id;
    entity.name = domain.name;
    entity.facultyName = domain.facultyName;
    entity.headFullName = domain.headFullName;
    entity.headTitle = domain.headTitle;
    entity.minInternshipDays = domain.minInternshipDays;
    entity.maxInternshipDays = domain.maxInternshipDays;
    entity.createdAt = domain.createdAt;
    entity.updatedAt = domain.updatedAt;
    return entity;
  }
}
