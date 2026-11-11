import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { DomainException } from '../../common/exceptions/domain.exception';
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { safeDate } from './academic-formatters';

@Injectable()
export class AcademicApplicationQueryService {
  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internshipRepository: Repository<InternshipEntity>,
    @InjectRepository(ApplicationDocumentEntity)
    private readonly documentRepository: Repository<ApplicationDocumentEntity>,
    @InjectRepository(InternshipStatusHistoryEntity)
    private readonly historyRepository: Repository<InternshipStatusHistoryEntity>,
  ) {}

  async getApplicationDetail(id: string, departmentId: string) {
    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { student: true, company: true, department: true },
    });

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const [documents, statusHistory] = await Promise.all([
      this.documentRepository.find({
        where: { internshipId: id },
        relations: { documentType: true },
        order: { uploadedAt: 'DESC' },
      }),
      this.historyRepository.find({
        where: { internshipId: id },
        order: { changedAt: 'ASC' },
      }),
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
