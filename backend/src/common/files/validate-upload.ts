import * as path from 'path';
import { DomainException } from '../exceptions/domain.exception';

const SAFE_DOWNLOAD_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const EXTENSIONS_BY_MIME: Record<string, string[]> = {
  'application/pdf': ['pdf'],
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
};

function isValidDocxArchive(buffer: Buffer): boolean {
  if (
    buffer.length < 22 ||
    buffer[0] !== 0x50 ||
    buffer[1] !== 0x4b ||
    buffer[2] !== 0x03 ||
    buffer[3] !== 0x04
  ) {
    return false;
  }

  const minOffset = Math.max(0, buffer.length - 65557);
  let eocdOffset = -1;
  for (let i = buffer.length - 22; i >= minOffset; i--) {
    if (
      buffer.readUInt32LE(i) === 0x06054b50 &&
      buffer.readUInt16LE(i + 20) === buffer.length - (i + 22)
    ) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    return false;
  }

  const cdSize = buffer.readUInt32LE(eocdOffset + 12);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
  const cdEnd = cdOffset + cdSize;
  if (cdEnd > eocdOffset) {
    return false;
  }

  let hasContentTypes = false;
  let hasWordDocument = false;
  let offset = cdOffset;
  while (offset + 46 <= cdEnd) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) {
      return false;
    }
    const nameLen = buffer.readUInt16LE(offset + 28);
    const extraLen = buffer.readUInt16LE(offset + 30);
    const commentLen = buffer.readUInt16LE(offset + 32);
    const nextOffset = offset + 46 + nameLen + extraLen + commentLen;
    if (nextOffset > cdEnd) {
      return false;
    }
    const name = buffer.subarray(offset + 46, offset + 46 + nameLen).toString('utf8');
    if (name === '[Content_Types].xml') hasContentTypes = true;
    if (name === 'word/document.xml') hasWordDocument = true;
    if (hasContentTypes && hasWordDocument) {
      return true;
    }
    offset = nextOffset;
  }

  return false;
}

function matchesMagicBytes(mimeType: string, buffer: Buffer): boolean {
  if (mimeType === 'application/pdf') {
    return buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return isValidDocxArchive(buffer);
  }
  return true;
}

export function assertExtensionMatchesMimeType(originalname: string, mimetype: string): string {
  const ext = path.extname(originalname).slice(1).toLowerCase();
  const allowed = EXTENSIONS_BY_MIME[mimetype];
  if (!ext || !allowed || !allowed.includes(ext)) {
    throw new DomainException(
      'FILE_TYPE_NOT_ALLOWED',
      `File extension .${ext || '(none)'} does not match file type`,
    );
  }
  return ext;
}

export function assertMimeType(
  file: { mimetype: string; buffer?: Buffer },
  allowed: string[],
): void {
  if (!allowed.includes(file.mimetype)) {
    throw new DomainException('FILE_TYPE_NOT_ALLOWED', 'Unsupported file type');
  }
  if (file.buffer !== undefined && !matchesMagicBytes(file.mimetype, file.buffer)) {
    throw new DomainException(
      'FILE_TYPE_NOT_ALLOWED',
      'File content does not match declared file type',
    );
  }
}

export function safeDownloadMimeType(mimeType: string | null | undefined): string {
  return mimeType && SAFE_DOWNLOAD_MIME_TYPES.has(mimeType)
    ? mimeType
    : 'application/octet-stream';
}

export function detectSafeMimeType(
  buffer: Buffer,
  filePath?: string | null,
): { mimeType: string; ext: string } {
  if (matchesMagicBytes('application/pdf', buffer)) {
    return { mimeType: 'application/pdf', ext: 'pdf' };
  }
  if (matchesMagicBytes('image/jpeg', buffer)) {
    return { mimeType: 'image/jpeg', ext: 'jpg' };
  }
  if (matchesMagicBytes('image/png', buffer)) {
    return { mimeType: 'image/png', ext: 'png' };
  }

  const ext = filePath ? path.extname(filePath).slice(1).toLowerCase() : '';
  if (ext === 'pdf') return { mimeType: 'application/pdf', ext: 'pdf' };
  if (ext === 'jpg' || ext === 'jpeg') return { mimeType: 'image/jpeg', ext: 'jpg' };
  if (ext === 'png') return { mimeType: 'image/png', ext: 'png' };

  return { mimeType: 'application/octet-stream', ext: ext || 'bin' };
}
