import { describe, expect, it, vi } from 'vitest';
import { GenerateSicilFisiUseCase } from './generate-sicil-fisi.use-case';

function createUseCase() {
  const internship = {
    id: 'internship-1',
    studentId: 'student-1',
    companyId: 'company-1',
    departmentId: 'department-1',
    startDate: new Date('2026-02-01T00:00:00.000Z'),
    endDate: new Date('2026-02-15T00:00:00.000Z'),
  };
  const evaluation = {
    id: 'evaluation-1',
    employerName: 'Supervisor Example',
    submittedAt: new Date('2026-02-16T14:35:00.000Z'),
    grades: {
      attendance: { letter: 'A' },
      effort: { letter: 'B' },
      timeliness: { letter: 'C' },
      conduct: { letter: 'D' },
      teamwork: { letter: 'E' },
      ethics: { letter: 'F' },
      self_improvement: { letter: 'G' },
    },
  };
  const internshipRepository = { findById: vi.fn().mockResolvedValue(internship) };
  const userRepository = {
    findById: vi.fn().mockResolvedValue({
      firstName: 'Ada',
      lastName: 'Lovelace',
      studentNumber: '12345',
    }),
  };
  const companyRepository = { findById: vi.fn().mockResolvedValue({ name: 'Example Company' }) };
  const departmentRepository = {
    findById: vi.fn().mockResolvedValue({
      name: 'Computer Engineering',
      facultyName: 'Engineering Faculty',
      headFullName: 'Department Head',
      headTitle: 'Professor',
    }),
  };
  const evaluationRepository = { findByInternship: vi.fn().mockResolvedValue(evaluation) };
  const pdfCompiler = { compile: vi.fn().mockResolvedValue(Buffer.from('pdf')) };
  const config = { get: vi.fn().mockResolvedValue('https://portal.example.test,https://backup.example.test') };
  const qrCode = { generateBase64: vi.fn().mockResolvedValue('qr-base64') };
  const useCase = new GenerateSicilFisiUseCase(
    internshipRepository as never,
    userRepository as never,
    companyRepository as never,
    departmentRepository as never,
    evaluationRepository as never,
    pdfCompiler as never,
    config as never,
    qrCode as never,
  );

  return {
    useCase,
    internship,
    evaluation,
    internshipRepository,
    userRepository,
    companyRepository,
    departmentRepository,
    evaluationRepository,
    pdfCompiler,
    config,
    qrCode,
  };
}

describe('GenerateSicilFisiUseCase', () => {
  it('enforces department access and compiles the current evaluation form payload', async () => {
    const { useCase, internship, pdfCompiler, config, qrCode } = createUseCase();

    const result = await useCase.execute(internship.id, 'department-1', 'ACADEMIC');

    expect(result).toEqual(Buffer.from('pdf'));
    expect(config.get).toHaveBeenCalledWith('FRONTEND_URLS', 'http://localhost:5183');
    expect(qrCode.generateBase64).toHaveBeenCalledWith('https://portal.example.test/verify/internship-1');
    expect(pdfCompiler.compile).toHaveBeenCalledWith('sicil_fisi.typ', expect.objectContaining({
      student: expect.objectContaining({
        name: 'Ada Lovelace',
        number: '12345',
        classYear: '-',
        birthYear: '-',
        birthPlace: '-',
      }),
      internship: {
        startDate: '2026-02-01',
        endDate: '2026-02-15',
        workedDays: '14',
        absentDays: '0',
        departmentsWorked: 'Computer Engineering',
      },
      company: { supervisorName: 'Supervisor Example' },
      evaluation: {
        attendance: 'A',
        effort: 'B',
        timeliness: 'C',
        behavior: 'D',
        teamwork: 'E',
        ethics: 'F',
        learning: 'G',
        innovation: 'N/A',
        timestamp: '2026-02-16 14:35',
      },
      audit: { uuid: 'evaluation-1' },
      qrCodeBase64: 'qr-base64',
      verificationUrl: 'https://portal.example.test/verify/internship-1',
    }));
  });

  it('rejects students who do not own the internship before related reads', async () => {
    const { useCase, internship, userRepository, companyRepository, evaluationRepository } = createUseCase();

    await expect(useCase.execute(internship.id, 'other-student', 'STUDENT'))
      .rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(userRepository.findById).not.toHaveBeenCalled();
    expect(companyRepository.findById).not.toHaveBeenCalled();
    expect(evaluationRepository.findByInternship).not.toHaveBeenCalled();
  });

  it('requires an employer evaluation before PDF compilation', async () => {
    const { useCase, internship, evaluationRepository, pdfCompiler } = createUseCase();
    evaluationRepository.findByInternship.mockResolvedValue(null);

    await expect(useCase.execute(internship.id, 'department-1', 'ACADEMIC'))
      .rejects.toMatchObject({ code: 'EVALUATION_MISSING' });

    expect(pdfCompiler.compile).not.toHaveBeenCalled();
  });
});
