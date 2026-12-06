import { Injectable } from '@nestjs/common';
import { IAcademicEvaluationQueryRepository } from '../../application/ports/academic-evaluation-query-repository.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { detectSafeMimeType } from '../../common/files/validate-upload';
import { safeDate } from './academic-formatters';

@Injectable()
export class AcademicEvaluationQueryService {
  constructor(
    private readonly evaluationQueryRepository: IAcademicEvaluationQueryRepository,
    private readonly fileStorage: IFileStorage,
  ) {}

  async getEvaluationDetail(id: string, departmentId: string) {
    const internship = await this.evaluationQueryRepository.findInternshipWithDetails(id);

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found');
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records');
    }

    const [logs, evaluation, documents] = await Promise.all([
      this.evaluationQueryRepository.findLogs(id),
      this.evaluationQueryRepository.findEvaluation(id),
      this.evaluationQueryRepository.findDocuments(id),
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
  ): Promise<{ buffer: Buffer; filename: string; mimeType: string }> {
    const evaluation = await this.evaluationQueryRepository.findEvaluation(id);
    if (!evaluation || !evaluation.scannedSicilFisiPath) {
      throw new DomainException('NOT_FOUND', 'Taranmış sicil fişi bulunamadı');
    }
    const internship = await this.evaluationQueryRepository.findInternship(id);
    if (internship?.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records');
    }

    const buffer = await this.fileStorage.get(evaluation.scannedSicilFisiPath);
    const { mimeType, ext } = detectSafeMimeType(
      buffer,
      evaluation.scannedSicilFisiPath,
    );
    return { buffer, filename: `sicil-fisi.${ext}`, mimeType };
  }
}
