import { randomUUID } from 'crypto';
import * as path from 'path';
import { DomainException } from '../../../common/exceptions/domain.exception';
import {
  assertExtensionMatchesMimeType,
  assertMimeType,
} from '../../../common/files/validate-upload';
import { EmployerEvaluation } from '../../../domain/entities/employer-evaluation.entity';
import { InternshipStatusHistory } from '../../../domain/entities/internship-status-history.entity';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';
import { EvaluationMethod } from '../../../domain/enums/evaluation-method.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { EVALUATION_ACTIVE_STATUSES } from '../../../domain/policies/internship-transitions';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { IDateProvider } from '../../ports/date-provider.port';
import { IFileStorage } from '../../ports/file-storage.port';
import { IUnitOfWork } from '../../ports/unit-of-work.port';
import { UploadedFileInput } from '../../types/uploaded-file.input';
import { parseEvaluationGrades } from './evaluation-grades';

export interface CreateManualEvaluationInput {
  internshipId: string;
  academicId: string;
  academicDepartmentId: string;
  employerName: string;
  grades: Record<string, string>;
  comments?: string | null;
  scannedSicilFisi?: UploadedFileInput | null;
  overrideReason?: string | null;
  registerScannedDocument?: boolean;
}

export interface CreateManualEvaluationResult {
  id: string;
  internshipId: string;
  method: EvaluationMethod;
  submittedAt: string;
}

export class CreateManualEvaluationUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly fileStorage: IFileStorage,
    private readonly dateProvider: IDateProvider,
  ) {}

  async execute(
    input: CreateManualEvaluationInput,
  ): Promise<CreateManualEvaluationResult> {
    let scannedPath: string | null = null;

    try {
      return await this.unitOfWork.runInTransaction(async (uow) => {
        const internship = await uow.internships.findByIdForUpdate(
          input.internshipId,
        );
        if (!internship) {
          throw new DomainException('NOT_FOUND', 'Internship not found');
        }

        if (internship.departmentId !== input.academicDepartmentId) {
          throw new DomainException(
            'FORBIDDEN',
            'Academic cannot manage other departments',
          );
        }

        if (
          !(EVALUATION_ACTIVE_STATUSES as readonly InternshipStatus[]).includes(
            internship.status,
          )
        ) {
          throw new DomainException(
            'INVALID_STATE_TRANSITION',
            'Manual evaluation can only be created in PENDING_EVALUATION or EVALUATION status',
          );
        }

        const existingEval =
          await uow.employerEvaluations.findActiveByInternship(internship.id);
        const trimmedOverrideReason = input.overrideReason?.trim() ?? '';
        if (existingEval && trimmedOverrideReason.length < 10) {
          throw new DomainException(
            'VALIDATION_ERROR',
            'Override reason of at least 10 characters is required to supersede an existing evaluation',
          );
        }

        const grades = parseEvaluationGrades(input.grades);

        if (input.scannedSicilFisi) {
          const ext = path
            .extname(input.scannedSicilFisi.originalname)
            .slice(1)
            .toLowerCase();
          assertMimeType(input.scannedSicilFisi, [
            'application/pdf',
            'image/jpeg',
            'image/png',
          ]);
          if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
            throw new DomainException(
              'FILE_TYPE_NOT_ALLOWED',
              `File type .${ext} not allowed`,
            );
          }
          assertExtensionMatchesMimeType(
            input.scannedSicilFisi.originalname,
            input.scannedSicilFisi.mimetype,
          );
          const filename = `${randomUUID()}.${ext}`;
          scannedPath = await this.fileStorage.save(
            input.scannedSicilFisi.buffer,
            'sicil-fisi',
            filename,
          );
        }

        const now = this.dateProvider.now();

        if (existingEval) {
          await uow.employerEvaluations.supersede(
            existingEval.id,
            input.academicId,
            trimmedOverrideReason,
            now,
          );
        }

        const evaluation = new EmployerEvaluation(
          randomUUID(),
          internship.id,
          existingEval
            ? EvaluationMethod.MANUAL_OVERRIDE
            : EvaluationMethod.MANUAL,
          input.employerName.trim(),
          input.academicId,
          grades,
          input.comments?.trim() || null,
          scannedPath ?? existingEval?.scannedSicilFisiPath ?? null,
          now,
          now,
        );

        const saved = await uow.employerEvaluations.create(evaluation);

        if (existingEval) {
          await uow.auditLogs?.create({
            userId: input.academicId,
            userRole: UserRole.ACADEMIC,
            method: 'MANUAL_EVALUATION_OVERRIDE',
            path: `/api/v1/academic/evaluations/${internship.id}/manual-evaluation`,
            payload: {
              supersededEvaluationId: existingEval.id,
              newEvaluationId: saved.id,
              overrideReason: trimmedOverrideReason,
            },
            ipAddress: '127.0.0.1',
            statusCode: 200,
          });
        }

        await uow.employerTokens.consumeUnusedForInternship(
          internship.id,
          now,
          EmployerTokenType.EVALUATION,
        );

        if (internship.status === InternshipStatus.PENDING_EVALUATION) {
          internship.recordEmployerEvaluation(now, false);
          await uow.internships.update(internship);
          await uow.statusHistory.create(
            new InternshipStatusHistory(
              randomUUID(),
              internship.id,
              InternshipStatus.PENDING_EVALUATION,
              InternshipStatus.EVALUATION,
              'Komisyon tarafından manuel işveren değerlendirmesi girildi.',
              input.academicId,
              now,
            ),
          );
        }

        if (scannedPath && input.registerScannedDocument) {
          await uow.applicationDocuments.recordScannedSicilFisi?.({
            internshipId: internship.id,
            departmentId: internship.departmentId,
            filePath: scannedPath,
            originalFilename:
              input.scannedSicilFisi?.originalname || 'elden-teslim-sicil-fisi.pdf',
          });
        }

        return {
          id: saved.id,
          internshipId: saved.internshipId,
          method: saved.method,
          submittedAt: saved.submittedAt.toISOString(),
        };
      });
    } catch (error) {
      if (scannedPath) {
        await this.fileStorage.delete(scannedPath).catch(() => undefined);
      }
      throw error;
    }
  }
}
