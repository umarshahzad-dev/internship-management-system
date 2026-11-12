import { Injectable } from '@nestjs/common';
import { DomainException } from '../../common/exceptions/domain.exception';
import { IStudentCompanyDirectoryRepository } from '../../application/ports/student-company-directory-repository.port';
import { PaginationQueryDto } from './dto/student.dto';

@Injectable()
export class StudentCompanyDirectoryService {
  constructor(
    private readonly companyRepository: IStudentCompanyDirectoryRepository,
  ) {}

  async getCompanies(query: PaginationQueryDto) {
    const page = Math.max(Number(query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100);
    const skip = (page - 1) * limit;

    const { items, total } = await this.companyRepository.findPage({
      search: query.search,
      city: query.city,
      industry: query.industry,
      isVerified: query.isVerified === undefined ? undefined : query.isVerified === 'true',
      skip,
      take: limit,
    });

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
    const company = await this.companyRepository.findById(companyId);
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
