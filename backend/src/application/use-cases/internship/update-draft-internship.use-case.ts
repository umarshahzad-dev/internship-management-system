import { DomainException } from '../../../common/exceptions/domain.exception';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { assertEndDateAfterStartDate } from '../../../domain/policies/internship-date-range';
import { IDateProvider } from '../../ports/date-provider.port';
import { IInternshipRepository } from '../../ports/internship.repository.port';
import { IUnitOfWork } from '../../ports/unit-of-work.port';
import { WorkingDaysCalculator } from '../../services/working-days.calculator';

export interface UpdateDraftInternshipInput {
  internshipId: string;
  currentUserId: string;
  companyId?: string;
  startDate?: Date;
  endDate?: Date;
  isRemote?: boolean;
  isPaidInternship?: boolean;
  scope?: string[] | null;
  scopeOtherNote?: string | null;
  supervisor?: {
    fullName: string;
    branch: string;
    title: string;
    email: string;
  } | null;
  validateWorkingDays?: boolean;
}

export interface UpdateDraftInternshipResult {
  id: string;
  departmentId: string;
  studentId: string;
  companyId: string;
  status: InternshipStatus;
  startDate: string;
  endDate: string;
  locked: boolean;
}

export class UpdateDraftInternshipUseCase {
  constructor(
    private readonly internshipRepository: IInternshipRepository,
    private readonly dateProvider: IDateProvider,
    private readonly unitOfWork?: IUnitOfWork,
    private readonly workingDaysCalc: WorkingDaysCalculator = new WorkingDaysCalculator(),
  ) {}

  async execute(
    input: UpdateDraftInternshipInput,
  ): Promise<UpdateDraftInternshipResult> {
    const internship = await this.internshipRepository.findById(
      input.internshipId,
    );
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found');
    }

    if (internship.studentId !== input.currentUserId) {
      throw new DomainException('FORBIDDEN', 'Only owner can edit');
    }

    if (
      (internship.status !== InternshipStatus.DRAFT &&
        internship.status !== InternshipStatus.REVISION_REQUESTED) ||
      internship.locked
    ) {
      throw new DomainException(
        'INVALID_STATE_TRANSITION',
        'Only draft or revision-requested internships can be edited',
      );
    }

    if (input.startDate !== undefined || input.endDate !== undefined) {
      const nextStart = new Date(input.startDate ?? internship.startDate);
      const nextEnd = new Date(input.endDate ?? internship.endDate);
      assertEndDateAfterStartDate(nextStart, nextEnd);

      if (input.validateWorkingDays && this.unitOfWork) {
        await this.unitOfWork.runInTransaction(async (uow) => {
          const [holidayDates, departmentRules] = await Promise.all([
            uow.holidays.findDatesByDepartment(internship.departmentId),
            uow.departments.findRulesById(internship.departmentId),
          ]);
          const daysResult = this.workingDaysCalc.calculate(
            nextStart,
            nextEnd,
            holidayDates,
          );
          this.workingDaysCalc.validateWorkingDays(
            daysResult.workingDaysCount,
            departmentRules?.minInternshipDays ?? 20,
            departmentRules?.maxInternshipDays ?? 60,
          );

          const outsideLogs =
            (await uow.dailyLogs?.countOutsideDateRange(
              internship.id,
              nextStart,
              nextEnd,
            )) ?? 0;
          if (outsideLogs > 0) {
            throw new DomainException(
              'VALIDATION_ERROR',
              `${outsideLogs} adet günlük kayıt yeni tarih aralığının dışında kalmaktadır. Tarihleri değiştirmeden önce bu kayıtları düzenleyiniz veya komisyonla iletişime geçiniz.`,
            );
          }
        });
      }
    }

    const now = this.dateProvider.now();
    const updated = Internship.update(internship, {
      companyId: input.companyId,
      startDate: input.startDate,
      endDate: input.endDate,
      isRemote: input.isRemote,
      isPaidInternship: input.isPaidInternship,
      scope: input.scope,
      scopeOtherNote: input.scopeOtherNote,
      supervisor: input.supervisor,
      status:
        internship.status === InternshipStatus.REVISION_REQUESTED
          ? InternshipStatus.DRAFT
          : internship.status,
      updatedAt: now,
    });

    const saved = await this.internshipRepository.update(updated);
    return {
      id: saved.id,
      departmentId: saved.departmentId,
      studentId: saved.studentId,
      companyId: saved.companyId,
      status: saved.status,
      startDate: saved.startDate.toISOString().slice(0, 10),
      endDate: saved.endDate.toISOString().slice(0, 10),
      locked: saved.locked,
    };
  }
}
