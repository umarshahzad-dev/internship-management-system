import { randomUUID } from 'crypto';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { escapeHtml } from '../../../common/utils/html-escape';
import { InternshipStatusHistory } from '../../../domain/entities/internship-status-history.entity';
import { SgkTracking } from '../../../domain/entities/sgk-tracking.entity';
import { DocumentSource } from '../../../domain/enums/document-source.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { assertInternshipTransition } from '../../../domain/policies/internship-transitions';
import { getApplicableRequiredDocumentTypes } from '../../../domain/policies/required-documents.policy';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { IDateProvider } from '../../ports/date-provider.port';
import { IUnitOfWork } from '../../ports/unit-of-work.port';

export class ApproveInternshipUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly dateProvider: IDateProvider,
  ) {}

  async execute(
    internshipId: string,
    academicId: string,
    academicDepartmentId: string,
  ): Promise<void> {
    await this.unitOfWork.runInTransaction(async (uow) => {
      const internship = await uow.internships.findByIdForUpdate(internshipId);
      if (!internship) {
        throw new DomainException('NOT_FOUND', 'Internship not found');
      }

      if (internship.departmentId !== academicDepartmentId) {
        throw new DomainException(
          'FORBIDDEN',
          'Academic cannot approve internships for other departments',
        );
      }

      assertInternshipTransition(
        internship.status,
        InternshipStatus.APPROVED_PENDING_SGK,
        `Cannot approve internship with status ${internship.status}. Expected PENDING_COMMISSION.`,
      );

      const docTypes = await uow.documentTypes.findByDepartment(
        internship.departmentId,
      );
      const applicableRequiredTypes = getApplicableRequiredDocumentTypes(
        docTypes.filter((doc) => doc.source !== DocumentSource.SYSTEM_GENERATED),
        internship.isPaidInternship,
      );

      if (applicableRequiredTypes.length > 0) {
        const acceptedTypeIds = new Set(
          await uow.applicationDocuments.findAcceptedDocumentTypeIds(
            internship.id,
          ),
        );
        for (const requiredType of applicableRequiredTypes) {
          if (!acceptedTypeIds.has(requiredType.id)) {
            throw new DomainException(
              'REQUIRED_DOCUMENTS_MISSING',
              `Missing accepted document for type: ${requiredType.name}`,
            );
          }
        }
      }

      const now = this.dateProvider.now();
      const oldStatus = internship.status;
      internship.commissionApprove(academicId, now);

      await uow.internships.update(internship);

      await uow.statusHistory.create(
        new InternshipStatusHistory(
          randomUUID(),
          internship.id,
          oldStatus,
          internship.status,
          'Staj Komisyonu tarafından onaylandı',
          academicId,
          now,
        ),
      );

      await uow.sgkTracking.createIfNotExists(
        new SgkTracking(
          randomUUID(),
          internship.id,
          SgkStatus.PENDING,
          null,
          now,
          now,
        ),
      );

      const [student, adminUsers] = await Promise.all([
        uow.users.findContactById(internship.studentId),
        uow.users.findActiveContactsByDepartmentAndRole(
          internship.departmentId,
          UserRole.ADMINISTRATIVE,
        ),
      ]);
      const studentDisplayName = student
        ? `${escapeHtml(student.firstName)} ${escapeHtml(student.lastName)}`
        : escapeHtml(internship.studentId);

      for (const staff of adminUsers) {
        await uow.outbox.enqueue({
          recipientUserId: staff.id,
          recipientEmail: staff.email,
          subject: 'Yeni SGK İşlemi Bekleyen Staj',
          body: `${studentDisplayName} isimli öğrencinin staj başvurusu onaylandı ve SGK işlem kuyruğuna aktarıldı.`,
          linkRoute: '/admin-dashboard',
        });
      }
    });
  }
}
