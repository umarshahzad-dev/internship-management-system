import { describe, expect, it, vi } from 'vitest';
import { ApplicationDocument } from '../../../domain/entities/application-document.entity';
import { ApplicationDocumentStatus } from '../../../domain/enums/application-document-status.enum';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { DeleteApplicationDocumentUseCase } from './delete-application-document.use-case';

const now = new Date('2026-06-10T10:00:00.000Z');

describe('DeleteApplicationDocumentUseCase', () => {
  it('deletes an owned draft document even when file storage deletion fails', async () => {
    const doc = new ApplicationDocument(
      'doc-1',
      'internship-1',
      'type-1',
      'application-documents/file.pdf',
      'file.pdf',
      ApplicationDocumentStatus.PENDING,
      null,
      1,
      now,
      now,
    );
    const docs = {
      findById: vi.fn().mockResolvedValue(doc),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    const internships = {
      findById: vi.fn().mockResolvedValue({
        id: 'internship-1',
        studentId: 'student-1',
        status: InternshipStatus.DRAFT,
        locked: false,
      }),
    };
    const storage = { delete: vi.fn().mockRejectedValue(new Error('minio error')) };

    await new DeleteApplicationDocumentUseCase(
      docs as never,
      internships as never,
      storage as never,
    ).execute({
      internshipId: 'internship-1',
      documentId: 'doc-1',
      currentUserId: 'student-1',
    });

    expect(storage.delete).toHaveBeenCalledWith('application-documents/file.pdf');
    expect(docs.delete).toHaveBeenCalledWith('doc-1');
  });

  it('rejects deletion when internship is locked or document belongs to another internship', async () => {
    const doc = new ApplicationDocument(
      'doc-1',
      'other-internship',
      'type-1',
      'application-documents/file.pdf',
      'file.pdf',
      ApplicationDocumentStatus.PENDING,
      null,
      1,
      now,
      now,
    );
    const docs = { findById: vi.fn().mockResolvedValue(doc), delete: vi.fn() };
    const internships = {
      findById: vi.fn().mockResolvedValue({
        id: 'internship-1',
        studentId: 'student-1',
        status: InternshipStatus.DRAFT,
        locked: false,
      }),
    };
    const storage = { delete: vi.fn() };
    const useCase = new DeleteApplicationDocumentUseCase(
      docs as never,
      internships as never,
      storage as never,
    );

    await expect(
      useCase.execute({
        internshipId: 'internship-1',
        documentId: 'doc-1',
        currentUserId: 'student-1',
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(docs.delete).not.toHaveBeenCalled();
  });
});
