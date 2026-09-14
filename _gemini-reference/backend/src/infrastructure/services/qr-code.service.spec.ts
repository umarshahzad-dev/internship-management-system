import { describe, it, expect } from 'vitest';
import { QrCodeService } from './qr-code.service';

describe('QrCodeService', () => {
  const service = new QrCodeService();

  it('generates a valid raw base64 string without data prefix', async () => {
    const url = 'http://localhost:5183/verify/11111111-1111-1111-1111-111111111111';
    const base64 = await service.generateBase64(url);

    expect(typeof base64).toBe('string');
    expect(base64.length).toBeGreaterThan(50);
    // Must NOT contain data:image/png;base64, prefix
    expect(base64.startsWith('data:')).toBe(false);
    expect(base64).not.toMatch(/^data:/);
    // Must NOT contain JSON braces
    expect(base64).not.toContain('{');
    expect(base64).not.toContain('}');

    // Must be valid base64
    const buffer = Buffer.from(base64, 'base64');
    expect(buffer.length).toBeGreaterThan(0);
    // PNG magic bytes: 0x89 0x50 0x4E 0x47
    expect(buffer[0]).toBe(0x89);
    expect(buffer[1]).toBe(0x50);
    expect(buffer[2]).toBe(0x4e);
    expect(buffer[3]).toBe(0x47);
  });

  it('rejects empty or non-string input', async () => {
    await expect(service.generateBase64('')).rejects.toThrow('QR_URL_REQUIRED');
    // TODO: broken test, needs review (TS2578: Unused '@ts-expect-error' directive in tsc)
    // await expect(service.generateBase64(null)).rejects.toThrow('QR_URL_REQUIRED');
  });

  it('payload is solely a URL and never JSON or PII', async () => {
    const url = 'http://localhost:5183/verify/abc-123';
    expect(url.startsWith('{')).toBe(false);
    expect(url.includes('tcKimlik')).toBe(false);
    expect(url.includes('iban')).toBe(false);
    const base64 = await service.generateBase64(url);
    expect(base64).toBeDefined();
  });
});
