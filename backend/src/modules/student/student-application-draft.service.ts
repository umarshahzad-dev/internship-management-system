import { Injectable } from '@nestjs/common';

import { IStudentApplicationDraftRepository } from '../../application/ports/student-application-draft-repository.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { CreateDraftInternshipDto, UpdateDraftInternshipDto } from './dto/student.dto';
import { ACTIVE_STATUSES } from './student-active-statuses';

@Injectable()
export class StudentApplicationDraftService {
  constructor(
    private readonly applicationDraftRepository: IStudentApplicationDraftRepository,
    private readonly workingDaysCalc: WorkingDaysCalculator,
  ) {}

  async createDraft(studentId: string, dto: CreateDraftInternshipDto): Promise<string> {
    const existingActive = await this.applicationDraftRepository.findActiveInternship(studentId, ACTIVE_STATUSES);
    if (existingActive) {
      throw new DomainException(
        'CONFLICT',
        'Zaten aktif bir staj başvurunuz bulunmaktadır. Aynı anda birden fazla aktif başvuru yapılamaz.',
        409,
      );
    }

    const student = await this.applicationDraftRepository.findStudent(studentId);
    if (!student || !student.departmentId) {
      throw new DomainException('VALIDATION_ERROR', 'Öğrencinin bölüm kaydı bulunamadı', 400);
    }

    let companyId = dto.companyId;
    if (!companyId && dto.newCompany) {
      let company = await this.applicationDraftRepository.findCompanyByTaxNumber(dto.newCompany.taxNumber);
      if (!company) {
        company = this.applicationDraftRepository.createCompany({
          name: dto.newCompany.name,
          taxNumber: dto.newCompany.taxNumber,
          sgkNumber: dto.newCompany.sgkNumber || null,
          city: dto.newCompany.city,
          address: dto.newCompany.address,
          industry: dto.newCompany.industry,
          contactPhone: dto.newCompany.phone || null,
          contactEmail: dto.newCompany.contactEmail,
          website: dto.newCompany.website || null,
          isVerified: false,
          createdByStudentId: studentId,
        });
        await this.applicationDraftRepository.saveCompany(company);
      }
      companyId = company.id;
    }

    if (!companyId) {
      throw new DomainException('VALIDATION_ERROR', 'Kurum bilgisi gereklidir', 400);
    }

    let start: Date;
    let end: Date;
    if (dto.startDate && dto.endDate) {
      start = new Date(dto.startDate);
      end = new Date(dto.endDate);
      if (start >= end) {
        throw new DomainException(
          'VALIDATION_ERROR',
          'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
          400,
        );
      }
      const holidays = await this.applicationDraftRepository.findHolidays(student.departmentId);
      const holidayDates = holidays.map((holiday) => holiday.holidayDate);
      const daysResult = this.workingDaysCalc.calculate(start, end, holidayDates);
      const department = await this.applicationDraftRepository.findDepartmentRules(student.departmentId);
      const minDays = department?.minInternshipDays ?? 20;
      const maxDays = department?.maxInternshipDays ?? 60;
      this.workingDaysCalc.validateWorkingDays(daysResult.workingDaysCount, minDays, maxDays);
    } else {
      start = dto.startDate ? new Date(dto.startDate) : new Date();
      end = dto.endDate ? new Date(dto.endDate) : new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
      if (start >= end) {
        throw new DomainException(
          'VALIDATION_ERROR',
          'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
          400,
        );
      }
    }

    const internship = this.applicationDraftRepository.createInternship({
      departmentId: student.departmentId,
      studentId,
      companyId,
      status: InternshipStatus.DRAFT,
      startDate: start,
      endDate: end,
      isRemote: dto.isRemote || false,
      isPaidInternship: dto.isPaidInternship !== undefined ? dto.isPaidInternship : true,
      scope: dto.scope || [],
      scopeOtherNote: dto.scopeOtherNote || null,
      supervisor: dto.supervisor
        ? {
            fullName: dto.supervisor.fullName || '',
            branch: dto.supervisor.branch || 'Yazılım',
            title: dto.supervisor.title || '',
            email: dto.supervisor.email || '',
          }
        : null,
      locked: false,
    });

    const saved = await this.applicationDraftRepository.saveInternship(internship);
    return saved.id;
  }

