import { describe, expect, it, vi } from 'vitest';
import { ListInternshipsUseCase } from './list-internships.use-case';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { DomainException } from '../../../common/exceptions/domain.exception';

describe('ListInternshipsUseCase', () => {
  it('projects student and company display metadata for academic lists', async () => {
    const internshipRepository = {
      findAllByDepartment: vi.fn().mockResolvedValue([
        {
          id: 'internship-1', departmentId: 'department-1', studentId: 'student-1', companyId: 'company-1',
          status: InternshipStatus.PENDING_COMMISSION, startDate: new Date('2026-07-01'), endDate: new Date('2026-07-28'),
          locked: false, approvedAt: null, employerApprovalIp: null, employerApprovalTimestamp: null,
          commissionApprovalUserId: null, commissionApprovalTimestamp: null, employerLogsApprovedAt: null,
        },
      ]),
    };
    const userRepository = { findById: vi.fn().mockResolvedValue({ firstName: 'Ayşe', lastName: 'Yılmaz', studentNumber: '20260001' }) };
    const companyRepository = { findById: vi.fn().mockResolvedValue({ name: 'Anka Yazılım' }) };

    const result = await new ListInternshipsUseCase(
      internshipRepository as never,
      userRepository as never,
      companyRepository as never,
    ).execute({ role: 'ACADEMIC', userId: 'academic-1', departmentId: 'department-1' });

    expect(result[0]).toMatchObject({ studentName: 'Ayşe Yılmaz', studentNumber: '20260001', companyName: 'Anka Yazılım' });
  });

  it('uses repository projections for student lists and preserves the selected metadata', async () => {
    const row = {
      id: 'internship-1', departmentId: 'department-1', studentId: 'student-1', companyId: 'company-1',
      status: InternshipStatus.PENDING_EMPLOYER, startDate: new Date('2026-07-01T00:00:00.000Z'),
      endDate: new Date('2026-07-28T00:00:00.000Z'), locked: false, approvedAt: null,
      employerApprovalIp: null, employerApprovalTimestamp: null, commissionApprovalUserId: null,
      commissionApprovalTimestamp: null, employerLogsApprovedAt: null,
    };
    const internshipRepository = {
      findAllWithProjection: vi.fn().mockResolvedValue([{
        internship: row, studentName: 'Ayşe Yılmaz', studentNumber: '20260001', companyName: 'Anka Yazılım',
      }]),
      findAllByStudent: vi.fn(),
    };
    const userRepository = { findById: vi.fn() };
    const companyRepository = { findById: vi.fn() };

    const result = await new ListInternshipsUseCase(
      internshipRepository as never, userRepository as never, companyRepository as never,
    ).execute({ role: 'STUDENT', userId: 'student-1' });

    expect(internshipRepository.findAllWithProjection).toHaveBeenCalledWith({ studentId: 'student-1' });
    expect(internshipRepository.findAllByStudent).not.toHaveBeenCalled();
    expect(userRepository.findById).not.toHaveBeenCalled();
    expect(companyRepository.findById).not.toHaveBeenCalled();
    expect(result[0]).toMatchObject({ studentName: 'Ayşe Yılmaz', studentNumber: '20260001', companyName: 'Anka Yazılım' });
  });

  it('preserves missing-department and unsupported-role errors before repository reads', async () => {
    const internshipRepository = { findAllByDepartment: vi.fn(), findAllByStudent: vi.fn() };
    const useCase = new ListInternshipsUseCase(internshipRepository as never);

    await expect(useCase.execute({ role: 'ACADEMIC', userId: 'academic-1' }))
      .rejects.toThrow('Department ID is required for non-student list');
    await expect(useCase.execute({ role: 'ADMIN', userId: 'admin-1' }))
      .rejects.toMatchObject(new DomainException('FORBIDDEN', 'Insufficient permissions', 403));
    expect(internshipRepository.findAllByDepartment).not.toHaveBeenCalled();
    expect(internshipRepository.findAllByStudent).not.toHaveBeenCalled();
  });
});
