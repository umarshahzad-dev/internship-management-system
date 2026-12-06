import { describe, expect, it } from 'vitest';
import { assertExtensionMatchesMimeType, assertMimeType, safeDownloadMimeType } from './validate-upload';

function buildZipBuffer(entries: Array<{ name: string; content?: string }>): Buffer {
  const localChunks: Buffer[] = [];
  const cdChunks: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const dataBuf = Buffer.from(entry.content ?? '', 'utf8');

    const local = Buffer.alloc(30 + nameBuf.length + dataBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(nameBuf.length, 26);
    nameBuf.copy(local, 30);
    dataBuf.copy(local, 30 + nameBuf.length);
    localChunks.push(local);

    const cd = Buffer.alloc(46 + nameBuf.length);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt32LE(dataBuf.length, 20);
    cd.writeUInt32LE(dataBuf.length, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt32LE(offset, 42);
    nameBuf.copy(cd, 46);
    cdChunks.push(cd);

    offset += local.length;
  }

  const cdBuf = Buffer.concat(cdChunks);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);

  return Buffer.concat([...localChunks, cdBuf, eocd]);
}

describe('validate-upload', () => {
  it('accepts valid magic-byte signatures for PDF, JPEG, PNG, and DOCX archives', () => {
    expect(() =>
      assertMimeType(
        { mimetype: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj') },
        ['application/pdf'],
      ),
    ).not.toThrow();
    expect(() =>
      assertMimeType(
        { mimetype: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0]) },
        ['image/jpeg'],
      ),
    ).not.toThrow();
    expect(() =>
      assertMimeType(
        {
          mimetype: 'image/png',
          buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        },
        ['image/png'],
      ),
    ).not.toThrow();
    expect(() =>
      assertMimeType(
        {
          mimetype: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          buffer: buildZipBuffer([
            { name: '[Content_Types].xml', content: '<Types/>' },
            { name: 'word/document.xml', content: '<w:document/>' },
          ]),
        },
        ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      ),
    ).not.toThrow();
  });

  it('rejects arbitrary ZIP archives, empty ZIPs, and spoofed DOCX payloads', () => {
    const docxMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    for (const fakeDocx of [
      Buffer.from([0x50, 0x4b, 0x03, 0x04]),
      buildZipBuffer([]),
      buildZipBuffer([{ name: 'index.html', content: '<script>alert(1)</script>' }]),
      buildZipBuffer([{ name: 'evil.txt', content: '[Content_Types].xml word/document.xml' }]),
    ]) {
      expect(() =>
        assertMimeType({ mimetype: docxMime, buffer: fakeDocx }, [docxMime]),
      ).toThrowError('File content does not match declared file type');
    }
  });

  it('rejects spoofed content even when declared MIME type is allowlisted', () => {
    expect(() =>
      assertMimeType(
        { mimetype: 'application/pdf', buffer: Buffer.from('<html><script>alert(1)</script></html>') },
        ['application/pdf'],
      ),
    ).toThrowError('File content does not match declared file type');

    expect(() =>
      assertMimeType(
        { mimetype: 'image/png', buffer: Buffer.from([0x4d, 0x5a, 0x90, 0x00]) },
        ['image/png'],
      ),
    ).toThrowError('File content does not match declared file type');

    expect(() =>
      assertMimeType({ mimetype: 'image/jpeg', buffer: Buffer.alloc(0) }, ['image/jpeg']),
    ).toThrowError('File content does not match declared file type');
  });

  it('enforces extension-to-MIME consistency', () => {
    expect(assertExtensionMatchesMimeType('report.PDF', 'application/pdf')).toBe('pdf');
    expect(assertExtensionMatchesMimeType('photo.jpeg', 'image/jpeg')).toBe('jpeg');
    expect(() => assertExtensionMatchesMimeType('fake.pdf', 'image/jpeg')).toThrowError(
      'File extension .pdf does not match file type',
    );
    expect(() => assertExtensionMatchesMimeType('evil.html', 'application/pdf')).toThrowError(
      'File extension .html does not match file type',
    );
  });

  it('maps unsafe download MIME types to application/octet-stream', () => {
    expect(safeDownloadMimeType('application/pdf')).toBe('application/pdf');
    expect(safeDownloadMimeType('image/png')).toBe('image/png');
    expect(safeDownloadMimeType('text/html')).toBe('application/octet-stream');
    expect(safeDownloadMimeType('image/svg+xml')).toBe('application/octet-stream');
    expect(safeDownloadMimeType(null)).toBe('application/octet-stream');
  });
});
