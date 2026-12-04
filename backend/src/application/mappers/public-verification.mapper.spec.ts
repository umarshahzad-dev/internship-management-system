import { describe, it, expect } from 'vitest';
import { PublicVerificationMapper } from './public-verification.mapper';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

describe('PublicVerificationMapper', () => {
  it('strips tcKimlik, iban, ipAddress, fullSurname from output', () => {
    const sensitiveFixture = {
      internship: {
        id: '11111111-1111-1111-1111-111111111111',
        departmentId: 'dept-uuid',
        studentId: 'student-uuid',
        companyId: 'company-uuid',
        status: InternshipStatus.APPROVED_PENDING_SGK,
        startDate: new Date('2026-07-01T00:00:00.000Z'),
        endDate: new Date('2026-07-28T00:00:00.000Z'),
        employerApprovalIp: '192.168.1.100',
        employerApprovalTimestamp: new Date('2026-06-15T10:00:00.000Z'),
        commissionApprovalTimestamp: new Date('2026-06-16T12:00:00.000Z'),
        academicFinalizedAt: new Date('2026-06-17T14:00:00.000Z'),
        createdAt: new Date('2026-06-01T00:00:00.000Z'),
      },
      student: {
        id: 'student-uuid',
        firstName: 'Mehmet',
        lastName: 'Demircioglu',
        tcKimlik: '12345678901',
        studentNumber: '20260042',
      },
      company: {
        name: 'Tech Solutions Inc.',
        iban: 'TR330006100511123456789001',
        taxNumber: '9876543210',
      },
      department: {
        name: 'Bilgisayar Mühendisliği',
        facultyName: 'Mühendislik ve Doğa Bilimleri Fakültesi',
      },
    };

    const result = PublicVerificationMapper.toResponse(sensitiveFixture);

    expect(result.valid).toBe(true);
    expect(result.university).toBe('Konya Teknik Üniversitesi');
    expect(result.student.name).toBe('M**** D****');
    expect(result.student.number).toBe('2026**42');
    expect(result.internship.company).toBe('Tech Solutions Inc.');

    const jsonString = JSON.stringify(result);
    expect(jsonString).not.toContain('20260042');
    expect(jsonString).not.toContain('12345678901');
    expect(jsonString).not.toContain('TR330006100511123456789001');
    expect(jsonString).not.toContain('192.168.1.100');
    expect(jsonString).not.toContain('Demircioglu');
    expect((result as any).tcKimlik).toBeUndefined();
    expect((result.student as any).tcKimlik).toBeUndefined();
    expect((result as any).iban).toBeUndefined();
    expect((result.internship as any).iban).toBeUndefined();
    expect((result.audit as any).ipAddress).toBeUndefined();
    expect(result.student.name).not.toContain('Demircioglu');
  });

  it('preserves the existing validity result for every internship status', () => {
    const validStatuses = [
      InternshipStatus.APPROVED,
      InternshipStatus.APPROVED_PENDING_SGK,
      InternshipStatus.ONGOING,
      InternshipStatus.EVALUATION,
      InternshipStatus.PENDING_EVALUATION,
      InternshipStatus.GRADED,
      InternshipStatus.COMPLETED,
    ];
    const statuses = Object.values(InternshipStatus);

    const results = statuses.map((status) => ({
      status,
      result: PublicVerificationMapper.toResponse({
        internship: {
          id: 'internship-id',
          studentId: 'student-id',
          companyId: 'company-id',
          departmentId: 'department-id',
          status,
          startDate: new Date('2026-07-01T00:00:00.000Z'),
          endDate: new Date('2026-07-28T00:00:00.000Z'),
        },
        student: { id: 'student-id', firstName: 'Ahmet', lastName: 'Yılmaz' },
        company: { name: 'Company' },
      }),
    }));

    for (const { status, result } of results) {
      expect(result.valid).toBe(validStatuses.includes(status));
    }
  });
});
