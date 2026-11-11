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
  function createHarness(fileStorage?: IFileStorage) {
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
    };
    const student = {
      id: 'student-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: { toValue: () => 'ada@example.edu' },
      profilePhotoPath: '/uploads/student/photo.png',
      departmentId: 'department-1',
    };
    const company = { id: 'company-1', name: 'Company' };
    const department = { id: 'department-1', name: 'Department' };
    const internshipRepository = { findById: vi.fn().mockResolvedValue(internship) };
    const userRepository = { findById: vi.fn().mockResolvedValue(student) };
    const companyRepository = { findById: vi.fn().mockResolvedValue(company) };
    const departmentRepository = { findById: vi.fn().mockResolvedValue(department) };
    const pdfCompiler = { compile: vi.fn().mockResolvedValue(Buffer.from('pdf')) };
    const config = { get: vi.fn().mockResolvedValue('http://localhost:5183') };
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
});
