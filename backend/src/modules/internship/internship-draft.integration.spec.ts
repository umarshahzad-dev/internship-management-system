import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from 'pg';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

describe('General internship draft integration', () => {
  let dbClient: Client;
  let studentId = '';
  let studentCookies = '';
  let csrfToken = '';

  beforeAll(async () => {
    dbClient = new Client({
      host: process.env.DB_HOST || 'db',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'imas',
      password: process.env.DB_PASSWORD || 'secure_postgres_password',
      database: process.env.DB_NAME || 'imas_test',
    });
    await dbClient.connect();

    const login = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student.se2@example.com', password: 'Test1234' }),
    });

    expect(login.status).toBe(200);
    const loginBody = await login.json();
    studentId = loginBody.user.id;
    csrfToken = loginBody.csrfToken;
    studentCookies = (login.headers.getSetCookie?.() ?? [])
      .map((cookie) => cookie.split(';')[0])
      .join('; ');

    const seededEvaluation = await dbClient.query(
      "SELECT id FROM internships WHERE student_id = $1 AND status = 'PENDING_EVALUATION'",
      [studentId],
    );
    expect(seededEvaluation.rowCount).toBeGreaterThan(0);
  });

  afterAll(async () => {
    await dbClient?.end();
  });

  it('rejects a second application when a PENDING_EVALUATION internship exists', async () => {
    const before = await dbClient.query(
      'SELECT COUNT(*)::int AS total FROM internships WHERE student_id = $1',
      [studentId],
    );

    const response = await fetch(`${BASE_URL}/api/v1/internships`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: studentCookies,
        'x-csrf-token': csrfToken,
      },
      body: JSON.stringify({
        companyId: '00000000-0000-4000-8000-000000000001',
        startDate: '2030-01-01',
        endDate: '2030-02-10',
      }),
    });

    expect(response.status).toBe(409);
    const after = await dbClient.query(
      'SELECT COUNT(*)::int AS total FROM internships WHERE student_id = $1',
      [studentId],
    );
    expect(after.rows[0].total).toBe(before.rows[0].total);
  });
});
