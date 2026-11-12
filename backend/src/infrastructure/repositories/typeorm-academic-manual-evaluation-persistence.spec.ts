import { describe, expect, it, vi } from 'vitest';
import { ApplicationDocumentStatus } from '../../domain/enums/application-document-status.enum';
import { EvaluationMethod } from '../../domain/enums/evaluation-method.enum';
import { ApplicationDocumentEntity } from '../database/entities/application-document.entity';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { DocumentTypeEntity } from '../database/entities/document-type.entity';
import { EmployerEvaluationEntity } from '../database/entities/employer-evaluation.entity';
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
  ...overrides,
});

describe('TypeOrmAcademicManualEvaluationPersistence', () => {
  it('creates the evaluation and accepted document in order when a scan is supplied', async () => {
    const documentType = { id: 'document-type-1' };
    const { persistence, dataSource, manager } = createAdapter((type) =>
      type === DocumentTypeEntity ? documentType : null,
    );

    await expect(persistence.save(input())).resolves.toEqual({
      id: 'evaluation-new',
      method: EvaluationMethod.MANUAL_OVERRIDE,
    });

    expect(dataSource.transaction).toHaveBeenCalledOnce();
    expect(manager.findOne).toHaveBeenNthCalledWith(1, EmployerEvaluationEntity, {
      where: { internshipId: 'internship-1' },
    });
    expect(manager.findOne).toHaveBeenNthCalledWith(2, DocumentTypeEntity, {
      where: { departmentId: 'department-1', name: 'Staj Sicil Fişi (Taranmış)' },
    });
    expect(manager.create).toHaveBeenCalledWith(
      EmployerEvaluationEntity,
      expect.objectContaining({
        internshipId: 'internship-1',
        method: EvaluationMethod.MANUAL_OVERRIDE,
        scannedSicilFisiPath: 'sicil-fisi/scan.pdf',
      }),
    );
    expect(manager.create).toHaveBeenCalledWith(
      ApplicationDocumentEntity,
      expect.objectContaining({
        internshipId: 'internship-1',
        documentTypeId: 'document-type-1',
        filePath: 'sicil-fisi/scan.pdf',
        originalFilename: 'elden-teslim-sicil-fisi.pdf',
        status: ApplicationDocumentStatus.ACCEPTED,
        versionNumber: 1,
      }),
    );
    expect(manager.save.mock.calls.map(([value]) => value.__entityType)).toEqual([
      EmployerEvaluationEntity,
      ApplicationDocumentEntity,
    ]);
  });

  it('creates the existing scanned document type before creating its document when missing', async () => {
    const { persistence, manager } = createAdapter();
    await persistence.save(input());

    expect(manager.create).toHaveBeenCalledWith(
      DocumentTypeEntity,
      expect.objectContaining({
        departmentId: 'department-1',
        name: 'Staj Sicil Fişi (Taranmış)',
        allowedFileTypes: ['pdf'],
        maxFileSize: 10,
        isRequired: false,
        displayOrder: 99,
      }),
    );
    expect(manager.save.mock.calls.map(([value]) => value.__entityType)).toEqual([
      EmployerEvaluationEntity,
      DocumentTypeEntity,
      ApplicationDocumentEntity,
    ]);
  });

  it('audits an overwrite and retains the previous scan when no replacement path is supplied', async () => {
    const previousEvaluation = {
      id: 'evaluation-1',
      internshipId: 'internship-1',
      method: EvaluationMethod.EMPLOYER,
      scannedSicilFisiPath: 'sicil-fisi/old.pdf',
    };
    const { persistence, manager } = createAdapter((type) =>
      type === EmployerEvaluationEntity ? previousEvaluation : null,
    );

    await expect(persistence.save(input({ scannedFilePath: null }))).resolves.toEqual({
      id: 'evaluation-1',
      method: EvaluationMethod.MANUAL_OVERRIDE,
    });
    expect(manager.create).toHaveBeenCalledWith(
      AuditLogEntity,
      expect.objectContaining({
        method: 'MANUAL_EVALUATION_OVERWRITE',
        payload: { previousEvaluation },
        path: '/api/v1/academic/evaluations/internship-1/manual-evaluation',
      }),
    );
    expect(previousEvaluation).toMatchObject({
      method: EvaluationMethod.MANUAL_OVERRIDE,
      scannedSicilFisiPath: 'sicil-fisi/old.pdf',
    });
    expect(manager.save.mock.calls.map(([value]) => value.__entityType)).toEqual([
      AuditLogEntity,
      undefined,
    ]);
  });
});
