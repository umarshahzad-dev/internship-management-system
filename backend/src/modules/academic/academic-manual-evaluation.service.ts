import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { DomainException } from '../../common/exceptions/domain.exception';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { ApplicationDocumentStatus } from '../../domain/enums/application-document-status.enum';
import { DocumentSource } from '../../domain/enums/document-source.enum';
import { EvaluationMethod } from '../../domain/enums/evaluation-method.enum';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity';
import { AuditLogEntity } from '../../infrastructure/database/entities/audit-log.entity';
import { DocumentTypeEntity } from '../../infrastructure/database/entities/document-type.entity';
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity';
import { UserRole } from '../../domain/value-objects/role.vo';
import { ManualEvaluationDto } from './dto/manual-evaluation.dto';

@Injectable()
export class AcademicManualEvaluationService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(InternshipEntity)
    private readonly internshipRepository: Repository<InternshipEntity>,
    private readonly fileStorage: IFileStorage,
    private readonly dateProvider: IDateProvider,
  ) {}

  async manualEvaluation(
    id: string,
    departmentId: string,
    academicId: string,
    dto: ManualEvaluationDto,
  ): Promise<{ id: string; method: string }> {
    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { company: true },
    });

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

    const result = await this.dataSource.transaction(async (manager) => {
      let evaluation = await manager.findOne(EmployerEvaluationEntity, {
        where: { internshipId: id },
      });

      if (evaluation) {
        const audit = manager.create(AuditLogEntity, {
          userId: academicId,
          userRole: UserRole.ACADEMIC,
          method: 'MANUAL_EVALUATION_OVERWRITE',
          path: `/api/v1/academic/evaluations/${id}/manual-evaluation`,
          payload: { previousEvaluation: evaluation },
          ipAddress: '127.0.0.1',
          statusCode: 200,
        });
        await manager.save(audit);

        evaluation.method = EvaluationMethod.MANUAL_OVERRIDE;
        evaluation.employerName = dto.employerName;
        evaluation.enteredBy = academicId;
        evaluation.grades = validatedGrades;
        if (minioPath) {
          evaluation.scannedSicilFisiPath = minioPath;
        }
        evaluation.submittedAt = now;
      } else {
        evaluation = manager.create(EmployerEvaluationEntity, {
          internshipId: id,
          method: EvaluationMethod.MANUAL_OVERRIDE,
          employerName: dto.employerName,
          enteredBy: academicId,
          grades: validatedGrades,
          scannedSicilFisiPath: minioPath,
          submittedAt: now,
        });
      }
      const savedEval = await manager.save(evaluation);

      if (minioPath) {
        let docType = await manager.findOne(DocumentTypeEntity, {
          where: { departmentId, name: 'Staj Sicil Fişi (Taranmış)' },
        });
        if (!docType) {
          docType = manager.create(DocumentTypeEntity, {
            departmentId,
            name: 'Staj Sicil Fişi (Taranmış)',
            description: 'Elden teslim alınan ve komisyon tarafından taranıp yüklenen sicil fişi.',
            source: DocumentSource.SYSTEM_GENERATED,
            allowedFileTypes: ['pdf'],
            maxFileSize: 10,
            isRequired: false,
            displayOrder: 99,
          });
          docType = await manager.save(docType);
        }

        const appDoc = manager.create(ApplicationDocumentEntity, {
          internshipId: id,
          documentTypeId: docType.id,
          filePath: minioPath,
          originalFilename: 'elden-teslim-sicil-fisi.pdf',
          status: ApplicationDocumentStatus.ACCEPTED,
          versionNumber: 1,
        });
        await manager.save(appDoc);
      }

      return savedEval;
    });

    return { id: result.id, method: result.method };
  }
}