  async updateDraft(
    internshipId: string,
    studentId: string,
    dto: UpdateDraftInternshipDto,
  ): Promise<string> {
    const internship = await this.applicationDraftRepository.findInternship(internshipId);
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Staj kaydı bulunamadı', 404);
    }
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      internship.status !== InternshipStatus.DRAFT &&
      internship.status !== InternshipStatus.REVISION_REQUESTED
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca taslak veya revizyon istenen başvurular düzenlenebilir',
        409,
      );
    }

    if (dto.newCompany) {
      let company = await this.applicationDraftRepository.findCompanyByTaxNumber(dto.newCompany.taxNumber);
      if (!company) {
        company = this.applicationDraftRepository.createCompany({
          name: dto.newCompany.name,
          taxNumber: dto.newCompany.taxNumber,
          sgkNumber: dto.newCompany.sgkNumber || null,
          city: dto.newCompany.city,
          address: dto.newCompany.address,
          industry: dto.newCompany.industry,
          contactPhone: dto.newCompany.phone || null,
          contactEmail: dto.newCompany.contactEmail,
          website: dto.newCompany.website || null,
          isVerified: false,
          createdByStudentId: studentId,
        });
        await this.applicationDraftRepository.saveCompany(company);
      }
      internship.companyId = company.id;
    } else if (dto.companyId) {
      internship.companyId = dto.companyId;
    }

    if (dto.startDate || dto.endDate) {
      const start = new Date(dto.startDate || internship.startDate);
      const end = new Date(dto.endDate || internship.endDate);
      if (start >= end) {
        throw new DomainException(
          'VALIDATION_ERROR',
          'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
          400,
        );
      }

      const holidays = await this.applicationDraftRepository.findHolidays(internship.departmentId);
      const holidayDates = holidays.map((holiday) => holiday.holidayDate);
      const daysResult = this.workingDaysCalc.calculate(start, end, holidayDates);
      const department = await this.applicationDraftRepository.findDepartmentRules(internship.departmentId);
      const minDays = department?.minInternshipDays ?? 20;
      const maxDays = department?.maxInternshipDays ?? 60;
      this.workingDaysCalc.validateWorkingDays(daysResult.workingDaysCount, minDays, maxDays);

      const outsideLogs = await this.applicationDraftRepository.countDailyLogsOutsideDateRange(
        internshipId,
        start,
        end,
      );

      if (outsideLogs > 0) {
        throw new DomainException(
          'VALIDATION_ERROR',
          `${outsideLogs} adet günlük kayıt yeni tarih aralığının dışında kalmaktadır. Tarihleri değiştirmeden önce bu kayıtları düzenleyiniz veya komisyonla iletişime geçiniz.`,
          400,
        );
      }

      internship.startDate = start;
      internship.endDate = end;
    }

    if (dto.supervisor) {
      internship.supervisor = {
        fullName: dto.supervisor.fullName,
        branch: dto.supervisor.branch,
        title: dto.supervisor.title,
        email: dto.supervisor.email,
      };
    }

    if (dto.scope) {
      internship.scope = dto.scope;
    }
    if (dto.scopeOtherNote !== undefined) {
      internship.scopeOtherNote = dto.scopeOtherNote;
    }
    if (dto.isRemote !== undefined) {
      internship.isRemote = dto.isRemote;
    }
    if (dto.isPaidInternship !== undefined) {
      internship.isPaidInternship = dto.isPaidInternship;
    }

    if (internship.status === InternshipStatus.REVISION_REQUESTED) {
      internship.status = InternshipStatus.DRAFT;
    }

    await this.applicationDraftRepository.saveInternship(internship);
    return internship.id;
  }
}
