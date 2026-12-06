import { describe, expect, it, vi } from 'vitest';
import { IConfigProvider } from '../../ports/config-provider.port';
import { IDepartmentRepository } from '../../ports/department.repository.port';
import { IFileStorage } from '../../ports/file-storage.port';
import { ILocalFileReader } from '../../ports/local-file-reader.port';
import { ICompanyRepository } from '../../ports/company.repository.port';
import { IInternshipRepository } from '../../ports/internship.repository.port';
import { IPdfCompiler } from '../../ports/pdf-compiler.port';
import { IQrCodeGenerator } from '../../ports/qr-code-generator.port';
import { IUserRepository } from '../../ports/user.repository.port';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { GenerateApplicationFormUseCase } from './generate-application-form.use-case';

describe('GenerateApplicationFormUseCase photo reading', () => {
  function createHarness(
    fileStorage?: IFileStorage,
    overrides: {
      internship?: Record<string, unknown>;
      student?: Record<string, unknown>;
      company?: Record<string, unknown>;
      department?: Record<string, unknown> | null;
      academicYear?: string | null;
    } = {},
  ) {
    const photo = Buffer.from('profile-photo');
    const internship = {
      id: 'internship-1',
      studentId: 'student-1',
      companyId: 'company-1',
      departmentId: 'department-1',
      status: InternshipStatus.PENDING_COMMISSION,
      startDate: new Date('2026-07-01T00:00:00.000Z'),
      endDate: new Date('2026-07-28T00:00:00.000Z'),
      createdAt: new Date('2026-06-01T00:00:00.000Z'),
      ...overrides.internship,
    };
    const student = {
      id: 'student-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      tcKimlik: '11111111110',
      studentNumber: '20260001',
      email: { toValue: () => 'ada@example.edu' },
      profilePhotoPath: '/uploads/student/photo.png',
      departmentId: 'department-1',
      ...overrides.student,
    };
    const company = {
      id: 'company-1',
      name: 'Company',
      taxNumber: '1234567890',
      contactPerson: 'Grace Hopper',
      ...overrides.company,
    };
    const department =
      overrides.department === undefined
        ? { id: 'department-1', name: 'Department' }
        : overrides.department;
    const internshipRepository = { findById: vi.fn().mockResolvedValue(internship) };
    const userRepository = { findById: vi.fn().mockResolvedValue(student) };
    const companyRepository = { findById: vi.fn().mockResolvedValue(company) };
    const departmentRepository = { findById: vi.fn().mockResolvedValue(department) };
    const pdfCompiler = { compile: vi.fn().mockResolvedValue(Buffer.from('pdf')) };
    const config = {
      get: vi.fn(async (key: string) =>
        key === 'ACADEMIC_YEAR'
          ? (overrides.academicYear === undefined ? '2026-2027' : overrides.academicYear)
          : 'http://localhost:5183',
      ),
    };
    const qrCodeService = { generateBase64: vi.fn().mockResolvedValue('qr-base64') };
    const localFileReader = { read: vi.fn().mockResolvedValue(photo) };
    const useCase = new GenerateApplicationFormUseCase(
      internshipRepository as unknown as IInternshipRepository,
      userRepository as unknown as IUserRepository,
      companyRepository as unknown as ICompanyRepository,
      departmentRepository as unknown as IDepartmentRepository,
      pdfCompiler as unknown as IPdfCompiler,
      config as unknown as IConfigProvider,
      qrCodeService as unknown as IQrCodeGenerator,
      localFileReader as unknown as ILocalFileReader,
      fileStorage,
    );

    return { useCase, photo, pdfCompiler, localFileReader };
  }

  it('reads the local photo when no file storage adapter is supplied', async () => {
    const { useCase, photo, pdfCompiler, localFileReader } = createHarness();

    await useCase.execute('internship-1', 'student-1', 'STUDENT');

    expect(localFileReader.read).toHaveBeenCalledWith('/uploads/student/photo.png');
    const payload = pdfCompiler.compile.mock.calls[0][1];
    expect(payload.photoBase64).toBe(photo.toString('base64'));
  });

  it('keeps using file storage when present and maps its errors to a null photo', async () => {
    const fileStorage = { get: vi.fn().mockRejectedValue(new Error('storage error')) };
    const { useCase, pdfCompiler, localFileReader } = createHarness(fileStorage as unknown as IFileStorage);

    await useCase.execute('internship-1', 'student-1', 'STUDENT');

    expect(fileStorage.get).toHaveBeenCalledWith('/uploads/student/photo.png');
    expect(localFileReader.read).not.toHaveBeenCalled();
    expect(pdfCompiler.compile.mock.calls[0][1].photoBase64).toBeNull();
  });

  it('rejects missing tcKimlik, studentNumber, supervisor, or zero working days before compiling', async () => {
    const missingTc = createHarness(undefined, { student: { tcKimlik: null } });
    await expect(missingTc.useCase.execute('internship-1', 'student-1', 'STUDENT')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(missingTc.pdfCompiler.compile).not.toHaveBeenCalled();

    const missingNumber = createHarness(undefined, { student: { studentNumber: null } });
    await expect(missingNumber.useCase.execute('internship-1', 'student-1', 'STUDENT')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(missingNumber.pdfCompiler.compile).not.toHaveBeenCalled();

    const missingSupervisor = createHarness(undefined, { company: { contactPerson: null } });
    await expect(missingSupervisor.useCase.execute('internship-1', 'student-1', 'STUDENT')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(missingSupervisor.pdfCompiler.compile).not.toHaveBeenCalled();

    const zeroWorkingDays = createHarness(undefined, {
      internship: {
        startDate: new Date('2026-07-04T00:00:00.000Z'),
        endDate: new Date('2026-07-05T00:00:00.000Z'),
      },
    });
    await expect(zeroWorkingDays.useCase.execute('internship-1', 'student-1', 'STUDENT')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(zeroWorkingDays.pdfCompiler.compile).not.toHaveBeenCalled();
  });

  it('never substitutes fake PII or hardcoded legal defaults for absent optional fields', async () => {
    const { useCase, pdfCompiler } = createHarness(undefined, {
      internship: { createdAt: undefined },
      academicYear: null,
    });

    await useCase.execute('internship-1', 'student-1', 'STUDENT');

    const payload = pdfCompiler.compile.mock.calls[0][1];
    expect(payload.student).toMatchObject({
      tcKimlik: '11111111110',
      studentNumber: '20260001',
      phone: '-',
      address: '-',
      classYear: '-',
      academicYear: '2025-2026',
    });
    expect(payload.supervisor).toMatchObject({
      name: 'Grace Hopper',
      title: '-',
      branch: '-',
      fax: '-',
    });
    expect(payload.internship).toMatchObject({
      durationDays: 20,
    });
    expect(payload.signatures.studentDeclarationTimestamp).toBeNull();
    const serialized = JSON.stringify(payload);
    for (const forbidden of [
      '10000000146',
      '0555 123 4567',
      'Selçuklu / Konya',
      '3. Sınıf',
      'Ahmet Yılmaz',
      'info@sirket.com',
      'www.sirket.com',
      'BEYAN EDİLDİ',
    ]) {
      expect(serialized).not.toContain(forbidden);
    }
  });
});
