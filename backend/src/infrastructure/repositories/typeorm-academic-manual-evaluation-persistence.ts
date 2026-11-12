import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { IAcademicManualEvaluationPersistence, AcademicManualEvaluationInput } from '../../application/ports/academic-manual-evaluation-persistence.port';
import { ApplicationDocumentStatus } from '../../domain/enums/application-document-status.enum';
import { DocumentSource } from '../../domain/enums/document-source.enum';
import { EvaluationMethod } from '../../domain/enums/evaluation-method.enum';
import { UserRole } from '../../domain/value-objects/role.vo';
import { ApplicationDocumentEntity } from '../database/entities/application-document.entity';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { DocumentTypeEntity } from '../database/entities/document-type.entity';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';

@Injectable()
export class TypeOrmAcademicManualEvaluationPersistence implements IAcademicManualEvaluationPersistence {
  constructor(private readonly dataSource: DataSource) {}

  async save(input: AcademicManualEvaluationInput) {
    const result = await this.dataSource.transaction(async (manager) => {
      let evaluation = await manager.findOne(EmployerEvaluationEntity, {
        where: { internshipId: input.id },
      });

      if (evaluation) {
        const audit = manager.create(AuditLogEntity, {
          userId: input.academicId,
          userRole: UserRole.ACADEMIC,
          method: 'MANUAL_EVALUATION_OVERWRITE',
          path: `/api/v1/academic/evaluations/${input.id}/manual-evaluation`,
          payload: { previousEvaluation: evaluation },
          ipAddress: '127.0.0.1',
          statusCode: 200,
        });
        await manager.save(audit);

        evaluation.method = EvaluationMethod.MANUAL_OVERRIDE;
        evaluation.employerName = input.employerName;
        evaluation.enteredBy = input.academicId;
        evaluation.grades = input.grades;
        if (input.scannedFilePath) {
          evaluation.scannedSicilFisiPath = input.scannedFilePath;
        }
        evaluation.submittedAt = input.submittedAt;
      } else {
        evaluation = manager.create(EmployerEvaluationEntity, {
          internshipId: input.id,
          method: EvaluationMethod.MANUAL_OVERRIDE,
          employerName: input.employerName,
          enteredBy: input.academicId,
          grades: input.grades,
          scannedSicilFisiPath: input.scannedFilePath,
          submittedAt: input.submittedAt,
        });
      }
      const savedEval = await manager.save(evaluation);

      if (input.scannedFilePath) {
        let docType = await manager.findOne(DocumentTypeEntity, {
          where: { departmentId: input.departmentId, name: 'Staj Sicil Fişi (Taranmış)' },
        });
        if (!docType) {
          docType = manager.create(DocumentTypeEntity, {
            departmentId: input.departmentId,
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
  }
}
