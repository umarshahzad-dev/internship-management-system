import { describe, expect, it, vi } from 'vitest'
import type { AdminReportData, IReportRepository } from '../../ports/report.repository.port'
import type { ReportWorkbookGeneratorPort } from '../../ports/report-workbook-generator.port'
import { ExportAdminReportUseCase } from './export-admin-report.use-case'

const reportData: AdminReportData = {
  internships: [
    {
      studentNumber: 'S-1',
      studentName: 'Ada Student',
      departmentName: 'Computer Engineering',
      companyName: 'Example Company',
      startDate: '2026-06-01',
      endDate: '2026-06-30',
      status: 'ONGOING',
      employerGrade: 'A',
      academicGrade: 'AA',
    },
    {
      studentNumber: 'S-2',
      studentName: 'Bora Student',
      departmentName: 'Software Engineering',
      companyName: 'Other Company',
      startDate: '2026-07-01',
      endDate: '2026-07-30',
      status: 'REJECTED',
      employerGrade: 'B',
      academicGrade: 'BB',
    },
    {
      studentNumber: 'S-3',
      studentName: 'Cem Evaluation',
      departmentName: 'Computer Engineering',
      companyName: 'Evaluation Company',
      startDate: '2026-08-01',
      endDate: '2026-08-30',
      status: 'EVALUATION',
      employerGrade: 'A',
      academicGrade: 'N/A',
    },
    {
      studentNumber: 'S-4',
      studentName: 'Deniz Pending Evaluation',
      departmentName: 'Software Engineering',
      companyName: 'Pending Company',
      startDate: '2026-09-01',
      endDate: '2026-09-30',
      status: 'PENDING_EVALUATION',
      employerGrade: 'B',
      academicGrade: 'N/A',
    },
  ],
  users: [
    { fullName: 'Ada Student', email: 'ada@example.test', role: 'STUDENT', departmentName: 'Computer Engineering', isActive: true },
    { fullName: 'Dr. Bora', email: 'bora@example.test', role: 'ACADEMIC', departmentName: 'Software Engineering', isActive: true },
  ],
  companies: [
    { name: 'Example Company', taxNumber: '100', sgkNumber: '200', industry: 'Engineering', city: 'Konya' },
  ],
}

describe('ExportAdminReportUseCase', () => {
  function createService() {
    const reportRepository = {
      getAdminReportData: vi.fn().mockResolvedValue(reportData),
    }
    const workbookGenerator = {
      generate: vi.fn().mockResolvedValue(Buffer.from('xlsx-content')),
    }
    const service = new ExportAdminReportUseCase(
      reportRepository as unknown as IReportRepository,
      workbookGenerator as unknown as ReportWorkbookGeneratorPort,
    )

    return { service, reportRepository, workbookGenerator }
  }

  it('renders a status-filtered CSV using the current UTF-8 format and filename', async () => {
    const { service, reportRepository, workbookGenerator } = createService()
    const result = await service.execute({
      type: 'internships',
      format: 'csv',
      departmentId: 'department-1',
      termId: 'term-1',
      status: 'ONGOING',
    })

    expect(reportRepository.getAdminReportData).toHaveBeenCalledWith('department-1', 'term-1')
    expect(result).toMatchObject({
      format: 'csv',
      contentType: 'text/csv; charset=utf-8',
    })
    expect(result.filename).toMatch(/^rapor_internships_\d{4}-\d{2}-\d{2}\.csv$/)
    expect(result.content).toContain('Ada Student')
    expect(result.content).not.toContain('Bora Student')
    expect(workbookGenerator.generate).not.toHaveBeenCalled()
  })

  it('rejects all-type CSV requests explicitly instead of falling back to XLSX', async () => {
    const { service, reportRepository, workbookGenerator } = createService()
    await expect(
      service.execute({
        type: 'all',
        format: 'csv',
        departmentId: 'department-1',
        termId: 'term-1',
        status: 'ONGOING',
        userRole: 'STUDENT',
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    })

    expect(reportRepository.getAdminReportData).not.toHaveBeenCalled()
    expect(workbookGenerator.generate).not.toHaveBeenCalled()
  })

  it('exports filtered multi-sheet XLSX workbooks for all-type XLSX requests', async () => {
    const { service, reportRepository, workbookGenerator } = createService()
    const result = await service.execute({
      type: 'all',
      format: 'xlsx',
      departmentId: 'department-1',
      termId: 'term-1',
      status: 'ONGOING',
      userRole: 'STUDENT',
    })

    expect(reportRepository.getAdminReportData).toHaveBeenCalledWith('department-1', 'term-1')
    expect(result).toMatchObject({
      format: 'xlsx',
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      content: Buffer.from('xlsx-content'),
    })
    expect(result.filename).toMatch(/^KTUN_IMAS_Rapor_all_\d{4}-\d{2}-\d{2}\.xlsx$/)
    expect(workbookGenerator.generate).toHaveBeenCalledWith('all', {
      internships: [reportData.internships[0]],
      users: [reportData.users[0]],
      companies: reportData.companies,
    })
  })

  it('filters EVALUATION and PENDING_EVALUATION as distinct persisted status values', async () => {
    const { service } = createService()
    const result = await service.execute({
      type: 'internships',
      format: 'csv',
      status: 'EVALUATION',
    })

    expect(result).toMatchObject({ format: 'csv' })
    if (result.format !== 'csv') throw new Error('Expected CSV export')
    expect(result.content).toContain('Cem Evaluation')
    expect(result.content).toContain(',EVALUATION,')
    expect(result.content).not.toContain('Deniz Pending Evaluation')
    expect(result.content).not.toContain('PENDING_EVALUATION')
  })
})
