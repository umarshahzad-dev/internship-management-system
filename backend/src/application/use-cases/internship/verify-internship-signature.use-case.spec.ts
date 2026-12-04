import { describe, it, expect, vi } from 'vitest';
import { VerifyInternshipSignatureUseCase } from './verify-internship-signature.use-case';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { Internship } from '../../../domain/entities/internship.entity';
import { User } from '../../../domain/entities/user.entity';
import { Email } from '../../../domain/value-objects/email.vo';
import { Role, UserRole } from '../../../domain/value-objects/role.vo';
import { Company } from '../../../domain/entities/company.entity';
import { Department } from '../../../domain/entities/department.entity';

describe('VerifyInternshipSignatureUseCase', () => {
  const mockInternshipRepo = { findById: vi.fn() };
  const mockUserRepo = { findById: vi.fn() };
  const mockCompanyRepo = { findById: vi.fn() };
  const mockDeptRepo = { findById: vi.fn() };

  const useCase = new VerifyInternshipSignatureUseCase(
    mockInternshipRepo as any,
    mockUserRepo as any,
    mockCompanyRepo as any,
    mockDeptRepo as any,
  );

  const dummyInternship = new Internship(
    '11111111-1111-1111-1111-111111111111',
    'dept-id',
    'student-id',
    'company-id',
    InternshipStatus.APPROVED_PENDING_SGK,
    new Date('2026-07-01T00:00:00.000Z'),
    new Date('2026-07-28T00:00:00.000Z'),
    {},
    false,
    new Date('2026-06-16T12:00:00.000Z'),
    'academic-id',
    new Date('2026-06-01T00:00:00.000Z'),
    new Date('2026-06-01T00:00:00.000Z'),
    '192.168.1.1',
    new Date('2026-06-15T10:00:00.000Z'),
    'academic-id',
    new Date('2026-06-16T12:00:00.000Z'),
    null,
    null,
    null,
  );

  const dummyStudent = new User(
    'student-id',
    'dept-id',
    new Email('student@example.com'),
    'hash',
    new Role(UserRole.STUDENT),
    'Ahmet',
    'Yılmaz',
    '20260001',
    null,
    true,
    null,
    new Date(),
    new Date(),
  );

  const dummyCompany = new Company(
    'company-id',
    'Anka Yazılım A.Ş.',
    '4200000001',
    'SGK-123',
    'TR123456789012345678901234',
    'Konya',
    'Tech',
    'Konya OSB',
    null,
    'Derya Koç',
    'derya@anka.example',
    '5551234',
    true,
    true,
    new Date(),
    new Date(),
  );

  const dummyDept = new Department(
    'dept-id',
    'Bilgisayar Mühendisliği',
    'Mühendislik ve Doğa Bilimleri Fakültesi',
    new Date(),
    new Date(),
    'Prof. Dr. Ahmet Yılmaz',
    'Bölüm Başkanı',
  );

  it('masks surname and omits IP, TC Kimlik, and IBAN', async () => {
    mockInternshipRepo.findById.mockResolvedValue(dummyInternship);
    mockUserRepo.findById.mockResolvedValue(dummyStudent);
    mockCompanyRepo.findById.mockResolvedValue(dummyCompany);
    mockDeptRepo.findById.mockResolvedValue(dummyDept);

    const result = await useCase.execute(dummyInternship.id);

    expect(result.valid).toBe(true);
    expect(result.university).toBe('Konya Teknik Üniversitesi');
    expect(result.student.name).toBe('A**** Y****');
    expect(result.student.number).toBe('2026**01');

    // Verify PII is completely excluded
    const rawJson = JSON.stringify(result);
    expect(rawJson).not.toContain('20260001');
    expect(rawJson).not.toContain('192.168.1.1'); // IP excluded
    expect(rawJson).not.toContain('4200000001'); // Tax/TC excluded
    expect(rawJson).not.toContain('TR123456789012345678901234'); // IBAN excluded
    expect(rawJson).not.toContain('APPROVED_PENDING_SGK'); // internal status excluded
  });

  it('returns valid=false for unapproved statuses like DRAFT or PENDING_COMMISSION', async () => {
    const draftInternship = new Internship(
      '22222222-2222-2222-2222-222222222222',
      'dept-id',
      'student-id',
      'company-id',
      InternshipStatus.PENDING_COMMISSION,
      new Date('2026-07-01'),
      new Date('2026-07-28'),
      {},
      false,
      null,
      null,
      new Date(),
      new Date(),
    );

    mockInternshipRepo.findById.mockResolvedValue(draftInternship);
    mockUserRepo.findById.mockResolvedValue(dummyStudent);
    mockCompanyRepo.findById.mockResolvedValue(dummyCompany);
    mockDeptRepo.findById.mockResolvedValue(dummyDept);

    const result = await useCase.execute(draftInternship.id);
    expect(result.valid).toBe(false);
  });

  it('throws 404 if internship is not found', async () => {
    mockInternshipRepo.findById.mockResolvedValue(null);

    await expect(useCase.execute('invalid-id')).rejects.toThrow('Internship record not found');
  });
});
