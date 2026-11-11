import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DomainException } from '../../common/exceptions/domain.exception';
import { CompanyEntity } from '../../infrastructure/database/entities/company.entity';
import { PaginationQueryDto } from './dto/student.dto';

@Injectable()
export class StudentCompanyDirectoryService {
  constructor(
    @InjectRepository(CompanyEntity)
    private readonly companyRepository: Repository<CompanyEntity>,
  ) {}

  async getCompanies(query: PaginationQueryDto) {
    const page = Math.max(Number(query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100);
    const skip = (page - 1) * limit;

    const queryBuilder = this.companyRepository.createQueryBuilder('c');
    queryBuilder.where('c.isActive = :isActive', { isActive: true });

    if (query.search) {
      queryBuilder.andWhere('(c.name ILIKE :search OR c.industry ILIKE :search OR c.city ILIKE :search)', {
        search: `%${query.search}%`,
      });
    }
    if (query.city) {
      queryBuilder.andWhere('c.city ILIKE :city', { city: `%${query.city}%` });
    }
    if (query.industry) {
      queryBuilder.andWhere('c.industry ILIKE :industry', { industry: `%${query.industry}%` });
    }
    if (query.isVerified !== undefined) {
      queryBuilder.andWhere('c.isVerified = :verified', { verified: query.isVerified === 'true' });
    }

    queryBuilder.orderBy('c.isVerified', 'DESC').addOrderBy('c.name', 'ASC');
    queryBuilder.skip(skip).take(limit);

    const [items, total] = await queryBuilder.getManyAndCount();

    return {
      data: items.map((company) => ({
        id: company.id,
        name: company.name,
        city: company.city,
        industry: company.industry,
        isVerified: company.isVerified,
        address: company.address,
        website: company.website,
        contactEmail: company.contactEmail,
        contactPhone: company.contactPhone,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async getCompanyDetail(companyId: string) {
    const company = await this.companyRepository.findOne({ where: { id: companyId } });
    if (!company) throw new DomainException('NOT_FOUND', 'Firma bulunamadı', 404);
    return {
      id: company.id,
      name: company.name,
      taxNumber: company.taxNumber,
      sgkNumber: company.sgkNumber,
      city: company.city,
      industry: company.industry,
      address: company.address,
      website: company.website,
      contactPerson: company.contactPerson,
      contactEmail: company.contactEmail,
      contactPhone: company.contactPhone,
      isVerified: company.isVerified,
    };
  }
}
