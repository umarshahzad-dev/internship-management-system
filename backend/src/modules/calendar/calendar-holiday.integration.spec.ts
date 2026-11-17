import { beforeAll, describe, expect, it } from 'vitest';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

interface StudentSession {
  cookies: string;
  csrfToken: string;
}

async function loginStudent(): Promise<StudentSession> {
  const response = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'student.c1@example.com', password: 'Test1234' }),
  });

  expect(response.status).toBe(200);
  const body = await response.json();
  return {
    cookies: (response.headers.getSetCookie?.() || [])
      .map((cookie) => cookie.split(';')[0])
      .join('; '),
    csrfToken: body.csrfToken,
  };
}

describe('Calendar and holiday integration', () => {
  let student: StudentSession;

  beforeAll(async () => {
    student = await loginStudent();
  });

  it('preserves calendar filtering, sorting, and pagination through the repository', async () => {
    const params = new URLSearchParams({
      search: 'Yaz',
      year: '2026',
      sortDir: 'asc',
      page: '1',
      pageSize: '2',
    });
    const response = await fetch(`${BASE_URL}/api/v1/calendars?${params.toString()}`, {
      headers: { Cookie: student.cookies },
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      items: [expect.objectContaining({ termName: '2026-2027 Yaz Stajı' })],
      page: 1,
      pageSize: 2,
      total: 1,
    });
  });

  it('counts working days and preserves the optional Saturday rule', async () => {
    async function calculate(includeSaturdays: boolean) {
      return fetch(`${BASE_URL}/api/v1/holidays/calculate-working-days`, {
        method: 'POST',
        headers: {
          Cookie: student.cookies,
          'Content-Type': 'application/json',
          'x-csrf-token': student.csrfToken,
        },
        body: JSON.stringify({
          startDate: '2026-11-02T00:00:00.000Z',
          endDate: '2026-11-08T00:00:00.000Z',
          includeSaturdays,
        }),
      });
    }

    const weekdaysOnly = await calculate(false);
    expect(weekdaysOnly.status).toBe(201);
    await expect(weekdaysOnly.json()).resolves.toEqual({
      totalDays: 5,
      holidaysEncountered: [],
    });

    const withSaturday = await calculate(true);
    expect(withSaturday.status).toBe(201);
    await expect(withSaturday.json()).resolves.toEqual({
      totalDays: 6,
      holidaysEncountered: [],
    });
  });
});
