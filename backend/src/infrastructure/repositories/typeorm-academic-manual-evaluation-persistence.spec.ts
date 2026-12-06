import { describe, expect, it, vi } from 'vitest';
import { IsNull } from 'typeorm';
import { ApplicationDocumentStatus } from '../../domain/enums/application-document-status.enum';
import { EvaluationMethod } from '../../domain/enums/evaluation-method.enum';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { ApplicationDocumentEntity } from '../database/entities/application-document.entity';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { DocumentTypeEntity } from '../database/entities/document-type.entity';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { TypeOrmAcademicManualEvaluationPersistence } from './typeorm-academic-manual-evaluation-persistence';

function createAdapter(findOne: (entityType: unknown) => unknown = () => null) {
  const manager = {
    findOne: vi.fn().mockImplementation(async (type) => findOne(type)),
    create: vi.fn().mockImplementation((type, value) => ({ ...value, __entityType: type })),
    save: vi.fn().mockImplementation(async (value) => {
      if (value.__entityType === EmployerEvaluationEntity) value.id ??= 'evaluation-new';
      if (value.__entityType === DocumentTypeEntity) value.id ??= 'document-type-new';
      return value;
    }),
    update: vi.fn().mockResolvedValue({ affected: 1 }),
  };
  const dataSource = {
    transaction: vi.fn().mockImplementation(async (callback) => callback(manager)),
  };
  return { persistence: new TypeOrmAcademicManualEvaluationPersistence(dataSource as never), dataSource, manager };
}

const input = (overrides: Record<string, unknown> = {}) => ({
  id: 'internship-1',
  departmentId: 'department-1',
  academicId: 'academic-1',
  employerName: 'Supervisor',
  grades: { attendance: { letter: 'A', score: 5 } },
  scannedFilePath: 'sicil-fisi/scan.pdf',
  submittedAt: new Date('2026-11-12T10:00:00.000Z'),
  overrideReason: null as string | null,
  ...overrides,
});

describe('TypeOrmAcademicManualEvaluationPersistence', () => {
  it('creates evaluation, accepted document, and transitions PENDING_EVALUATION -> EVALUATION in TX', async () => {
    const documentType = { id: 'document-type-1' };
    const internship = {
      id: 'internship-1',
      status: InternshipStatus.PENDING_EVALUATION,
    };
    const { persistence, dataSource, manager } = createAdapter((type) => {
      if (type === InternshipEntity) return internship;
      if (type === DocumentTypeEntity) return documentType;
      return null;
    });

    await expect(persistence.save(input())).resolves.toEqual({
      id: expect.any(String),
      method: EvaluationMethod.MANUAL_OVERRIDE,
    });

    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(manager.findOne).toHaveBeenCalledWith(EmployerEvaluationEntity, {
      where: { internshipId: 'internship-1', supersededAt: IsNull() },
    });
    expect(internship.status).toBe(InternshipStatus.EVALUATION);
    expect(manager.create).toHaveBeenCalledWith(
      ApplicationDocumentEntity,
      expect.objectContaining({
        internshipId: 'internship-1',
        documentTypeId: 'document-type-1',
        filePath: 'sicil-fisi/scan.pdf',
        status: ApplicationDocumentStatus.ACCEPTED,
      }),
    );
    expect(manager.save.mock.calls.map(([value]) => value.__entityType ?? 'internship')).toEqual([
      EmployerEvaluationEntity,
      'internship',
      InternshipStatusHistoryEntity,
      ApplicationDocumentEntity,
    ]);
  });

  it('requires overrideReason >= 10 chars and supersedes prior row cleanly instead of overwriting in place', async () => {
    const previousEvaluation = {
      id: 'evaluation-1',
      internshipId: 'internship-1',
      method: EvaluationMethod.DIGITAL,
      scannedSicilFisiPath: 'sicil-fisi/old.pdf',
      supersededAt: null as Date | null,
    };
    const internship = {
      id: 'internship-1',
      status: InternshipStatus.EVALUATION,
    };

    const missingReason = createAdapter((type) => {
      if (type === InternshipEntity) return internship;
      if (type === EmployerEvaluationEntity) return previousEvaluation;
      return null;
    });
    await expect(
      missingReason.persistence.save(input({ scannedFilePath: null, overrideReason: 'short' })),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    const { persistence, manager } = createAdapter((type) => {
      if (type === InternshipEntity) return internship;
      if (type === EmployerEvaluationEntity) return previousEvaluation;
      return null;
    });

    const result = await persistence.save(
      input({
        scannedFilePath: null,
        overrideReason: 'Komisyon düzeltmesi ile güncellendi.',
      }),
    );

    expect(result).toEqual({
      id: expect.any(String),
      method: EvaluationMethod.MANUAL_OVERRIDE,
    });
    expect(previousEvaluation).toMatchObject({
      method: EvaluationMethod.DIGITAL,
      supersededAt: new Date('2026-11-12T10:00:00.000Z'),
      supersededBy: 'academic-1',
      supersededReason: 'Komisyon düzeltmesi ile güncellendi.',
    });
    expect(manager.create).toHaveBeenCalledWith(
      EmployerEvaluationEntity,
      expect.objectContaining({
        scannedSicilFisiPath: 'sicil-fisi/old.pdf',
        supersededAt: null,
      }),
    );
    expect(manager.create).toHaveBeenCalledWith(
      AuditLogEntity,
      expect.objectContaining({
        method: 'MANUAL_EVALUATION_OVERRIDE',
        payload: {
          supersededEvaluationId: 'evaluation-1',
          newEvaluationId: expect.any(String),
          overrideReason: 'Komisyon düzeltmesi ile güncellendi.',
        },
      }),
    );
  });
});
