import { Injectable } from '@nestjs/common';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IStudentInternshipQueryRepository } from '../../application/ports/student-internship-query-repository.port';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { DomainException } from '../../common/exceptions/domain.exception';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { mapStudentInternshipDetail } from './student-internship-detail.mapper';

@Injectable()
export class StudentInternshipQueryService {
  constructor(
    private readonly queryRepository: IStudentInternshipQueryRepository,
    private readonly workingDaysCalc: WorkingDaysCalculator,
    private readonly dateProvider: IDateProvider,
  ) {}

  async getCompanyNameForInternship(internshipId: string, studentId: string): Promise<string | undefined> {
    const internship = await this.queryRepository.findForCompanyName(internshipId);
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }
    return internship.company?.name;
  }

  async listInternships(studentId: string, page = 1, limit = 20) {
    const take = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const skip = (Math.max(Number(page) || 1, 1) - 1) * take;

    const { items, total } = await this.queryRepository.findPage(studentId, skip, take);

    return {
      data: items.map((item) => ({
        id: item.id,
        status: item.status,
        companyName: item.company?.name || 'Belirtilmedi',
        companyIsVerified: Boolean(item.company?.isVerified),
        startDate: new Date(item.startDate).toISOString().slice(0, 10),
        endDate: new Date(item.endDate).toISOString().slice(0, 10),
        isRemote: item.isRemote,
        createdAt: item.createdAt,
      })),
      meta: {
        total,
        page: Number(page) || 1,
        limit: take,
        totalPages: Math.ceil(total / take) || 1,
      },
    };
  }

  async getInternshipDetail(internshipId: string, studentId: string) {
    const internship = await this.queryRepository.findDetail(internshipId);

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Staj kaydı bulunamadı', 404);
    }
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Bu staj kaydına erişim izniniz yok', 403);
    }

    const holidays = await this.queryRepository.findHolidays(internship.departmentId);
    const holidayDates = holidays.map((h) => h.holidayDate);

    let workingDaysCount = 0;
    let hasInvalidDates = false;
    const start = new Date(internship.startDate);
    const end = new Date(internship.endDate);

    if (start > end) {
      hasInvalidDates = true;
    } else {
      try {
        const workingDays = this.workingDaysCalc.calculate(start, end, holidayDates);
        workingDaysCount = workingDays.workingDaysCount;
      } catch {
        hasInvalidDates = true;
      }
    }

    const documents = await this.queryRepository.findDocuments(internshipId);

    const statusHistory = await this.queryRepository.findStatusHistory(internshipId);

    const evaluation = await this.queryRepository.findEvaluation(internshipId);

    const latestToken = await this.queryRepository.findLatestEvaluationToken(
      internshipId,
      EmployerTokenType.EVALUATION,
    );

    const now = this.dateProvider.now();
    let employerEvaluationStatus: 'PENDING' | 'SUBMITTED' | 'EXPIRED' | null = null;
    if (latestToken) {
      if (latestToken.isUsed || evaluation) {
        employerEvaluationStatus = 'SUBMITTED';
      } else if (new Date(latestToken.expiresAt) < now) {
        employerEvaluationStatus = 'EXPIRED';
      } else {
        employerEvaluationStatus = 'PENDING';
      }
    }

    return mapStudentInternshipDetail(
      internship,
      workingDaysCount,
      hasInvalidDates,
      documents,
      statusHistory,
      evaluation,
      employerEvaluationStatus,
      latestToken,
    );
  }
}
