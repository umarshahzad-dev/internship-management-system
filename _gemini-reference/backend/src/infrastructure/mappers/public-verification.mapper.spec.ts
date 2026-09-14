import { describe, it, expect } from 'vitest';
import { PublicVerificationMapper } from './public-verification.mapper';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

describe('PublicVerificationMapper', () => {
  it('strips tcKimlik, iban, ipAddress, fullSurname from output', () => {
    // Fixture containing all four sensitive fields
    const sensitiveFixture = {
      internship: {
        id: '11111111-1111-1111-1111-111111111111',
        departmentId: 'dept-uuid',
        studentId: 'student-uuid',
        companyId: 'company-uuid',
        status: InternshipStatus.APPROVED_PENDING_SGK,
        startDate: new Date('2026-07-01T00:00:00.000Z'),
        endDate: new Date('2026-07-28T00:00:00.000Z'),
        employerApprovalIp: '192.168.1.100', // (1) ipAddress
        employerApprovalTimestamp: new Date('2026-06-15T10:00:00.000Z'),
        commissionApprovalTimestamp: new Date('2026-06-16T12:00:00.000Z'),
        academicFinalizedAt: new Date('2026-06-17T14:00:00.000Z'),
        createdAt: new Date('2026-06-01T00:00:00.000Z'),
      },
      student: {
        id: 'student-uuid',
        firstName: 'Mehmet',
        lastName: 'Demircioglu', // (2) fullSurname
        tcKimlik: '12345678901', // (3) tcKimlik
        studentNumber: '20260042',
      },
      company: {
        name: 'Tech Solutions Inc.',
        iban: 'TR330006100511123456789001', // (4) iban
        taxNumber: '9876543210',
      },
      department: {
        name: 'Bilgisayar Mühendisliği',
        facultyName: 'Mühendislik ve Doğa Bilimleri Fakültesi',
      },
    };

    const result = PublicVerificationMapper.toResponse(sensitiveFixture);

    // Assert safe public fields
    expect(result.valid).toBe(true);
    expect(result.university).toBe('Konya Teknik Üniversitesi');
    expect(result.student.name).toBe('M**** D****');
    expect(result.student.number).toBe('20260042');
    expect(result.internship.company).toBe('Tech Solutions Inc.');

    // Assert that the output stringified JSON does NOT contain any of the 4 sensitive data items
    const jsonString = JSON.stringify(result);
    expect(jsonString).not.toContain('12345678901'); // tcKimlik stripped
    expect(jsonString).not.toContain('TR330006100511123456789001'); // iban stripped
    expect(jsonString).not.toContain('192.168.1.100'); // ipAddress stripped
    expect(jsonString).not.toContain('Demircioglu'); // fullSurname stripped

    // Also assert on properties directly
    expect((result as any).tcKimlik).toBeUndefined();
    expect((result.student as any).tcKimlik).toBeUndefined();
    expect((result as any).iban).toBeUndefined();
    expect((result.internship as any).iban).toBeUndefined();
    expect((result.audit as any).ipAddress).toBeUndefined();
    expect(result.student.name).not.toContain('Demircioglu');
  });
});
