import { describe, expect, it, vi } from 'vitest';
import { GenerateZorunluStajBelgesiUseCase } from './generate-zorunlu-staj-belgesi.use-case';

const now = new Date('2026-10-12T10:30:00.000Z');

function createUseCase(
  studentDepartmentId: string | null = 'department-1',
  studentOverrides: Record<string, unknown> = {},
) {
  const student = {
    id: 'student-1',
    departmentId: studentDepartmentId,
    firstName: 'Ada',
    lastName: 'Lovelace',
    studentNumber: '12345',
    tcKimlik: '11111111110',
    ...studentOverrides,
  };
  const userRepository = { findById: vi.fn().mockResolvedValue(student) };
  const departmentRepository = {
    findById: vi.fn().mockResolvedValue({
      name: 'Computer Engineering',
      facultyName: 'Engineering Faculty',
      headFullName: 'Department Head',
      headTitle: 'Professor',
    }),
  };
  const pdfCompiler = { compile: vi.fn().mockResolvedValue(Buffer.from('pdf')) };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };
  const config = { get: vi.fn().mockResolvedValue('https://portal.example.test,https://backup.example.test') };
  const qrCode = { generateBase64: vi.fn().mockResolvedValue('qr-base64') };
  const useCase = new GenerateZorunluStajBelgesiUseCase(
    userRepository as never,
    departmentRepository as never,
    pdfCompiler as never,
    dateProvider as never,
    config as never,
    qrCode as never,
  );

  return { useCase, userRepository, departmentRepository, pdfCompiler, dateProvider, config, qrCode };
}

describe('GenerateZorunluStajBelgesiUseCase', () => {
  it('checks the requester department and compiles the existing verification document payload', async () => {
    const { useCase, departmentRepository, pdfCompiler, dateProvider, config, qrCode } = createUseCase();

    const result = await useCase.execute('student-1', {
      role: 'ACADEMIC',
      departmentId: 'department-1',
    }, 'Example Company');

    expect(result).toEqual(Buffer.from('pdf'));
    expect(departmentRepository.findById).toHaveBeenCalledWith('department-1');
    expect(dateProvider.now).toHaveBeenCalledOnce();
    expect(config.get).toHaveBeenCalledWith('FRONTEND_URLS', 'http://localhost:5183');
    expect(qrCode.generateBase64).toHaveBeenCalledWith(
      'https://portal.example.test/verify/zorunlu-staj/student-1',
    );
    expect(pdfCompiler.compile).toHaveBeenCalledWith('zorunlu_staj_belgesi.typ', expect.objectContaining({
      department: {
        name: 'Computer Engineering',
        faculty: 'Engineering Faculty',
        headName: 'Department Head',
        headTitle: 'Professor',
      },
      student: {
        name: 'Ada Lovelace',
        number: '12345',
        tc: '11111111110',
        department: 'Computer Engineering',
      },
      companyName: 'Example Company',
      academicYear: '2026-2027',
      date: now.toLocaleDateString('tr-TR'),
      qrCodeBase64: 'qr-base64',
      verificationUrl: 'https://portal.example.test/verify/zorunlu-staj/student-1',
    }));
  });

  it('rejects academic access outside the student department before document generation', async () => {
    const { useCase, departmentRepository, pdfCompiler, dateProvider } = createUseCase();

    await expect(useCase.execute('student-1', {
      role: 'ACADEMIC',
      departmentId: 'department-2',
    })).rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(departmentRepository.findById).not.toHaveBeenCalled();
    expect(dateProvider.now).not.toHaveBeenCalled();
    expect(pdfCompiler.compile).not.toHaveBeenCalled();
  });

  it('uses neutral fallbacks when the student has no department and rejects missing tcKimlik', async () => {
    const { useCase, departmentRepository, pdfCompiler } = createUseCase(null);

    await useCase.execute('student-1');

    expect(departmentRepository.findById).not.toHaveBeenCalled();
    expect(pdfCompiler.compile).toHaveBeenCalledWith('zorunlu_staj_belgesi.typ', expect.objectContaining({
      department: {
        name: '-',
        faculty: '-',
        headName: '-',
        headTitle: '-',
      },
      student: expect.objectContaining({ tc: '11111111110', department: '-' }),
      companyName: '...........................................',
      academicYear: '2026-2027',
    }));

    const missingTc = createUseCase('department-1', { tcKimlik: null });
    await expect(missingTc.useCase.execute('student-1')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(missingTc.pdfCompiler.compile).not.toHaveBeenCalled();
  });
});
