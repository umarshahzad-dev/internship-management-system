import { beforeAll, describe, expect, it } from 'vitest';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

describe('Report export integration', () => {
  let adminCookies = '';

  beforeAll(async () => {
    const login = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.com', password: 'Test1234' }),
    });

    expect(login.status).toBe(200);
    adminCookies = (login.headers.getSetCookie?.() ?? [])
      .map((cookie) => cookie.split(';')[0])
      .join('; ');
  });

  it('denies unauthenticated and non-admin export requests', async () => {
    const anonymousResponse = await fetch(`${BASE_URL}/api/v1/reports/export?type=all`);
    expect(anonymousResponse.status).toBe(401);

    const studentLogin = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student.se3@example.com', password: 'Test1234' }),
    });
    expect(studentLogin.status).toBe(200);
    const studentCookies = (studentLogin.headers.getSetCookie?.() ?? [])
      .map((cookie) => cookie.split(';')[0])
      .join('; ');

    const studentResponse = await fetch(`${BASE_URL}/api/v1/reports/export?type=all`, {
      headers: { Cookie: studentCookies },
    });
    expect(studentResponse.status).toBe(403);
  });

  it('serves the authenticated CSV export through the report repository', async () => {
    const response = await fetch(
      `${BASE_URL}/api/v1/reports/export?type=internships&format=csv&status=ONGOING`,
      { headers: { Cookie: adminCookies } },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/csv; charset=utf-8');
    expect(response.headers.get('content-disposition')).toMatch(
      /^attachment; filename="rapor_internships_\d{4}-\d{2}-\d{2}\.csv"$/u,
    );

    const csvBytes = new Uint8Array(await response.arrayBuffer());
    expect(Array.from(csvBytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    const csv = Buffer.from(csvBytes).toString('utf8');
    expect(csv).toContain('Öğrenci Adı,Öğrenci No,Bölüm,Firma Adı,Başlangıç,Bitiş,Durum,Akademik Not');
    expect(csv).toContain(',ONGOING,');
    expect(csv).not.toContain(',PENDING_EVALUATION,');
  });

  it.skipIf(process.env.REPORT_EVALUATION_FIXTURE !== 'true')(
    'exports only the exact EVALUATION status when that filter is requested',
    async () => {
      const response = await fetch(
        `${BASE_URL}/api/v1/reports/export?type=internships&format=csv&status=EVALUATION`,
        { headers: { Cookie: adminCookies } },
      );

      expect(response.status).toBe(200);
      const csv = Buffer.from(await response.arrayBuffer()).toString('utf8');
      expect(csv).toContain(',EVALUATION,');
      expect(csv).not.toContain(',PENDING_EVALUATION,');
      expect(csv).not.toContain(',ONGOING,');
      expect(csv.trim().split(/\r?\n/u)).toHaveLength(2);
    },
  );

  it('serves the default all-data workbook download', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/reports/export?type=all`, {
      headers: { Cookie: adminCookies },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    expect(response.headers.get('content-disposition')).toMatch(
      /^attachment; filename="KTUN_IMAS_Rapor_all_\d{4}-\d{2}-\d{2}\.xlsx"$/u,
    );
    expect(Array.from(new Uint8Array(await response.arrayBuffer())).slice(0, 2)).toEqual([
      0x50,
      0x4b,
    ]);
  });
});
