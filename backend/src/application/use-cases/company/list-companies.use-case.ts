import {
  ICompanyRepository,
  CompanyFilters,
  CompanyFacets,
} from '../../ports/company.repository.port';
import {
  paginate,
  PaginatedResult,
  parsePaginationParams,
} from '../../../common/pagination/paginate';
import { Company } from '../../../domain/entities/company.entity';

export interface ListCompaniesInput {
  currentUserRole: string;
  search?: string;
  city?: string;
  industry?: string;
  isActive?: boolean;
  isVerified?: boolean;
}

export interface CompanyListItem {
  id: string;
  name: string;
  taxNumber?: string;
  sgkNumber?: string | null;
  iban?: string | null;
  city: string | null;
  industry: string | null;
  isVerified: boolean;
  isActive: boolean;
}

export class ListCompaniesUseCase {
  constructor(private readonly companyRepository: ICompanyRepository) {}

  private buildFilters(input: ListCompaniesInput): CompanyFilters {
    const filters: CompanyFilters = {};
    if (input.search) filters.search = input.search;
    if (input.city) filters.city = input.city;
    if (input.industry) filters.industry = input.industry;
    if (input.isActive !== undefined) filters.isActive = input.isActive;
    else if (input.currentUserRole !== 'ADMIN') filters.isActive = true;
    if (input.isVerified !== undefined) filters.isVerified = input.isVerified;
    return filters;
  }

  private mapCompany(company: Company, currentUserRole: string): CompanyListItem {
    const common = {
      id: company.id,
      name: company.name,
      city: company.city,
      industry: company.industry,
      isVerified: company.isVerified,
      isActive: company.isActive,
    };

    return currentUserRole === 'ADMIN'
      ? {
          ...common,
          taxNumber: company.taxNumber,
          sgkNumber: company.sgkNumber,
          iban: company.iban,
        }
      : common;
  }

  async execute(input: ListCompaniesInput): Promise<CompanyListItem[]> {
    const companies = await this.companyRepository.findAll(
      this.buildFilters(input),
    );
    return companies.map((company) =>
      this.mapCompany(company, input.currentUserRole),
    );
  }

  async executePaginated(
    input: ListCompaniesInput & { page?: string; pageSize?: string },
  ): Promise<PaginatedResult<CompanyListItem> & { facets: CompanyFacets }> {
    const filters = this.buildFilters(input);
    const { page, pageSize, skip, take } = parsePaginationParams(
      input.page,
      input.pageSize,
    );

    if (this.companyRepository.findPage && this.companyRepository.getFacets) {
      const [pageResult, facets] = await Promise.all([
        this.companyRepository.findPage({ ...filters, skip, take }),
        this.companyRepository.getFacets(
          filters.isActive !== undefined
            ? { isActive: filters.isActive }
            : undefined,
        ),
      ]);
      return {
        items: pageResult.items.map((company) =>
          this.mapCompany(company, input.currentUserRole),
        ),
        total: pageResult.total,
        page,
        pageSize,
        facets,
      };
    }

    const allForFacets = await this.companyRepository.findAll(
      filters.isActive !== undefined ? { isActive: filters.isActive } : {},
    );
    const cities = [
      ...new Set(
        allForFacets.map((c) => c.city).filter((v): v is string => Boolean(v)),
      ),
    ].sort();
    const industries = [
      ...new Set(
        allForFacets
          .map((c) => c.industry)
          .filter((v): v is string => Boolean(v)),
      ),
    ].sort();
    const filtered = await this.execute(input);
    return {
      ...paginate(filtered, input.page, input.pageSize),
      facets: { cities, industries },
    };
  }
}
