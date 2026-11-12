import { Injectable } from '@nestjs/common';
import { IAcademicApplicationQueryRepository } from '../../application/ports/academic-application-query-repository.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { safeDate } from './academic-formatters';

@Injectable()
export class AcademicApplicationQueryService {
  constructor(
    private readonly applicationQueryRepository: IAcademicApplicationQueryRepository,
  ) {}

  async getApplicationDetail(id: string, departmentId: string) {
    const internship = await this.applicationQueryRepository.findInternshipWithDetails(id);

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const [documents, statusHistory] = await Promise.all([
      this.applicationQueryRepository.findDocuments(id),
      this.applicationQueryRepository.findStatusHistory(id),
    ]);

    return {
      id: internship.id,
      status: internship.status,
      startDate: safeDate(internship.startDate),
      endDate: safeDate(internship.endDate),
      createdAt: internship.createdAt,
      updatedAt: internship.updatedAt,
      student: {
        id: internship.student.id,
        name: `${internship.student.firstName} ${internship.student.lastName}`.trim(),
        studentNumber: internship.student.studentNumber,
        email: internship.student.email,
      },
      company: {
        id: internship.company.id,
        name: internship.company.name,
        taxNumber: internship.company.taxNumber,
        sgkNumber: internship.company.sgkNumber,
        city: internship.company.city,
        contactEmail: internship.company.contactEmail,
      },
      documents: documents.map((document) => ({
        id: document.id,
        documentTypeId: document.documentTypeId,
        documentTypeName: document.documentType?.name || 'Belge',
        originalFilename: document.originalFilename,
        status: document.status,
        versionNumber: document.versionNumber,
        rejectionReason: document.rejectionReason,
        downloadUrl: `/internships/${id}/documents/${document.id}/download`,
      })),
      statusHistory: statusHistory.map((history) => ({
        fromStatus: history.fromStatus,
        toStatus: history.toStatus,
        reason: history.reason,
        changedAt: history.changedAt,
      })),
    };
  }
}
