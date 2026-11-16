import { beforeAll, describe, expect, it } from 'vitest';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

describe('Admin report controller integration', () => {
  let adminCookies = '';

  beforeAll(async () => {
    const login = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.com', password: 'Test1234' }),
    });
    expect(login.status).toBe(200);
    adminCookies = (login.headers.getSetCookie?.() || [])
      .map((cookie) => cookie.split(';')[0])
      .join('; ');
  });

  it('preserves historical-term and workbook download routes', async () => {
    const headers = { Cookie: adminCookies };
    const termsResponse = await fetch(`${BASE_URL}/api/v1/admin/historical-terms`, {
      headers,
    });
    expect(termsResponse.status).toBe(200);
    const terms = await termsResponse.json();
    expect(Array.isArray(terms)).toBe(true);

    const currentResponse = await fetch(
      `${BASE_URL}/api/v1/admin/reports/current-term`,
      { headers },
    );
    expect(currentResponse.status).toBe(200);
    expect(currentResponse.headers.get('content-type')).toContain(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    expect(currentResponse.headers.get('content-disposition')).toMatch(
      /^attachment; filename="KTUN_IMAS_Rapor_/,
    );
    expect(Array.from(new Uint8Array(await currentResponse.arrayBuffer())).slice(0, 2))
      .toEqual([0x50, 0x4b]);

    if (terms.length > 0) {
      const historicalResponse = await fetch(
        `${BASE_URL}/api/v1/admin/reports/historical/${terms[0].id}`,
        { headers },
      );
      expect(historicalResponse.status).toBe(200);
      expect(historicalResponse.headers.get('content-type')).toContain(
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      expect(historicalResponse.headers.get('content-disposition')).toMatch(
        /^attachment; filename="KTUN_IMAS_Rapor_Arsiv_/,
      );
      expect(Array.from(new Uint8Array(await historicalResponse.arrayBuffer())).slice(0, 2))
        .toEqual([0x50, 0x4b]);
    }
  });
});
