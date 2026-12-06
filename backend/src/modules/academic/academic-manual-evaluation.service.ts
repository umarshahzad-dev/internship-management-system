import { Injectable } from '@nestjs/common';
import { CreateManualEvaluationUseCase } from '../../application/use-cases/employer-evaluation/create-manual-evaluation.use-case';
import { UploadedFileInput } from '../../application/types/uploaded-file.input';
import { DomainException } from '../../common/exceptions/domain.exception';
import { ManualEvaluationDto } from './dto/manual-evaluation.dto';

@Injectable()
export class AcademicManualEvaluationService {
  constructor(
    private readonly createManualEvaluationUseCase: CreateManualEvaluationUseCase,
  ) {}

  async manualEvaluation(
    id: string,
    departmentId: string,
    academicId: string,
    dto: ManualEvaluationDto,
  ): Promise<{ id: string; method: string }> {
    let scannedSicilFisi: UploadedFileInput | null = null;
    if (dto.scannedPdfBase64) {
      const cleanBase64 = dto.scannedPdfBase64
        .replace(/^data:application\/pdf;base64,/, '')
        .trim();
      const buffer = Buffer.from(cleanBase64, 'base64');
      if (buffer.length > 10 * 1024 * 1024) {
        throw new DomainException(
          'VALIDATION_ERROR',
          'Taranmış belge en fazla 10MB olabilir',
        );
      }
      scannedSicilFisi = {
        originalname: 'elden-teslim-sicil-fisi.pdf',
        mimetype: 'application/pdf',
        buffer,
      };
    }

    const grades: Record<string, string> = {};
    for (const [key, value] of Object.entries(dto.grades || {})) {
      grades[key] = value?.letter ?? '';
    }

    const result = await this.createManualEvaluationUseCase.execute({
      internshipId: id,
      academicId,
      academicDepartmentId: departmentId,
      employerName: dto.employerName,
      grades,
      scannedSicilFisi,
      overrideReason: dto.overrideReason ?? null,
      registerScannedDocument: true,
    });

    return { id: result.id, method: result.method };
  }
}
