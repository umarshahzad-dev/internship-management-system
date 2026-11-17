import { beforeAll, describe, expect, it } from 'vitest';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

async function login(email: string): Promise<string> {
  const response = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'Test1234' }),
  });

  expect(response.status).toBe(200);
  return (response.headers.getSetCookie?.() || [])
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
}

describe('Announcement list integration', () => {
  let adminCookies = '';
  let studentCookies = '';

  beforeAll(async () => {
    [adminCookies, studentCookies] = await Promise.all([
      login('admin@example.com'),
      login('student.c1@example.com'),
    ]);
  });

  it('returns active student announcements through the application and repository boundaries', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/announcements`, {
      headers: { Cookie: studentCookies },
    });

    expect(response.status).toBe(200);
    const announcements = await response.json();
    expect(Array.isArray(announcements)).toBe(true);
    expect(announcements).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          title: '2026-2027 Yaz Dönemi Staj Başvuruları Başladı',
          targetRoles: expect.arrayContaining(['STUDENT']),
          isActive: true,
        }),
      ]),
    );
  });

  it('preserves the admin listing response and role restriction', async () => {
    const adminResponse = await fetch(`${BASE_URL}/api/v1/announcements/admin?page=1&pageSize=10`, {
      headers: { Cookie: adminCookies },
    });

    expect(adminResponse.status).toBe(200);
    const result = await adminResponse.json();
    expect(result).toMatchObject({ page: 1, pageSize: 10, total: 2 });
    expect(result.items.map((item: { title: string }) => item.title)).toContain(
      'Bilgisayar Mühendisliği Staj Yönergesi Güncellemesi',
    );

    const studentResponse = await fetch(`${BASE_URL}/api/v1/announcements/admin`, {
      headers: { Cookie: studentCookies },
    });
    expect(studentResponse.status).toBe(403);
  });
});
