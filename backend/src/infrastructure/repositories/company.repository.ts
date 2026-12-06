import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, FindOptionsWhere } from 'typeorm';
import { Company } from '../../domain/entities/company.entity';
import {
  ICompanyRepository,
  CompanyFilters,
  CompanyPageParams,
  CompanyFacets,
} from '../../application/ports/company.repository.port';
import { CompanyEntity } from '../database/entities/company.entity';
import { CompanyMapper } from '../mappers/company.mapper';

@Injectable()
export class CompanyRepository extends ICompanyRepository {
  constructor(
    @InjectRepository(CompanyEntity)
    private readonly companyRepository: Repository<CompanyEntity>,
  ) {
    super();
  }

  async findById(id: string): Promise<Company | null> {
    const entity = await this.companyRepository.findOne({ where: { id } });
    return entity ? CompanyMapper.toDomain(entity) : null;
  }

  private buildWhere(filters?: CompanyFilters): FindOptionsWhere<CompanyEntity> {
    const where: FindOptionsWhere<CompanyEntity> = {};
    if (filters?.search) {
      where.name = ILike(`%${filters.search}%`);
    }
    if (filters?.city) {
      where.city = ILike(`%${filters.city}%`);
    }
    if (filters?.industry) {
      where.industry = ILike(`%${filters.industry}%`);
    }
    if (filters?.isActive !== undefined) {
      where.isActive = filters.isActive;
    }
    if (filters?.isVerified !== undefined) {
      where.isVerified = filters.isVerified;
    }
    return where;
  }

  async findAll(filters?: CompanyFilters): Promise<Company[]> {
    const entities = await this.companyRepository.find({
      where: this.buildWhere(filters),
      order: { name: 'ASC', id: 'ASC' },
    });
    return entities.map(CompanyMapper.toDomain);
  }

  async findPage(
    params: CompanyPageParams,
  ): Promise<{ items: Company[]; total: number }> {
    const [entities, total] = await this.companyRepository.findAndCount({
      where: this.buildWhere(params),
      order: { name: 'ASC', id: 'ASC' },
      skip: params.skip,
      take: params.take,
    });
    return { items: entities.map(CompanyMapper.toDomain), total };
  }

  async getFacets(filters?: { isActive?: boolean }): Promise<CompanyFacets> {
    const qb = this.companyRepository
      .createQueryBuilder('c')
      .select('c.city', 'city')
      .addSelect('c.industry', 'industry')
      .distinct(true);
    if (filters?.isActive !== undefined) {
      qb.where('c.is_active = :isActive', { isActive: filters.isActive });
    }
    const rows = await qb.getRawMany<{ city: string | null; industry: string | null }>();
    const cities = [
      ...new Set(rows.map((r) => r.city).filter((v): v is string => Boolean(v))),
    ].sort();
    const industries = [
      ...new Set(rows.map((r) => r.industry).filter((v): v is string => Boolean(v))),
    ].sort();
    return { cities, industries };
  }

  async findByTaxNumber(taxNumber: string): Promise<Company | null> {
    const entity = await this.companyRepository.findOne({
      where: { taxNumber },
    });
    return entity ? CompanyMapper.toDomain(entity) : null;
  }

  async create(company: Company): Promise<Company> {
    const entity = CompanyMapper.toPersistence(company);
    const saved = await this.companyRepository.save(entity);
    return CompanyMapper.toDomain(saved);
  }

  async update(company: Company): Promise<Company> {
    const entity = CompanyMapper.toPersistence(company);
    await this.companyRepository.update({ id: company.id }, entity);
    const updated = await this.companyRepository.findOne({
      where: { id: company.id },
    });
    return updated ? CompanyMapper.toDomain(updated) : company;
  }
}
