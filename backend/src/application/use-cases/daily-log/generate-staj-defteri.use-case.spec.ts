import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import { GenerateStajDefteriUseCase } from './generate-staj-defteri.use-case';

const makeDependencies = (overrides: Record<string, any> = {}) => {
  const internship = {
    id: 'internship-1', studentId: 'student-1', companyId: 'company-1', departmentId: 'department-1',
    status: InternshipStatus.PENDING_EVALUATION,
    startDate: new Date('2026-06-01T00:00:00.000Z'), endDate: new Date('2026-06-30T00:00:00.000Z'),
    employerLogsApprovedAt: null,
    ...(overrides.internship ?? {}),
  };
  const dailyLogs = [{ logDate: new Date('2026-06-02T00:00:00.000Z'), content: 'Worked' }];
  const user = {
    id: 'student-1',
    firstName: 'Ada',
    lastName: 'Lovelace',
    studentNumber: 'S-1',
    tcKimlik: '11111111110',
    ...(overrides.user ?? {}),
  };
  const department = { name: 'Computer Science', facultyName: null, headFullName: null, headTitle: null };
  const company = { name: 'Company', address: null };
  const internshipRepository = { findById: vi.fn().mockResolvedValue(internship) };
  const userRepository = { findById: vi.fn().mockImplementation(async (id: string) => id === 'academic-1' ? { departmentId: 'department-1' } : user) };
  const companyRepository = { findById: vi.fn().mockResolvedValue(company) };
  const departmentRepository = { findById: vi.fn().mockResolvedValue(department) };
  const dailyLogRepository = { findByInternship: vi.fn().mockResolvedValue(dailyLogs) };
  const evaluationRepository = { findByInternship: vi.fn().mockResolvedValue({ employerName: 'Supervisor' }) };
  const pdfCompiler = { compile: vi.fn().mockResolvedValue(Buffer.from('pdf')) };
  const config = { get: vi.fn().mockResolvedValue('https://front.example,https://backup.example') };
  const qrCodeService = { generateBase64: vi.fn().mockResolvedValue('qr-base64') };

  return {
    useCase: new GenerateStajDefteriUseCase(
      dailyLogRepository as never,
      internshipRepository as never,
      userRepository as never,
      companyRepository as never,
      departmentRepository as never,
      evaluationRepository as never,
      pdfCompiler as never,
      config as never,
      qrCodeService as never,
    ),
    internshipRepository, userRepository, companyRepository, departmentRepository,
    dailyLogRepository, evaluationRepository, pdfCompiler, config, qrCodeService,
    internship,
  };
};

describe('GenerateStajDefteriUseCase', () => {
  it('preserves student access, verification URL construction, payload defaults and PDF template call', async () => {
    const deps = makeDependencies();

    await expect(deps.useCase.execute('internship-1', 'student-1', 'STUDENT'))
      .resolves.toEqual(Buffer.from('pdf'));

    expect(deps.config.get).toHaveBeenCalledWith('FRONTEND_URLS', 'http://localhost:5183');
    expect(deps.qrCodeService.generateBase64).toHaveBeenCalledWith('https://front.example/verify/internship-1');
    expect(deps.pdfCompiler.compile).toHaveBeenCalledWith('staj_defteri.typ', {
      student: { name: 'Ada Lovelace', number: 'S-1', tc: '11111111110' },
      department: {
        name: 'Computer Science', faculty: '-',
        headName: '-', headTitle: '-',
      },
      company: {
        name: 'Company', address: '-',
        supervisorName: 'Supervisor', supervisorTitle: '-',
      },
      internship: { startDate: '2026-06-01', endDate: '2026-06-30', totalDays: '1' },
      evaluation: { approvalDate: 'Onay Bekliyor', isEmployerApproved: false },
      qrCodeBase64: 'qr-base64', verificationUrl: 'https://front.example/verify/internship-1',
      logs: [{ date: '2026-06-02', department: 'Computer Science', content: 'Worked' }],
    });
  });

  it.each([
    InternshipStatus.PENDING_EVALUATION,
    InternshipStatus.EVALUATION,
    InternshipStatus.GRADED,
    InternshipStatus.COMPLETED,
  ])('allows the existing status %s', async (status) => {
    const deps = makeDependencies({ internship: { status } });

    await expect(deps.useCase.execute('internship-1', 'student-1', 'STUDENT'))
      .resolves.toEqual(Buffer.from('pdf'));
  });

  it('preserves student ownership, academic department, and unsupported-status gates', async () => {
    const notOwner = makeDependencies();
    await expect(notOwner.useCase.execute('internship-1', 'student-2', 'STUDENT'))
      .rejects.toMatchObject(new DomainException('FORBIDDEN', 'Access denied'));
    expect(notOwner.dailyLogRepository.findByInternship).not.toHaveBeenCalled();

    const wrongDepartment = makeDependencies();
    wrongDepartment.userRepository.findById.mockResolvedValue({ departmentId: 'department-2' });
    await expect(wrongDepartment.useCase.execute('internship-1', 'academic-1', 'ACADEMIC'))
      .rejects.toMatchObject(new DomainException('FORBIDDEN', 'Department access denied'));
    expect(wrongDepartment.dailyLogRepository.findByInternship).not.toHaveBeenCalled();

    const invalidStatus = makeDependencies({ internship: { status: InternshipStatus.ONGOING } });
    await expect(invalidStatus.useCase.execute('internship-1', 'student-1', 'STUDENT'))
      .rejects.toMatchObject(new DomainException(
        'INVALID_STATE_TRANSITION',
        'Staj Defteri can only be generated after the internship is completed',
      ));
    expect(invalidStatus.config.get).not.toHaveBeenCalled();
  });

  it('preserves the missing-internship and integrity failures', async () => {
    const missing = makeDependencies();
    missing.internshipRepository.findById.mockResolvedValue(null);
    await expect(missing.useCase.execute('missing', 'student-1', 'STUDENT'))
      .rejects.toMatchObject(new DomainException('NOT_FOUND', 'Internship not found'));

    const brokenData = makeDependencies();
    brokenData.departmentRepository.findById.mockResolvedValue(null);
    await expect(brokenData.useCase.execute('internship-1', 'student-1', 'STUDENT'))
      .rejects.toMatchObject(new DomainException('INTERNAL_ERROR', 'Data integrity failure'));

    const missingTc = makeDependencies({ user: { tcKimlik: null } });
    await expect(missingTc.useCase.execute('internship-1', 'student-1', 'STUDENT'))
      .rejects.toMatchObject(new DomainException(
        'VALIDATION_ERROR',
        'Student TC Kimlik number is required to generate Staj Defteri',
      ));
    expect(missingTc.pdfCompiler.compile).not.toHaveBeenCalled();

    const missingStudentNumber = makeDependencies({ user: { studentNumber: null } });
    await expect(missingStudentNumber.useCase.execute('internship-1', 'student-1', 'STUDENT'))
      .rejects.toMatchObject(new DomainException(
        'VALIDATION_ERROR',
        'Student number is required to generate Staj Defteri',
      ));
    expect(missingStudentNumber.pdfCompiler.compile).not.toHaveBeenCalled();
  });
});
