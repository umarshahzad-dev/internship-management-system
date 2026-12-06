import { randomUUID } from 'crypto';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { Internship } from '../../../domain/entities/internship.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { assertEndDateAfterStartDate } from '../../../domain/policies/internship-date-range';
import { IDateProvider } from '../../ports/date-provider.port';
import { IUnitOfWork } from '../../ports/unit-of-work.port';
import { WorkingDaysCalculator } from '../../services/working-days.calculator';

export interface CreateDraftInternshipInput {
  studentId: string;
  departmentId: string;
  companyId: string;
  startDate: Date;
  endDate: Date;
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

export interface CreateDraftInternshipResult {
  id: string;
  studentId: string;
  departmentId: string;
  companyId: string;
  status: InternshipStatus;
  startDate: string;
  endDate: string;
  locked: boolean;
}

export class CreateDraftInternshipUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly dateProvider: IDateProvider,
    private readonly workingDaysCalc: WorkingDaysCalculator = new WorkingDaysCalculator(),
  ) {}

  async execute(
    input: CreateDraftInternshipInput,
  ): Promise<CreateDraftInternshipResult> {
    return this.unitOfWork.runInTransaction(async (uow) => {
      await uow.users.lockById(input.studentId);

      const activeInternships = await uow.internships.findActiveByStudent(
        input.studentId,
      );
      if (activeInternships.length > 0) {
        throw new DomainException(
          'DUPLICATE_APPLICATION',
          'Student already has an active internship',
        );
      }

      const startDate = new Date(input.startDate);
      const endDate = new Date(input.endDate);
      assertEndDateAfterStartDate(startDate, endDate);

      if (input.validateWorkingDays) {
        const [holidayDates, departmentRules] = await Promise.all([
          uow.holidays.findDatesByDepartment(input.departmentId),
          uow.departments.findRulesById(input.departmentId),
        ]);
        const daysResult = this.workingDaysCalc.calculate(
          startDate,
          endDate,
          holidayDates,
        );
        this.workingDaysCalc.validateWorkingDays(
          daysResult.workingDaysCount,
          departmentRules?.minInternshipDays ?? 20,
          departmentRules?.maxInternshipDays ?? 60,
        );
      }

      const now = this.dateProvider.now();
      const internship = new Internship(
        randomUUID(),
        input.departmentId,
        input.studentId,
        input.companyId,
        InternshipStatus.DRAFT,
        startDate,
        endDate,
        {},
        false,
        null,
        null,
        now,
        now,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        input.isRemote ?? false,
        input.scope ?? null,
        input.scopeOtherNote ?? null,
        input.supervisor ?? null,
        null,
        input.isPaidInternship ?? true,
      );

      const saved = await uow.internships.create(internship);
      return {
        id: saved.id,
        studentId: saved.studentId,
        departmentId: saved.departmentId,
        companyId: saved.companyId,
        status: saved.status,
        startDate: saved.startDate.toISOString().slice(0, 10),
        endDate: saved.endDate.toISOString().slice(0, 10),
        locked: saved.locked,
      };
    });
  }
}
