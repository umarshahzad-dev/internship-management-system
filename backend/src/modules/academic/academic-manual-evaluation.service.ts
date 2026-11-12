import { Injectable } from '@nestjs/common';

import { IAcademicManualEvaluationPersistence } from '../../application/ports/academic-manual-evaluation-persistence.port';
import { IAcademicManualEvaluationQueryRepository } from '../../application/ports/academic-manual-evaluation-query-repository.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { ManualEvaluationDto } from './dto/manual-evaluation.dto';

@Injectable()
export class AcademicManualEvaluationService {
  constructor(
    private readonly manualEvaluationPersistence: IAcademicManualEvaluationPersistence,
    private readonly manualEvaluationQueryRepository: IAcademicManualEvaluationQueryRepository,
    private readonly fileStorage: IFileStorage,
    private readonly dateProvider: IDateProvider,
  ) {}

  async manualEvaluation(
    id: string,
    departmentId: string,
    academicId: string,
    dto: ManualEvaluationDto,
  ): Promise<{ id: string; method: string }> {
    const internship = await this.manualEvaluationQueryRepository.findInternshipWithCompany(id);

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Internship not found', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const validatedGrades: Record<string, { letter: string; score: number }> = {};
    const letterScores: Record<string, number> = { A: 5, B: 4, C: 3, D: 2, E: 1 };

    for (const [key, value] of Object.entries(dto.grades)) {
      const letter = value.letter?.toUpperCase();
      if (!letterScores[letter]) {
        throw new DomainException('VALIDATION_ERROR', `Geçersiz not: ${letter}`, 400);
      }
      validatedGrades[key] = { letter, score: letterScores[letter] };
    }

    let minioPath: string | null = null;
    if (dto.scannedPdfBase64) {
      const cleanBase64 = dto.scannedPdfBase64.replace(/^data:application\/pdf;base64,/, '').trim();
      const buffer = Buffer.from(cleanBase64, 'base64');
      if (buffer.length > 10 * 1024 * 1024) {
        throw new DomainException('VALIDATION_ERROR', 'Taranmış belge en fazla 10MB olabilir', 400);
      }
      const filename = `sicil-fisi-scan-${id}-${Date.now()}.pdf`;
      minioPath = await this.fileStorage.save(buffer, 'sicil-fisi', filename);
    }

    const now = this.dateProvider.now();

    return this.manualEvaluationPersistence.save({
      id,
      departmentId,
      academicId,
      employerName: dto.employerName,
      grades: validatedGrades,
      scannedFilePath: minioPath,
      submittedAt: now,
    });
  }
}
