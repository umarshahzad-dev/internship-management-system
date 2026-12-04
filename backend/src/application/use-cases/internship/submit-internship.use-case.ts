import { randomUUID } from 'crypto';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { escapeHtml } from '../../../common/utils/html-escape';
import { InternshipStatusHistory } from '../../../domain/entities/internship-status-history.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { assertInternshipTransition } from '../../../domain/policies/internship-transitions';
import { getApplicableRequiredDocumentTypes } from '../../../domain/policies/required-documents.policy';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { IApplicationLogger } from '../../ports/application-logger.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { IUnitOfWork } from '../../ports/unit-of-work.port';
import { WorkingDaysCalculator } from '../../services/working-days.calculator';

export interface SubmitInternshipInput {
  internshipId: string;
  currentUserId: string;
}

export class SubmitInternshipUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly dateProvider: IDateProvider,
    private readonly logger: IApplicationLogger,
    private readonly workingDaysCalc: WorkingDaysCalculator = new WorkingDaysCalculator(),
  ) {}

  async execute(input: SubmitInternshipInput): Promise<void> {
    await this.unitOfWork.runInTransaction(async (uow) => {
      const internship = await uow.internships.findByIdForUpdate(
        input.internshipId,
      );
      if (!internship) {
        throw new DomainException('NOT_FOUND', 'Internship not found');
      }
      if (internship.studentId !== input.currentUserId) {
        throw new DomainException('FORBIDDEN', 'Access denied');
      }

      assertInternshipTransition(
        internship.status,
        InternshipStatus.PENDING_COMMISSION,
        'Yalnızca taslak veya revizyon aşamasındaki stajlar teslim edilebilir',
      );

      const allDocTypes = await uow.documentTypes.findByDepartment(
        internship.departmentId,
      );
      const requiredDocTypes = getApplicableRequiredDocumentTypes(
        allDocTypes,
        internship.isPaidInternship,
      );

      if (requiredDocTypes.length > 0) {
        const uploadedTypeIds = new Set(
          await uow.applicationDocuments.findUploadedDocumentTypeIds(
            internship.id,
            requiredDocTypes.map((doc) => doc.id),
          ),
        );
        for (const reqDoc of requiredDocTypes) {
          if (!uploadedTypeIds.has(reqDoc.id)) {
            throw new DomainException(
              'VALIDATION_ERROR',
              `Zorunlu belge eksik: ${reqDoc.name}`,
            );
          }
        }
      }

      const [holidayDates, departmentRules] = await Promise.all([
        uow.holidays.findDatesByDepartment(internship.departmentId),
        uow.departments.findRulesById(internship.departmentId),
      ]);
      const daysResult = this.workingDaysCalc.calculate(
        new Date(internship.startDate),
        new Date(internship.endDate),
        holidayDates,
      );
      this.workingDaysCalc.validateWorkingDays(
        daysResult.workingDaysCount,
        departmentRules?.minInternshipDays ?? 20,
        departmentRules?.maxInternshipDays ?? 60,
      );

      const now = this.dateProvider.now();
      const previousStatus = internship.status;
      internship.submitToCommission(now);

      await uow.internships.update(internship);
      await uow.statusHistory.create(
        new InternshipStatusHistory(
          randomUUID(),
          internship.id,
          previousStatus,
          InternshipStatus.PENDING_COMMISSION,
          'Öğrenci başvuruyu komisyon incelemesine sundu.',
          input.currentUserId,
          now,
        ),
      );

      const academics = await uow.users.findActiveContactsByDepartmentAndRole(
        internship.departmentId,
        UserRole.ACADEMIC,
      );
      if (academics.length === 0) {
        this.logger.warn(
          SubmitInternshipUseCase.name,
          'No active academic found for department; skipping commission notification',
          { departmentId: internship.departmentId, internshipId: internship.id },
        );
        return;
      }

      for (const academic of academics) {
        await uow.outbox.enqueue({
          recipientEmail: academic.email,
          subject: 'Yeni Staj Başvurusu İnceleme Bekliyor',
          body: `Öğrencinin staj başvurusu (${escapeHtml(internship.id)}) komisyon onayına sunuldu.`,
        });
      }
    });
  }
}
