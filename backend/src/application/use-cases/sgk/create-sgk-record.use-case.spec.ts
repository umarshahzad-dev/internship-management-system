import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { SgkTracking } from '../../../domain/entities/sgk-tracking.entity';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { CreateSgkRecordUseCase } from './create-sgk-record.use-case';

const createUseCase = (options: {
  internship?: { id: string; departmentId: string } | null;
  existing?: { id: string; internshipId: string; status: SgkStatus; documentPath: string | null } | null;
} = {}) => {
  const internship = 'internship' in options
    ? options.internship
    : { id: 'internship-1', departmentId: 'department-1' };
  const existing = 'existing' in options ? options.existing : null;
  const internshipRepository = { findById: vi.fn().mockResolvedValue(internship) };
  const trackingRepository = {
    findByInternship: vi.fn().mockResolvedValue(existing),
    create: vi.fn(async (tracking: SgkTracking) => tracking),
  };
  const now = new Date('2026-11-12T10:30:00.000Z');
  const dateProvider = { now: vi.fn(() => now) };
  return {
    useCase: new CreateSgkRecordUseCase(
      trackingRepository as never,
      internshipRepository as never,
      dateProvider,
    ),
    internshipRepository,
    trackingRepository,
    dateProvider,
    now,
  };
};

describe('CreateSgkRecordUseCase', () => {
  it('checks department ownership and creates a pending record with one timestamp', async () => {
    const { useCase, internshipRepository, trackingRepository, dateProvider, now } = createUseCase();

    const result = await useCase.execute({
      internshipId: 'internship-1',
      userId: 'admin-1',
      departmentId: 'department-1',
    });

    expect(internshipRepository.findById).toHaveBeenCalledWith('internship-1');
    expect(trackingRepository.findByInternship).toHaveBeenCalledWith('internship-1');
    expect(trackingRepository.create).toHaveBeenCalledOnce();
    const created = trackingRepository.create.mock.calls[0][0];
    expect(created.id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(created.internshipId).toBe('internship-1');
    expect(created.status).toBe(SgkStatus.PENDING);
    expect(created.documentPath).toBeNull();
    expect(created.createdAt).toBe(now);
    expect(created.updatedAt).toBe(now);
    expect(result).toEqual({
      id: created.id,
      internshipId: 'internship-1',
      status: SgkStatus.PENDING,
      documentPath: null,
    });
    expect(dateProvider.now).toHaveBeenCalledOnce();
  });

  it('returns an existing record without creating, checking time, or changing state', async () => {
    const existing = {
      id: 'sgk-1',
      internshipId: 'internship-1',
      status: SgkStatus.ACTIVE,
      documentPath: 'stored/sgk.pdf',
    };
    const { useCase, trackingRepository, dateProvider } = createUseCase({ existing });

    await expect(useCase.execute({
      internshipId: 'internship-1', userId: 'admin-1', departmentId: 'department-1',
    })).resolves.toEqual(existing);
    expect(trackingRepository.create).not.toHaveBeenCalled();
    expect(dateProvider.now).not.toHaveBeenCalled();
  });

  it('preserves missing-internship behavior without tracking reads', async () => {
    const { useCase, trackingRepository, dateProvider } = createUseCase({ internship: null });

    await expect(useCase.execute({
      internshipId: 'missing', userId: 'admin-1', departmentId: 'department-1',
    })).rejects.toMatchObject(new DomainException('NOT_FOUND', 'Internship not found', 404));
    expect(trackingRepository.findByInternship).not.toHaveBeenCalled();
    expect(trackingRepository.create).not.toHaveBeenCalled();
    expect(dateProvider.now).not.toHaveBeenCalled();
  });

  it('preserves cross-department denial before tracking access', async () => {
    const { useCase, trackingRepository, dateProvider } = createUseCase({
      internship: { id: 'internship-1', departmentId: 'department-2' },
    });

    await expect(useCase.execute({
      internshipId: 'internship-1', userId: 'admin-1', departmentId: 'department-1',
    })).rejects.toMatchObject(new DomainException(
      'FORBIDDEN', 'User cannot manage SGK for other departments', 403,
    ));
    expect(trackingRepository.findByInternship).not.toHaveBeenCalled();
    expect(trackingRepository.create).not.toHaveBeenCalled();
    expect(dateProvider.now).not.toHaveBeenCalled();
  });
});
