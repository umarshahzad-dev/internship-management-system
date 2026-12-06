import { Injectable } from '@nestjs/common';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IStudentInternshipQueryRepository } from '../../application/ports/student-internship-query-repository.port';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { DomainException } from '../../common/exceptions/domain.exception';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import {
  mapStudentInternshipDetail,
  mapStudentInternshipListItem,
} from './student-internship-detail.mapper';

@Injectable()
export class StudentInternshipQueryService {
  constructor(
    private readonly queryRepository: IStudentInternshipQueryRepository,
    private readonly workingDaysCalc: WorkingDaysCalculator,
    private readonly dateProvider: IDateProvider,
  ) {}

  async getCompanyNameForInternship(internshipId: string, studentId: string): Promise<string | undefined> {
    const internship = await this.queryRepository.findForCompanyName(internshipId);
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı');
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi');
    }
    return internship.company?.name;
  }

  async listInternships(studentId: string, page = 1, limit = 20) {
    const take = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const skip = (Math.max(Number(page) || 1, 1) - 1) * take;

    const { items, total } = await this.queryRepository.findPage(studentId, skip, take);

    return {
      data: items.map(mapStudentInternshipListItem),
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
      throw new DomainException('NOT_FOUND', 'Staj kaydı bulunamadı');
    }
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Bu staj kaydına erişim izniniz yok');
    }

    const [holidays, documents, statusHistory, evaluation, latestToken, sgkStatus] =
      await Promise.all([
        this.queryRepository.findHolidays(internship.departmentId),
        this.queryRepository.findDocuments(internshipId),
        this.queryRepository.findStatusHistory(internshipId),
        this.queryRepository.findEvaluation(internshipId),
        this.queryRepository.findLatestEvaluationToken(
          internshipId,
          EmployerTokenType.EVALUATION,
        ),
        this.queryRepository.findSgkStatus
          ? this.queryRepository.findSgkStatus(internshipId)
          : Promise.resolve(null),
      ]);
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

    const now = this.dateProvider.now();
    let employerEvaluationStatus: 'PENDING' | 'SUBMITTED' | 'EXPIRED' | null = null;
    if (evaluation) {
      employerEvaluationStatus = 'SUBMITTED';
    } else if (latestToken && !latestToken.isUsed) {
      employerEvaluationStatus =
        new Date(latestToken.expiresAt) < now ? 'EXPIRED' : 'PENDING';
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
      sgkStatus,
    );
  }
}
