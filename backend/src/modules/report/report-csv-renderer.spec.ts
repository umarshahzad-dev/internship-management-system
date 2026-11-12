import { describe, expect, it } from 'vitest';
import { renderReportCsv } from './report-csv-renderer';
import type { AdminReportData } from '../../application/ports/report.repository.port';

describe('renderReportCsv', () => {
  it('preserves internship headers, UTF-8 BOM, and CSV escaping', () => {
    const data: AdminReportData = {
      internships: [{
        studentName: 'Ada, "A"\nLovelace',
        studentNumber: 'S-1',
        departmentName: 'CS',
        companyName: 'Example Inc',
        startDate: '2026-03-01',
        endDate: '2026-03-30',
        status: 'COMPLETED',
        academicGrade: 'A+',
      }],
      users: [],
      companies: [],
    };

    expect(renderReportCsv('internships', data)).toBe(
      '\uFEFFÖğrenci Adı,Öğrenci No,Bölüm,Firma Adı,Başlangıç,Bitiş,Durum,Akademik Not\n"Ada, ""A""\nLovelace",S-1,CS,Example Inc,2026-03-01,2026-03-30,COMPLETED,A+',
    );
  });

  it('preserves user and company projections, including null and inactive values', () => {
    const data: AdminReportData = {
      internships: [],
      users: [{ fullName: 'Grace Hopper', email: 'grace@example.test', role: 'STUDENT', departmentName: 'CS', isActive: false }],
      companies: [{ name: 'Compiler Co', taxNumber: null, sgkNumber: 'SGK1', industry: 'Software', city: 'Konya' }],
    };

    expect(renderReportCsv('users', data)).toBe(
      '\uFEFFAd Soyad,Email,Rol,Bölüm,Aktif mi\nGrace Hopper,grace@example.test,STUDENT,CS,Hayır',
    );
    expect(renderReportCsv('companies', data)).toBe(
      '\uFEFFFirma Adı,Vergi No,SGK No,Sektör,Şehir\nCompiler Co,N/A,SGK1,Software,Konya',
    );
  });

  it('preserves the empty BOM-only output for an unsupported type', () => {
    expect(renderReportCsv('unknown', { internships: [], users: [], companies: [] })).toBe('\uFEFF');
  });
});
