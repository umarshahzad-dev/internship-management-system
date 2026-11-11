import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { DomainException } from '../../common/exceptions/domain.exception';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity';
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity';
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { safeDate } from './academic-formatters';

@Injectable()
export class AcademicEvaluationQueryService {
  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internshipRepository: Repository<InternshipEntity>,
    @InjectRepository(DailyLogEntity)
    private readonly dailyLogRepository: Repository<DailyLogEntity>,
    @InjectRepository(EmployerEvaluationEntity)
    private readonly evaluationRepository: Repository<EmployerEvaluationEntity>,
    @InjectRepository(ApplicationDocumentEntity)
    private readonly documentRepository: Repository<ApplicationDocumentEntity>,
    private readonly fileStorage: IFileStorage,
  ) {}

  async getEvaluationDetail(id: string, departmentId: string) {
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

    const [logs, evaluation, documents] = await Promise.all([
      this.dailyLogRepository.find({
        where: { internshipId: id },
        order: { logDate: 'ASC' },
      }),
      this.evaluationRepository.findOne({
        where: { internshipId: id },
      }),
      this.documentRepository.find({
        where: { internshipId: id },
        relations: { documentType: true },
      }),
    ]);

    const basvuruFormuDoc = documents.find((document) =>
      document.documentType?.name?.toLowerCase().includes('başvuru'),
    );
    const sicilFisiDoc = documents.find((document) => document.documentType?.name?.toLowerCase().includes('sicil'));

    return {
      internship: {
        id: internship.id,
        startDate: safeDate(internship.startDate),
        endDate: safeDate(internship.endDate),
        totalDays: logs.length,
        status: internship.status,
      },
      student: {
        name: `${internship.student.firstName} ${internship.student.lastName}`.trim(),
        number: internship.student.studentNumber,
        department: internship.department?.name || 'Bölüm',
      },
      company: {
        name: internship.company.name,
        supervisorName: evaluation?.employerName || 'İş Yeri Amiri',
      },
      logs: logs.map((log) => ({
        id: log.id,
        date: safeDate(log.logDate),
        department: internship.department?.name || 'Bölüm',
        content: log.content,
        attachmentUrl: log.attachmentStorageKey ? `/api/v1/daily-logs/${log.id}/attachment` : null,
        revisionRequested: Boolean(log.revisionRequested),
      })),
      evaluation: evaluation
        ? {
            method: evaluation.method,
            employerName: evaluation.employerName,
            grades: evaluation.grades,
            submittedAt: evaluation.submittedAt ? evaluation.submittedAt.toISOString() : null,
            ipAddress: internship.employerApprovalIp,
          }
        : null,
      documents: {
        basvuruFormuUrl: `/internships/${id}/documents/application-form`,
        stajDefteriUrl: `/internships/${id}/staj-defteri`,
        sicilFisiUrl: evaluation?.scannedSicilFisiPath
          ? `/academic/evaluations/${id}/sicil-fisi-scan`
          : sicilFisiDoc
            ? `/internships/${id}/documents/${sicilFisiDoc.id}/download`
            : null,
      },
    };
  }

  async getSicilFisiScan(
    id: string,
    departmentId: string,
  ): Promise<{ buffer: Buffer; filename: string }> {
    const evaluation = await this.evaluationRepository.findOne({
      where: { internshipId: id },
    });
    if (!evaluation || !evaluation.scannedSicilFisiPath) {
      throw new DomainException('NOT_FOUND', 'Taranmış sicil fişi bulunamadı', 404);
    }
    const internship = await this.internshipRepository.findOne({ where: { id } });
    if (internship?.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const buffer = await this.fileStorage.get(evaluation.scannedSicilFisiPath);
    return { buffer, filename: 'sicil-fisi.pdf' };
  }
}
