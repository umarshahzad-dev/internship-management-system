import { Injectable } from '@nestjs/common';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IStudentApplicationDraftRepository } from '../../application/ports/student-application-draft-repository.port';
import { CreateDraftInternshipUseCase } from '../../application/use-cases/internship/create-draft-internship.use-case';
import { UpdateDraftInternshipUseCase } from '../../application/use-cases/internship/update-draft-internship.use-case';
import { DomainException } from '../../common/exceptions/domain.exception';
import {
  CreateDraftInternshipDto,
  NewCompanyDto,
  UpdateDraftInternshipDto,
} from './dto/student.dto';

@Injectable()
export class StudentApplicationDraftService {
  constructor(
    private readonly applicationDraftRepository: IStudentApplicationDraftRepository,
    private readonly createDraftInternshipUseCase: CreateDraftInternshipUseCase,
    private readonly updateDraftInternshipUseCase: UpdateDraftInternshipUseCase,
    private readonly dateProvider: IDateProvider,
  ) {}

  async createDraft(studentId: string, dto: CreateDraftInternshipDto): Promise<string> {
    const student = await this.applicationDraftRepository.findStudent(studentId);
    if (!student || !student.departmentId) {
      throw new DomainException('VALIDATION_ERROR', 'Öğrencinin bölüm kaydı bulunamadı');
    }

    let companyId = dto.companyId;
    if (!companyId && dto.newCompany) {
      const company = await this.findOrCreateCompany(studentId, dto.newCompany);
      companyId = company.id;
    }

    if (!companyId) {
      throw new DomainException('VALIDATION_ERROR', 'Kurum bilgisi gereklidir');
    }

    const now = this.dateProvider.now();
    const hasExplicitRange = Boolean(dto.startDate && dto.endDate);
    const startDate = dto.startDate ? new Date(dto.startDate) : now;
    const endDate = dto.endDate
      ? new Date(dto.endDate)
      : new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);

    const saved = await this.createDraftInternshipUseCase.execute({
      studentId,
      departmentId: student.departmentId,
      companyId,
      startDate,
      endDate,
      isRemote: dto.isRemote ?? false,
      isPaidInternship: dto.isPaidInternship !== undefined ? dto.isPaidInternship : true,
      scope: dto.scope ?? [],
      scopeOtherNote: dto.scopeOtherNote ?? null,
      supervisor: dto.supervisor
        ? {
            fullName: dto.supervisor.fullName || '',
            branch: dto.supervisor.branch || 'Yazılım',
            title: dto.supervisor.title || '',
            email: dto.supervisor.email || '',
          }
        : null,
      validateWorkingDays: hasExplicitRange,
    });

    return saved.id;
  }

  async updateDraft(
    internshipId: string,
    studentId: string,
    dto: UpdateDraftInternshipDto,
  ): Promise<string> {
    let companyId = dto.companyId;
    if (dto.newCompany) {
      const company = await this.findOrCreateCompany(studentId, dto.newCompany);
      companyId = company.id;
    }

    const saved = await this.updateDraftInternshipUseCase.execute({
      internshipId,
      currentUserId: studentId,
      companyId,
      startDate: dto.startDate ? new Date(dto.startDate) : undefined,
      endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      supervisor: dto.supervisor
        ? {
            fullName: dto.supervisor.fullName,
            branch: dto.supervisor.branch,
            title: dto.supervisor.title,
            email: dto.supervisor.email,
          }
        : undefined,
      scope: dto.scope,
      scopeOtherNote: dto.scopeOtherNote,
      isRemote: dto.isRemote,
      isPaidInternship: dto.isPaidInternship,
      validateWorkingDays: Boolean(dto.startDate || dto.endDate),
    });

    return saved.id;
  }

  private async findOrCreateCompany(
    studentId: string,
    input: NewCompanyDto,
  ): Promise<{ id: string }> {
    let company = await this.applicationDraftRepository.findCompanyByTaxNumber(input.taxNumber);
    if (!company) {
      company = this.applicationDraftRepository.createCompany({
        name: input.name,
        taxNumber: input.taxNumber,
        sgkNumber: input.sgkNumber || null,
        city: input.city,
        address: input.address,
        industry: input.industry,
        contactPhone: input.phone || null,
        contactEmail: input.contactEmail,
        website: input.website || null,
        isVerified: false,
        createdByStudentId: studentId,
      });
      await this.applicationDraftRepository.saveCompany(company);
    }
    return company;
  }
}
