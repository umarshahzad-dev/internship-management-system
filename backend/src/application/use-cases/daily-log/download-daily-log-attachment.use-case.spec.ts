import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { DailyLog } from '../../../domain/entities/daily-log.entity';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { DownloadDailyLogAttachmentUseCase } from './download-daily-log-attachment.use-case';

const attachmentLog = () => new DailyLog(
  'log-1',
  'internship-1',
  new Date('2026-06-02T00:00:00.000Z'),
  'Existing content',
  new Date('2026-06-02T10:00:00.000Z'),
  new Date('2026-06-02T10:00:00.000Z'),
  false,
  null,
  'internship-1/log-1.pdf',
);

const internshipRecord = {
  id: 'internship-1',
  studentId: 'student-1',
  departmentId: 'department-1',
};

describe('DownloadDailyLogAttachmentUseCase', () => {
  it('loads the attachment for the owning student, same-department staff, and admin', async () => {
    const log = attachmentLog();
    const buffer = Buffer.from('pdf bytes');
    const repository = { findById: vi.fn().mockResolvedValue(log) };
    const internshipRepository = { findById: vi.fn().mockResolvedValue(internshipRecord) };
    const storage = { get: vi.fn().mockResolvedValue(buffer) };
    const useCase = new DownloadDailyLogAttachmentUseCase(
      repository as never,
      internshipRepository as never,
      storage as never,
    );

    await expect(useCase.execute({
      logId: 'log-1',
      currentUserId: 'student-1',
      currentUserRole: UserRole.STUDENT,
      currentUserDepartmentId: 'department-1',
    })).resolves.toEqual({ storageKey: log.attachmentStorageKey, logDate: log.logDate, buffer });

    await expect(useCase.execute({
      logId: 'log-1',
      currentUserId: 'academic-1',
      currentUserRole: UserRole.ACADEMIC,
      currentUserDepartmentId: 'department-1',
    })).resolves.toEqual({ storageKey: log.attachmentStorageKey, logDate: log.logDate, buffer });

    await expect(useCase.execute({
      logId: 'log-1',
      currentUserId: 'admin-1',
      currentUserRole: UserRole.ADMIN,
      currentUserDepartmentId: null,
    })).resolves.toEqual({ storageKey: log.attachmentStorageKey, logDate: log.logDate, buffer });

    expect(repository.findById).toHaveBeenCalledWith('log-1');
    expect(internshipRepository.findById).toHaveBeenCalledWith('internship-1');
    expect(storage.get).toHaveBeenCalledWith(log.attachmentStorageKey);
  });

  it('rejects other students and cross-department staff before reading storage', async () => {
    const repository = { findById: vi.fn().mockResolvedValue(attachmentLog()) };
    const internshipRepository = { findById: vi.fn().mockResolvedValue(internshipRecord) };
    const storage = { get: vi.fn() };
    const useCase = new DownloadDailyLogAttachmentUseCase(
      repository as never,
      internshipRepository as never,
      storage as never,
    );

    await expect(useCase.execute({
      logId: 'log-1',
      currentUserId: 'student-other',
      currentUserRole: UserRole.STUDENT,
      currentUserDepartmentId: 'department-1',
    })).rejects.toMatchObject({ code: 'FORBIDDEN' });

    await expect(useCase.execute({
      logId: 'log-1',
      currentUserId: 'academic-2',
      currentUserRole: UserRole.ACADEMIC,
      currentUserDepartmentId: 'department-2',
    })).rejects.toMatchObject({ code: 'FORBIDDEN' });

    await expect(useCase.execute({
      logId: 'log-1',
      currentUserId: 'staff-2',
      currentUserRole: UserRole.ADMINISTRATIVE,
      currentUserDepartmentId: null,
    })).rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(storage.get).not.toHaveBeenCalled();
  });

  it('keeps the existing not-found response for a missing log, attachment, or internship', async () => {
    for (const log of [null, new DailyLog(
      'log-1', 'internship-1', new Date('2026-06-02T00:00:00.000Z'), 'Existing content',
      new Date('2026-06-02T10:00:00.000Z'), new Date('2026-06-02T10:00:00.000Z'),
    )]) {
      const repository = { findById: vi.fn().mockResolvedValue(log) };
      const internshipRepository = { findById: vi.fn() };
      const storage = { get: vi.fn() };

      await expect(new DownloadDailyLogAttachmentUseCase(
        repository as never,
        internshipRepository as never,
        storage as never,
      ).execute({
        logId: 'log-1',
        currentUserId: 'student-1',
        currentUserRole: UserRole.STUDENT,
        currentUserDepartmentId: 'department-1',
      })).rejects.toMatchObject(new DomainException('NOT_FOUND', 'Ek dosya bulunamadı'));
      expect(storage.get).not.toHaveBeenCalled();
    }

    const storage = { get: vi.fn() };
    await expect(new DownloadDailyLogAttachmentUseCase(
      { findById: vi.fn().mockResolvedValue(attachmentLog()) } as never,
      { findById: vi.fn().mockResolvedValue(null) } as never,
      storage as never,
    ).execute({
      logId: 'log-1',
      currentUserId: 'student-1',
      currentUserRole: UserRole.STUDENT,
      currentUserDepartmentId: 'department-1',
    })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(storage.get).not.toHaveBeenCalled();
  });

  it('propagates storage errors unchanged', async () => {
    const error = new Error('storage unavailable');
    const storage = { get: vi.fn().mockRejectedValue(error) };
    const useCase = new DownloadDailyLogAttachmentUseCase(
      { findById: vi.fn().mockResolvedValue(attachmentLog()) } as never,
      { findById: vi.fn().mockResolvedValue(internshipRecord) } as never,
      storage as never,
    );

    await expect(useCase.execute({
      logId: 'log-1',
      currentUserId: 'student-1',
      currentUserRole: UserRole.STUDENT,
      currentUserDepartmentId: 'department-1',
    })).rejects.toBe(error);
  });
});
