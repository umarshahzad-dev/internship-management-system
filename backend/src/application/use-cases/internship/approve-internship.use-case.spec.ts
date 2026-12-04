import { describe, expect, it, vi } from 'vitest';
import { Internship } from '../../../domain/entities/internship.entity';
import { DocumentSource } from '../../../domain/enums/document-source.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { IUnitOfWork, IUnitOfWorkContext } from '../../ports/unit-of-work.port';
import { ApproveInternshipUseCase } from './approve-internship.use-case';

const now = new Date('2026-01-01T09:00:00.000Z');

function createInternship(isPaidInternship = true, status = InternshipStatus.PENDING_COMMISSION) {
  return new Internship(
    'internship-1',
    'department-1',
    'student-1',
    'company-1',
    status,
    new Date('2026-02-01'),
    new Date('2026-02-15'),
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
  documentTypes?: Array<{
    id: string;
    name: string;
    isRequired: boolean;
    source: DocumentSource;
  }>;
  acceptedDocuments?: Array<{ documentTypeId: string }>;
  adminStaff?: Array<{ id: string; email: string }>;
} = {}) {
  const internship = 'internship' in options ? options.internship : createInternship();
  const uowContext = {
    internships: {
      findByIdForUpdate: vi.fn().mockResolvedValue(internship),
      update: vi.fn(),
    },
    statusHistory: { create: vi.fn() },
    applicationDocuments: {
      findAcceptedDocumentTypeIds: vi
        .fn()
        .mockResolvedValue((options.acceptedDocuments ?? []).map((d) => d.documentTypeId)),
    },
    documentTypes: {
      findByDepartment: vi.fn().mockResolvedValue(options.documentTypes ?? []),
    },
    sgkTracking: {
      createIfNotExists: vi.fn().mockResolvedValue(undefined),
    },
    users: {
      findContactById: vi.fn().mockResolvedValue({
        id: 'student-1',
        firstName: 'Aylin',
        lastName: 'Yılmaz',
        email: 'student@ktun.edu.tr',
      }),
      findActiveContactsByDepartmentAndRole: vi.fn().mockResolvedValue(
        (options.adminStaff ?? [{ id: 'staff-1', email: 'staff@ktun.edu.tr' }]).map((staff) => ({
          id: staff.id,
          email: staff.email,
          firstName: 'Staff',
          lastName: 'User',
        })),
      ),
    },
    outbox: { enqueue: vi.fn().mockResolvedValue(undefined) },
  };
  const unitOfWork: IUnitOfWork = {
    runInTransaction: vi.fn(async (work) => work(uowContext as unknown as IUnitOfWorkContext)),
  };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };
  const useCase = new ApproveInternshipUseCase(unitOfWork, dateProvider as never);

  return { useCase, internship, uowContext, dateProvider };
}

describe('ApproveInternshipUseCase', () => {
  it('requires accepted external documents before approving an internship', async () => {
    const { useCase, internship, uowContext } = createUseCase({
      documentTypes: [
        {
          id: 'required-1',
          name: 'Kimlik',
          isRequired: true,
          source: DocumentSource.EXTERNAL_UPLOAD,
        },
      ],
      acceptedDocuments: [],
    });

    await expect(useCase.execute(internship!.id, 'academic-1', 'department-1'))
      .rejects.toMatchObject({ code: 'REQUIRED_DOCUMENTS_MISSING' });

    expect(uowContext.internships.update).not.toHaveBeenCalled();
    expect(uowContext.statusHistory.create).not.toHaveBeenCalled();
    expect(uowContext.sgkTracking.createIfNotExists).not.toHaveBeenCalled();
  });

  it('approves the internship, records history, queues idempotent SGK, and notifies department administrative staff', async () => {
    const { useCase, internship, uowContext } = createUseCase({
      documentTypes: [
        {
          id: 'required-1',
          name: 'Kimlik',
          isRequired: true,
          source: DocumentSource.EXTERNAL_UPLOAD,
        },
        {
          id: 'generated-1',
          name: 'Başvuru Formu',
          isRequired: true,
          source: DocumentSource.SYSTEM_GENERATED,
        },
      ],
      acceptedDocuments: [{ documentTypeId: 'required-1' }],
    });

    await useCase.execute(internship!.id, 'academic-1', 'department-1');

    expect(uowContext.internships.update).toHaveBeenCalledWith(internship);
    expect(internship!.status).toBe(InternshipStatus.APPROVED_PENDING_SGK);
    expect(internship!.approvedBy).toBe('academic-1');
    expect(internship!.approvedAt).toBe(now);
    expect(uowContext.statusHistory.create).toHaveBeenCalledWith(expect.objectContaining({
      internshipId: internship!.id,
      fromStatus: InternshipStatus.PENDING_COMMISSION,
      toStatus: InternshipStatus.APPROVED_PENDING_SGK,
      changedBy: 'academic-1',
      changedAt: now,
    }));
    expect(uowContext.sgkTracking.createIfNotExists).toHaveBeenCalledWith(expect.objectContaining({
      internshipId: internship!.id,
      status: SgkStatus.PENDING,
      createdAt: now,
      updatedAt: now,
    }));
    expect(uowContext.outbox.enqueue).toHaveBeenCalledWith(expect.objectContaining({
      recipientUserId: 'staff-1',
      recipientEmail: 'staff@ktun.edu.tr',
      subject: 'Yeni SGK İşlemi Bekleyen Staj',
      linkRoute: '/admin-dashboard',
    }));
  });

  it('rejects cross-department academic approval before checking documents or updating state', async () => {
    const { useCase, internship, uowContext } = createUseCase();

    await expect(useCase.execute(internship!.id, 'academic-2', 'department-2'))
      .rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(uowContext.documentTypes.findByDepartment).not.toHaveBeenCalled();
    expect(uowContext.internships.update).not.toHaveBeenCalled();
    expect(uowContext.statusHistory.create).not.toHaveBeenCalled();
    expect(uowContext.sgkTracking.createIfNotExists).not.toHaveBeenCalled();
  });

  it('exempts İşsizlik Fonu document when internship is unpaid (D6)', async () => {
    const { useCase, internship } = createUseCase({
      internship: createInternship(false),
      documentTypes: [
        {
          id: 'issizlik-1',
          name: 'İşsizlik Fonu Katkısı Dilekçesi',
          isRequired: true,
          source: DocumentSource.EXTERNAL_UPLOAD,
        },
      ],
      acceptedDocuments: [],
    });

    await useCase.execute(internship!.id, 'academic-1', 'department-1');
    expect(internship!.status).toBe(InternshipStatus.APPROVED_PENDING_SGK);
  });
});
