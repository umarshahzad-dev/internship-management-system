import type { AdminReportData } from '../../application/ports/report.repository.port';

export function renderReportCsv(
  type: string,
  data: AdminReportData,
): string {
  const escape = (value: string | null | undefined) => {
    const stringValue = String(value ?? 'N/A');
    if (
      stringValue.includes(',') ||
      stringValue.includes('"') ||
      stringValue.includes('\n')
    ) {
      return '"' + stringValue.replace(/"/g, '""') + '"';
    }
    return stringValue;
  };

  let csvContent = '';
  if (type === 'internships') {
    const headers = ['Öğrenci Adı', 'Öğrenci No', 'Bölüm', 'Firma Adı', 'Başlangıç', 'Bitiş', 'Durum', 'Akademik Not'];
    const rows = [headers.join(',')];
    for (const internship of data.internships) {
      rows.push([
        escape(internship.studentName),
        escape(internship.studentNumber),
        escape(internship.departmentName),
        escape(internship.companyName),
        escape(internship.startDate),
        escape(internship.endDate),
        escape(internship.status),
        escape(internship.academicGrade),
      ].join(','));
    }
    csvContent = rows.join('\n');
  } else if (type === 'users') {
    const headers = ['Ad Soyad', 'Email', 'Rol', 'Bölüm', 'Aktif mi'];
    const rows = [headers.join(',')];
    for (const user of data.users) {
      rows.push([
        escape(user.fullName),
        escape(user.email),
        escape(user.role),
        escape(user.departmentName),
        user.isActive ? 'Evet' : 'Hayır',
      ].join(','));
    }
    csvContent = rows.join('\n');
  } else if (type === 'companies') {
    const headers = ['Firma Adı', 'Vergi No', 'SGK No', 'Sektör', 'Şehir'];
    const rows = [headers.join(',')];
    for (const company of data.companies) {
      rows.push([
        escape(company.name),
        escape(company.taxNumber),
        escape(company.sgkNumber),
        escape(company.industry),
        escape(company.city),
      ].join(','));
    }
    csvContent = rows.join('\n');
  }

  return csvContent ? '\uFEFF' + csvContent : csvContent;
}
