import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  IStudentCompanyDirectoryRepository,
  StudentCompanyDirectoryQuery,
  StudentCompanyRecord,
} from '../../application/ports/student-company-directory-repository.port';
import { CompanyEntity } from '../database/entities/company.entity';

@Injectable()
export class TypeOrmStudentCompanyDirectoryRepository implements IStudentCompanyDirectoryRepository {
  constructor(
    @InjectRepository(CompanyEntity)
    private readonly companies: Repository<CompanyEntity>,
  ) {}

  async findPage(query: StudentCompanyDirectoryQuery): Promise<{
    items: StudentCompanyRecord[];
    total: number;
  }> {
    const builder = this.companies.createQueryBuilder('c');
    builder.where('c.isActive = :isActive', { isActive: true });

    if (query.search) {
      builder.andWhere(
        '(c.name ILIKE :search OR c.industry ILIKE :search OR c.city ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }
    if (query.city) {
      builder.andWhere('c.city ILIKE :city', { city: `%${query.city}%` });
    }
    if (query.industry) {
      builder.andWhere('c.industry ILIKE :industry', { industry: `%${query.industry}%` });
    }
    if (query.isVerified !== undefined) {
      builder.andWhere('c.isVerified = :verified', { verified: query.isVerified });
    }

    builder.orderBy('c.isVerified', 'DESC').addOrderBy('c.name', 'ASC').addOrderBy('c.id', 'ASC');
    builder.skip(query.skip).take(query.take);

    const [items, total] = await builder.getManyAndCount();
    return { items, total };
  }

  findById(id: string): Promise<StudentCompanyRecord | null> {
    return this.companies.findOne({ where: { id } });
  }
}
