import { describe, expect, it, vi } from 'vitest';
import { SgkTracking } from '../../../domain/entities/sgk-tracking.entity';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { ListSgkRecordsUseCase } from './list-sgk-records.use-case';

const record = () => new SgkTracking(
  'sgk-1',
  'internship-1',
  SgkStatus.PENDING,
  'documents/sgk.pdf',
  new Date('2026-01-01T00:00:00.000Z'),
  new Date('2026-01-02T00:00:00.000Z'),
);

describe('ListSgkRecordsUseCase', () => {
  it('uses the department projection and preserves its output fields', async () => {
    const projectedRecord = record();
    const repository = {
      findAllByDepartmentWithProjection: vi.fn().mockResolvedValue([{
        record: projectedRecord,
        studentId: 'student-1',
        studentName: 'Ada Student',
        studentNumber: '12345',
        tcKimlik: 'masked-id',
        companyName: 'Example Ltd',
        taxNumber: 'tax-1',
        sgkNumber: 'sgk-number-1',
        city: 'Konya',
        startDate: '2026-06-01',
        endDate: '2026-06-30',
        internshipStatus: 'APPROVED_PENDING_SGK',
      }]),
      findAllByDepartment: vi.fn(),
    };

    await expect(new ListSgkRecordsUseCase(repository as never).execute('department-1'))
      .resolves.toEqual([{
        id: 'sgk-1',
        internshipId: 'internship-1',
        studentId: 'student-1',
        status: SgkStatus.PENDING,
        documentPath: 'documents/sgk.pdf',
        studentName: 'Ada Student',
        studentNumber: '12345',
        tcKimlik: 'masked-id',
        companyName: 'Example Ltd',
        taxNumber: 'tax-1',
        sgkNumber: 'sgk-number-1',
        city: 'Konya',
        startDate: '2026-06-01',
        endDate: '2026-06-30',
        internshipStatus: 'APPROVED_PENDING_SGK',
      }]);
    expect(repository.findAllByDepartmentWithProjection).toHaveBeenCalledWith('department-1');
    expect(repository.findAllByDepartment).not.toHaveBeenCalled();
  });

  it('falls back to plain records and preserves null student id and undefined projection fields', async () => {
    const repository = {
      findAllByDepartmentWithProjection: undefined,
      findAllByDepartment: vi.fn().mockResolvedValue([record()]),
    };

    await expect(new ListSgkRecordsUseCase(repository as never).execute('department-2'))
      .resolves.toEqual([{
        id: 'sgk-1',
        internshipId: 'internship-1',
        studentId: null,
        status: SgkStatus.PENDING,
        documentPath: 'documents/sgk.pdf',
        studentName: undefined,
        studentNumber: undefined,
        tcKimlik: undefined,
        companyName: undefined,
        taxNumber: undefined,
        sgkNumber: undefined,
        city: undefined,
        startDate: undefined,
        endDate: undefined,
        internshipStatus: undefined,
      }]);
    expect(repository.findAllByDepartment).toHaveBeenCalledWith('department-2');
  });
});
