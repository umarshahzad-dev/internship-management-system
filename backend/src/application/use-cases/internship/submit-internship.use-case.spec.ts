import { afterEach, describe, expect, it, vi } from 'vitest';
import { Internship } from '../../../domain/entities/internship.entity';
import { DocumentSource } from '../../../domain/enums/document-source.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { IUnitOfWork, IUnitOfWorkContext } from '../../ports/unit-of-work.port';
import { SubmitInternshipUseCase } from './submit-internship.use-case';

const now = new Date('2026-01-01T09:00:00.000Z');

function createInternship(
  status: InternshipStatus,
  studentId = 'student-1',
  isPaidInternship = true,
  startDate = new Date('2026-03-02T00:00:00.000Z'),
  endDate = new Date('2026-03-31T00:00:00.000Z'),
) {
  return new Internship(
    'internship-1',
    'department-1',
    studentId,
    'company-1',
    status,
    startDate,
    endDate,
    {},
    false,
    null,
    null,
    now,
    now,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    false,
    null,
    null,
    null,
    null,
    isPaidInternship,
  );
}

function createUseCase(options: {
  internship?: Internship | null;
  requiredDocumentTypes?: Array<{
    id: string;
    name: string;
    isRequired: boolean;
    source: DocumentSource;
  }>;
  uploadedDocuments?: Array<{ documentTypeId: string }>;
  academics?: Array<{ email: string; isActive: boolean }>;
  minInternshipDays?: number;
  maxInternshipDays?: number;
} = {}) {
  const internship = 'internship' in options ? options.internship : createInternship(InternshipStatus.DRAFT);
  const activeAcademics = (
    options.academics ?? [{ email: 'commission@ktun.edu.tr', isActive: true }]
  )
    .filter((a) => a.isActive)
    .map((a, idx) => ({
      id: `academic-${idx}`,
      email: a.email,
      firstName: 'Commission',
      lastName: 'Member',
    }));

  const uowContext = {
    internships: {
      findByIdForUpdate: vi.fn().mockResolvedValue(internship),
      update: vi.fn(),
    },
    documentTypes: {
      findByDepartment: vi.fn().mockResolvedValue(options.requiredDocumentTypes ?? []),
    },
    applicationDocuments: {
      findUploadedDocumentTypeIds: vi
        .fn()
        .mockResolvedValue((options.uploadedDocuments ?? []).map((d) => d.documentTypeId)),
    },
    holidays: {
      findDatesByDepartment: vi.fn().mockResolvedValue([]),
    },
    departments: {
      findRulesById: vi.fn().mockResolvedValue({
        minInternshipDays: options.minInternshipDays ?? 20,
        maxInternshipDays: options.maxInternshipDays ?? 60,
      }),
    },
    statusHistory: {
      create: vi.fn(),
    },
    users: {
      findActiveContactsByDepartmentAndRole: vi.fn().mockResolvedValue(activeAcademics),
    },
    outbox: {
      enqueue: vi.fn().mockResolvedValue(undefined),
    },
  };

  const unitOfWork: IUnitOfWork = {
    runInTransaction: vi.fn(async (work) => work(uowContext as unknown as IUnitOfWorkContext)),
  };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };
  const logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() };

  const useCase = new SubmitInternshipUseCase(
    unitOfWork,
    dateProvider as never,
    logger as never,
  );

  return {
    useCase,
    internship,
    uowContext,
    unitOfWork,
    dateProvider,
    logger,
  };
}

