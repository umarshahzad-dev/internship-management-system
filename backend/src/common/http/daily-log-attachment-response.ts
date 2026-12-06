import * as path from 'path';

const mimeTypesByExtension: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export function buildDailyLogAttachmentHeaders(
  storageKey: string,
  logDate: Date,
  contentLength: number,
): Record<string, string> {
  const extension = path.extname(storageKey).toLowerCase();
  const contentType = mimeTypesByExtension[extension] || 'application/octet-stream';
  const filename = `gunluk_ek_${logDate.toISOString().slice(0, 10)}${extension || '.pdf'}`;

  return {
    'Content-Type': contentType,
    'Content-Disposition': `inline; filename="${encodeURIComponent(filename)}"`,
    'Content-Length': contentLength.toString(),
    'X-Content-Type-Options': 'nosniff',
  };
}
