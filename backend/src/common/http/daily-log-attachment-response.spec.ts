import { describe, expect, it } from 'vitest';
import { buildDailyLogAttachmentHeaders } from './daily-log-attachment-response';

describe('buildDailyLogAttachmentHeaders', () => {
  it('preserves known MIME types, lowercase extensions, encoded date filenames, and length', () => {
    expect(
      buildDailyLogAttachmentHeaders(
        'internship/logs/entry.DOCX',
        new Date('2026-05-03T12:00:00.000Z'),
        1234,
      ),
    ).toEqual({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': 'inline; filename="gunluk_ek_2026-05-03.docx"',
      'Content-Length': '1234',
      'X-Content-Type-Options': 'nosniff',
    });
  });

  it('uses the binary MIME type for unknown extensions and the PDF filename fallback when absent', () => {
    expect(
      buildDailyLogAttachmentHeaders(
        'internship/logs/entry.unknown',
        new Date('2026-05-03T12:00:00.000Z'),
        0,
      ),
    ).toEqual({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': 'inline; filename="gunluk_ek_2026-05-03.unknown"',
      'Content-Length': '0',
      'X-Content-Type-Options': 'nosniff',
    });

    expect(
      buildDailyLogAttachmentHeaders(
        'internship/logs/entry',
        new Date('2026-05-03T12:00:00.000Z'),
        0,
      )['Content-Disposition'],
    ).toBe('inline; filename="gunluk_ek_2026-05-03.pdf"');
  });
});
