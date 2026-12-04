import { describe, expect, it, vi } from 'vitest';
import { GenerateInternshipCsvUseCase } from './generate-internship-csv.use-case';

describe('GenerateInternshipCsvUseCase', () => {
  it('generates the existing BOM-prefixed internship CSV projection', async () => {
    const reportRepository = {
      getInternshipData: vi.fn().mockResolvedValue([{
        studentNumber: 'S-1',
        studentName: 'Ada, "A"',
        departmentName: 'Computer Science',
        companyName: 'Example Inc',
        startDate: '2026-03-01',
        endDate: '2026-03-30',
        status: 'COMPLETED',
        employerGrade: 'A+',
      }]),
    };
    const useCase = new GenerateInternshipCsvUseCase(reportRepository as never);

    await expect(useCase.execute('ADMIN', { status: 'COMPLETED', departmentId: 'department-1' }))
      .resolves.toBe(
        '\uFEFFÖğrenci No,Ad Soyad,Bölüm,Şirket,Başlangıç,Bitiş,Durum,İşveren Puanı\nS-1,"Ada, ""A""",Computer Science,Example Inc,2026-03-01,2026-03-30,COMPLETED,A+',
      );
    expect(reportRepository.getInternshipData).toHaveBeenCalledWith({
      status: 'COMPLETED',
      departmentId: 'department-1',
    });
  });

  it('preserves empty-value fallbacks and returns headers when there are no rows', async () => {
    const reportRepository = {
      getInternshipData: vi.fn().mockResolvedValue([{
        studentNumber: '',
        studentName: '',
        departmentName: '',
        companyName: '',
        startDate: '',
        endDate: '',
        status: '',
        employerGrade: '',
      }]),
    };
    const useCase = new GenerateInternshipCsvUseCase(reportRepository as never);

    await expect(useCase.execute('ADMIN', {})).resolves.toBe(
      '\uFEFFÖğrenci No,Ad Soyad,Bölüm,Şirket,Başlangıç,Bitiş,Durum,İşveren Puanı\nN/A,N/A,N/A,N/A,N/A,N/A,N/A,N/A',
    );
    reportRepository.getInternshipData.mockResolvedValue([]);
    await expect(useCase.execute('ADMIN', {})).resolves.toBe(
      '\uFEFFÖğrenci No,Ad Soyad,Bölüm,Şirket,Başlangıç,Bitiş,Durum,İşveren Puanı',
    );
  });

  it('rejects non-admin roles before querying report data', async () => {
    const reportRepository = { getInternshipData: vi.fn() };
    const useCase = new GenerateInternshipCsvUseCase(reportRepository as never);

    await expect(useCase.execute('ACADEMIC', {})).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Only administrators can generate reports',
    });
    expect(reportRepository.getInternshipData).not.toHaveBeenCalled();
  });

  it('neutralizes formula injection payloads in internship CSV cells', async () => {
    const reportRepository = {
      getInternshipData: vi.fn().mockResolvedValue([{
        studentNumber: '=1+1',
        studentName: '+cmd|"/C calc"!A0',
        departmentName: '@SUM(1+1)',
        companyName: '-evil',
        startDate: '\t=2+2',
        endDate: '\r=3+3',
        status: 'COMPLETED',
        employerGrade: '-15',
      }]),
    };
    const useCase = new GenerateInternshipCsvUseCase(reportRepository as never);

    const csv = await useCase.execute('ADMIN', {});
    expect(csv).toBe(
      '\uFEFFÖğrenci No,Ad Soyad,Bölüm,Şirket,Başlangıç,Bitiş,Durum,İşveren Puanı\n\'=1+1,"\'+cmd|""/C calc""!A0",\'@SUM(1+1),\'-evil,\'\t=2+2,"\'\r=3+3",COMPLETED,-15',
    );
  });
});
