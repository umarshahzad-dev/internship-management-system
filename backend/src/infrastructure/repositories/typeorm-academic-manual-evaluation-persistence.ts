import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource, IsNull } from 'typeorm';
import { DomainException } from '../../common/exceptions/domain.exception';
import {
  IAcademicManualEvaluationPersistence,
  AcademicManualEvaluationInput,
} from '../../application/ports/academic-manual-evaluation-persistence.port';
import { ApplicationDocumentStatus } from '../../domain/enums/application-document-status.enum';
import { DocumentSource } from '../../domain/enums/document-source.enum';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { EvaluationMethod } from '../../domain/enums/evaluation-method.enum';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { EVALUATION_ACTIVE_STATUSES } from '../../domain/policies/internship-transitions';
import { UserRole } from '../../domain/value-objects/role.vo';
import { ApplicationDocumentEntity } from '../database/entities/application-document.entity';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { DocumentTypeEntity } from '../database/entities/document-type.entity';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../database/entities/employer-token.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === '23505'
  );
}

@Injectable()
export class TypeOrmAcademicManualEvaluationPersistence
  implements IAcademicManualEvaluationPersistence {
  constructor(private readonly dataSource: DataSource) { }

  async save(input: AcademicManualEvaluationInput) {
    try {
      const result = await this.dataSource.transaction(async (manager) => {
        const lockedInternship = await manager.findOne(InternshipEntity, {
          where: { id: input.id },
          lock: { mode: 'pessimistic_write' },
        });
        if (
          lockedInternship &&
          lockedInternship.status &&
          !(EVALUATION_ACTIVE_STATUSES as readonly InternshipStatus[]).includes(
            lockedInternship.status,
          )
        ) {
          throw new DomainException(
            'INVALID_STATE_TRANSITION',
            `Manuel değerlendirme yalnızca PENDING_EVALUATION veya EVALUATION aşamasında yapılabilir`,
          );
        }

        const existing = await manager.findOne(EmployerEvaluationEntity, {
          where: { internshipId: input.id, supersededAt: IsNull() },
        });

        let retainedScanPath: string | null = null;
        if (existing) {
          const reason = input.overrideReason?.trim() ?? '';
          if (reason.length < 10) {
            throw new DomainException(
              'VALIDATION_ERROR',
              'Mevcut değerlendirmeyi güncellemek için en az 10 karakterlik gerekçe (overrideReason) gereklidir',
            );
          }
          retainedScanPath = existing.scannedSicilFisiPath ?? null;
          existing.supersededAt = input.submittedAt;
          existing.supersededBy = input.academicId;
          existing.supersededReason = reason;
          existing.updatedAt = input.submittedAt;
          await manager.save(existing);
        }

        const evaluation = manager.create(EmployerEvaluationEntity, {
          id: randomUUID(),
          internshipId: input.id,
          method: EvaluationMethod.MANUAL_OVERRIDE,
          employerName: input.employerName,
          enteredBy: input.academicId,
          grades: input.grades,
          scannedSicilFisiPath: input.scannedFilePath ?? retainedScanPath,
          submittedAt: input.submittedAt,
          updatedAt: input.submittedAt,
          supersededAt: null,
          supersededBy: null,
          supersededReason: null,
        });
        const savedEval = await manager.save(evaluation);

        if (existing) {
          const audit = manager.create(AuditLogEntity, {
            userId: input.academicId,
            userRole: UserRole.ACADEMIC,
            method: 'MANUAL_EVALUATION_OVERRIDE',
            path: `/api/v1/academic/evaluations/${input.id}/manual-evaluation`,
            payload: {
              supersededEvaluationId: existing.id,
              newEvaluationId: savedEval.id,
              overrideReason: input.overrideReason?.trim(),
            },
            ipAddress: '127.0.0.1',
            statusCode: 200,
          });
          await manager.save(audit);
        }

        if (lockedInternship?.status === InternshipStatus.PENDING_EVALUATION) {
          lockedInternship.status = InternshipStatus.EVALUATION;
          lockedInternship.updatedAt = input.submittedAt;
          await manager.save(lockedInternship);

          const history = manager.create(InternshipStatusHistoryEntity, {
            id: randomUUID(),
            internshipId: input.id,
            fromStatus: InternshipStatus.PENDING_EVALUATION,
            toStatus: InternshipStatus.EVALUATION,
            reason: 'Komisyon tarafından manuel işveren değerlendirmesi girildi.',
            changedBy: input.academicId,
            changedAt: input.submittedAt,
          });
          await manager.save(history);

          if (typeof manager.update === 'function') {
            await manager.update(
              EmployerTokenEntity,
              {
                internshipId: input.id,
                isUsed: false,
                tokenType: EmployerTokenType.EVALUATION,
              },
              {
                isUsed: true,
                usedAt: input.submittedAt,
                consumedAt: input.submittedAt,
              },
            );
          }
        }

        if (input.scannedFilePath) {
          let docType = await manager.findOne(DocumentTypeEntity, {
            where: {
              departmentId: input.departmentId,
              name: 'Staj Sicil Fişi (Taranmış)',
            },
          });
          if (!docType) {
            docType = manager.create(DocumentTypeEntity, {
              departmentId: input.departmentId,
              name: 'Staj Sicil Fişi (Taranmış)',
              description:
                'Elden teslim alınan ve komisyon tarafından taranıp yüklenen sicil fişi.',
              source: DocumentSource.SYSTEM_GENERATED,
              allowedFileTypes: ['pdf'],
              maxFileSize: 10,
              isRequired: false,
              displayOrder: 99,
            });
            docType = await manager.save(docType);
          }

          const appDoc = manager.create(ApplicationDocumentEntity, {
            internshipId: input.id,
            documentTypeId: docType.id,
            filePath: input.scannedFilePath,
            originalFilename: 'elden-teslim-sicil-fisi.pdf',
            status: ApplicationDocumentStatus.ACCEPTED,
            versionNumber: 1,
          });
          await manager.save(appDoc);
        }

        return savedEval;
      });

      return { id: result.id, method: result.method };
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new DomainException(
          'CONFLICT',
          'Evaluation already exists for this internship',
        );
      }
      throw error;
    }
  }
}
