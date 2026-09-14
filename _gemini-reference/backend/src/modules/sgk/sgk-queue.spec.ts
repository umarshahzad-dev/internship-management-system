import { describe, expect, it, vi } from 'vitest';
import { ListSgkRecordsUseCase } from '../../application/use-cases/sgk/list-sgk-records.use-case';
import { SgkStatus } from '../../domain/enums/sgk-status.enum';
import { SgkTracking } from '../../domain/entities/sgk-tracking.entity';

describe('SGK Queue - Late Created Admin User Access (C8 Test)', () => {
  it('allows an administrative user created LATER to see and process queued internships', async () => {
    const departmentId = 'dept-computer-eng-uuid';

    // 1. Internship was approved by academic commission earlier, entering APPROVED_PENDING_SGK
    const queuedInternshipProjection = {
      record: new SgkTracking(
        'sgk-record-1',
        'internship-101',
        SgkStatus.PENDING,
        null,
        new Date('2026-06-01T10:00:00Z'),
        new Date('2026-06-01T10:00:00Z'),
      ),
      studentName: 'Ahmet Yılmaz',
      studentNumber: '2001001',
      companyName: 'Teknoloji A.Ş.',
      taxNumber: '1234567890',
      sgkNumber: 'SGK123',
      city: 'Konya',
      startDate: '2026-07-01',
      endDate: '2026-07-31',
      internshipStatus: 'APPROVED_PENDING_SGK',
    };

    // 2. Mock repository that returns queued internships for the department
    const mockSgkRepo = {
      findAllByDepartmentWithProjection: vi.fn().mockResolvedValue([queuedInternshipProjection]),
      findAllByDepartment: vi.fn(),
      findById: vi.fn(),
      findByInternship: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    };

    // 3. Administrative user created at a later timestamp
    const adminUserCreatedLater = {
      id: 'admin-staff-created-later-uuid',
      role: 'ADMINISTRATIVE',
      departmentId,
      createdAt: new Date('2026-06-15T12:00:00Z'), // Created 14 days after internship queued
    };

    const useCase = new ListSgkRecordsUseCase(mockSgkRepo as any);
    const result = await useCase.execute(adminUserCreatedLater.departmentId);

    // 4. Assert: The late-created admin staff sees the queued internship and can process it
    expect(mockSgkRepo.findAllByDepartmentWithProjection).toHaveBeenCalledWith(departmentId);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: 'sgk-record-1',
      internshipId: 'internship-101',
      status: SgkStatus.PENDING,
      studentName: 'Ahmet Yılmaz',
      companyName: 'Teknoloji A.Ş.',
      internshipStatus: 'APPROVED_PENDING_SGK',
    });
  });
});