describe('SubmitInternshipUseCase', () => {
  afterEach(() => vi.restoreAllMocks());

  it('rejects a different student before document access or writes', async () => {
    const { useCase, uowContext } = createUseCase();

    await expect(
      useCase.execute({ internshipId: 'internship-1', currentUserId: 'student-2' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(uowContext.internships.update).not.toHaveBeenCalled();
    expect(uowContext.documentTypes.findByDepartment).not.toHaveBeenCalled();
    expect(uowContext.statusHistory.create).not.toHaveBeenCalled();
  });

  it('requires each applicable required external upload before submitting to commission', async () => {
    const { useCase, uowContext } = createUseCase({
      requiredDocumentTypes: [
        {
          id: 'required-1',
          name: 'Kimlik',
          isRequired: true,
          source: DocumentSource.EXTERNAL_UPLOAD,
        },
      ],
    });

    await expect(
      useCase.execute({ internshipId: 'internship-1', currentUserId: 'student-1' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    expect(uowContext.applicationDocuments.findUploadedDocumentTypeIds).toHaveBeenCalledWith(
      'internship-1',
      ['required-1'],
    );
    expect(uowContext.internships.update).not.toHaveBeenCalled();
  });

  it('exempts İşsizlik Fonu document when internship is unpaid', async () => {
    const { useCase, internship, uowContext } = createUseCase({
      internship: createInternship(InternshipStatus.DRAFT, 'student-1', false),
      requiredDocumentTypes: [
        {
          id: 'required-issizlik',
          name: 'İşsizlik Fonu Katkısı Dilekçesi',
          isRequired: true,
          source: DocumentSource.EXTERNAL_UPLOAD,
        },
      ],
      uploadedDocuments: [],
    });

    await useCase.execute({ internshipId: internship!.id, currentUserId: 'student-1' });

    expect(internship!.status).toBe(InternshipStatus.PENDING_COMMISSION);
    expect(uowContext.statusHistory.create).toHaveBeenCalledOnce();
  });

  it.each([InternshipStatus.DRAFT, InternshipStatus.REVISION_REQUESTED])(
    'moves %s straight to PENDING_COMMISSION, validates working days, writes history, and enqueues outbox notifications for active commission academics',
    async (initialStatus) => {
      const { useCase, internship, uowContext } = createUseCase({
        internship: createInternship(initialStatus),
        academics: [
          { email: 'active@ktun.edu.tr', isActive: true },
          { email: 'inactive@ktun.edu.tr', isActive: false },
        ],
      });

      await useCase.execute({ internshipId: internship!.id, currentUserId: 'student-1' });

      expect(internship!.status).toBe(InternshipStatus.PENDING_COMMISSION);
      expect(uowContext.internships.update).toHaveBeenCalledWith(internship);
      expect(uowContext.statusHistory.create).toHaveBeenCalledWith(
        expect.objectContaining({
          internshipId: 'internship-1',
          fromStatus: initialStatus,
          toStatus: InternshipStatus.PENDING_COMMISSION,
          changedBy: 'student-1',
          changedAt: now,
        }),
      );
      expect(uowContext.users.findActiveContactsByDepartmentAndRole).toHaveBeenCalledWith(
        'department-1',
        UserRole.ACADEMIC,
      );
      expect(uowContext.outbox.enqueue).toHaveBeenCalledTimes(1);
      expect(uowContext.outbox.enqueue).toHaveBeenCalledWith(
        expect.objectContaining({
          recipientEmail: 'active@ktun.edu.tr',
          subject: 'Yeni Staj Başvurusu İnceleme Bekliyor',
        }),
      );
    },
  );

  it('rejects submission when calculated working days fall below department minimum', async () => {
    const { useCase, uowContext } = createUseCase({
      internship: createInternship(
        InternshipStatus.DRAFT,
        'student-1',
        true,
        new Date('2026-03-02T00:00:00.000Z'),
        new Date('2026-03-06T00:00:00.000Z'),
      ),
      minInternshipDays: 20,
    });

    await expect(
      useCase.execute({ internshipId: 'internship-1', currentUserId: 'student-1' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(uowContext.internships.update).not.toHaveBeenCalled();
  });

  it('blocks submission when internship is already ONGOING or COMPLETED', async () => {
    for (const status of [
      InternshipStatus.ONGOING,
      InternshipStatus.APPROVED_PENDING_SGK,
      InternshipStatus.COMPLETED,
    ]) {
      const { useCase, uowContext } = createUseCase({
        internship: createInternship(status),
      });
      await expect(
        useCase.execute({ internshipId: 'internship-1', currentUserId: 'student-1' }),
      ).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });
      expect(uowContext.internships.update).not.toHaveBeenCalled();
    }
  });

  it('logs a warning and still commits submission when department has no active academic', async () => {
    const { useCase, internship, logger, uowContext } = createUseCase({
      academics: [],
    });

    await expect(
      useCase.execute({ internshipId: internship!.id, currentUserId: 'student-1' }),
    ).resolves.toBeUndefined();
    expect(uowContext.outbox.enqueue).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalledOnce();
  });
});
