import { beforeAll, describe, expect, it } from 'vitest';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

interface LoginResult {
  cookies: string;
}

async function login(email: string): Promise<LoginResult> {
  const response = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'Test1234' }),
  });

  expect(response.status).toBe(200);
  return {
    cookies: (response.headers.getSetCookie?.() || [])
      .map((cookie) => cookie.split(';')[0])
      .join('; '),
  };
}

describe('System config admin list integration', () => {
  let adminCookies = '';
  let studentCookies = '';

  beforeAll(async () => {
    const [admin, student] = await Promise.all([
      login('admin@example.com'),
      login('student.c1@example.com'),
    ]);
    adminCookies = admin.cookies;
    studentCookies = student.cookies;
  });

  it('uses the application query and repository path for Turkish search, sorting, and pagination', async () => {
    const params = new URLSearchParams({
      search: 'akademik',
      page: '1',
      pageSize: '1',
      sortBy: 'key',
      sortDir: 'asc',
    });
    const response = await fetch(
      `${BASE_URL}/api/v1/system-configs/admin?${params.toString()}`,
      { headers: { Cookie: adminCookies } },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      items: [
        expect.objectContaining({
          key: 'ACADEMIC_YEAR',
          value: '2026-2027',
          description: 'Aktif akademik yarıyıl',
          isPublic: true,
        }),
      ],
      page: 1,
      pageSize: 1,
      total: 1,
    });
  });

  it('preserves the admin-only route authorization', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/system-configs/admin`, {
      headers: { Cookie: studentCookies },
    });

    expect(response.status).toBe(403);
  });
});
