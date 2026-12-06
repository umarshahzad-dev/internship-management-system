import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'
import type { AdminReportData } from '../../application/ports/report.repository.port'
import { ExcelJsReportWorkbookGenerator } from './exceljs-report-workbook-generator'

describe('ExcelJsReportWorkbookGenerator', () => {
  it('preserves the selected report sheet, row values, header style, and data filter', async () => {
    const data: AdminReportData = {
      internships: [{
        studentNumber: 'S-1',
        studentName: 'Ada Lovelace',
        departmentName: 'Mathematics',
        companyName: 'Analytical Engines',
        startDate: '2026-03-01',
        endDate: '2026-03-30',
        status: 'COMPLETED',
        employerGrade: 'A',
        academicGrade: 'AA',
      }],
      users: [],
      companies: [],
    }

    const buffer = await new ExcelJsReportWorkbookGenerator().generate('internships', data)
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(buffer)

    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(['Stajlar'])
    expect(workbook.getWorksheet('Stajlar')!.getRow(2).values).toEqual([
      undefined,
      'Ada Lovelace',
      'S-1',
      'Mathematics',
      'Analytical Engines',
      '2026-03-01',
      '2026-03-30',
      'COMPLETED',
      'AA',
    ])
    expect(workbook.getWorksheet('Stajlar')!.getRow(1).font.bold).toBe(true)
    expect(workbook.getWorksheet('Stajlar')!.getRow(1).fill).toMatchObject({
      fgColor: { argb: 'FF0B213F' },
    })
    expect(workbook.getWorksheet('Stajlar')!.autoFilter).toBe('A1:H2')
  })

  it('preserves the absence of auto-filters on empty report sheets', async () => {
    const buffer = await new ExcelJsReportWorkbookGenerator().generate('all', {
      internships: [],
      users: [],
      companies: [],
    })
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(buffer)

    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual([
      'Stajlar',
      'Kullanıcılar',
      'Firmalar',
    ])
    expect(workbook.getWorksheet('Stajlar')!.autoFilter).toBeUndefined()
    expect(workbook.getWorksheet('Kullanıcılar')!.autoFilter).toBeUndefined()
    expect(workbook.getWorksheet('Firmalar')!.autoFilter).toBeUndefined()
  })
})
