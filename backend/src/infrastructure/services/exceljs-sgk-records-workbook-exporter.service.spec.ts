import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'
import { SgkStatus } from '../../domain/enums/sgk-status.enum'
import { ExcelJsSgkRecordsWorkbookExporter } from './exceljs-sgk-records-workbook-exporter.service'

describe('ExcelJsSgkRecordsWorkbookExporter', () => {
  it('preserves SGK workbook headers, row values, labels, styles, and frozen header', async () => {
    const buffer = await new ExcelJsSgkRecordsWorkbookExporter().export([
      {
        studentName: 'Ada Student',
        studentNumber: '2026001',
        tcKimlik: '12345678901',
        companyName: 'Example Company',
        taxNumber: 'TAX-1',
        sgkNumber: 'SGK-1',
        startDate: '2026-06-01',
        endDate: '2026-06-30',
        status: SgkStatus.PENDING,
      },
      { status: SgkStatus.ACTIVE },
    ])
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(buffer)
    const sheet = workbook.getWorksheet('SGK Kuyruğu')!

    expect(workbook.worksheets.map((worksheet) => worksheet.name)).toEqual(['SGK Kuyruğu'])
    expect(sheet.getRow(1).values).toEqual([
      undefined,
      'Öğrenci Adı',
      'Öğrenci Numarası',
      'T.C. Kimlik No',
      'Firma',
      'Vergi No',
      'SGK No',
      'Staj Başlangıç',
      'Staj Bitiş',
      'Durum',
    ])
    expect(sheet.getRow(2).values).toEqual([
      undefined,
      'Ada Student',
      '2026001',
      '12345678901',
      'Example Company',
      'TAX-1',
      'SGK-1',
      '2026-06-01',
      '2026-06-30',
      'Bekliyor',
    ])
    expect(sheet.getRow(3).values).toEqual([
      undefined,
      '—',
      '—',
      '—',
      '—',
      '—',
      '—',
      '—',
      '—',
      'Aktif',
    ])
    expect(sheet.getRow(1).font.bold).toBe(true)
    expect(sheet.getRow(1).fill).toMatchObject({ fgColor: { argb: 'FF0B213F' } })
    expect(sheet.views[0]).toMatchObject({ state: 'frozen', ySplit: 1 })
  })

  it('keeps the SGK header row when there are no records', async () => {
    const buffer = await new ExcelJsSgkRecordsWorkbookExporter().export([])
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(buffer)
    const sheet = workbook.getWorksheet('SGK Kuyruğu')!

    expect(sheet.rowCount).toBe(1)
    expect(sheet.getRow(1).cellCount).toBe(9)
    expect(sheet.views[0]).toMatchObject({ state: 'frozen', ySplit: 1 })
  })
})
