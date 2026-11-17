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

  it('creates and persists a draft when the student has no active internship', async () => {
    const activeInternships = (await dbClient.query(
      `SELECT id, status FROM internships
       WHERE student_id = $1 AND status NOT IN ('REJECTED', 'GRADED', 'COMPLETED', 'WITHDRAWN', 'CANCELLED')`,
      [studentId],
    )).rows;
    expect(activeInternships.length).toBeGreaterThan(0);

    const company = await dbClient.query('SELECT id FROM companies ORDER BY created_at, id LIMIT 1');
    expect(company.rows).toHaveLength(1);

    const beforeCount = await dbClient.query(
      'SELECT COUNT(*)::int AS total FROM internships WHERE student_id = $1',
      [studentId],
    );
    const priorHistoryIds = (await dbClient.query(
      `SELECT id FROM internship_status_history
       WHERE internship_id = ANY($1::uuid[]) ORDER BY id`,
      [activeInternships.map((internship) => internship.id)],
    )).rows.map((row) => row.id);
    let createdId: string | null = null;

    try {
      await dbClient.query(
        `UPDATE internships SET status = 'COMPLETED' WHERE id = ANY($1::uuid[])`,
        [activeInternships.map((internship) => internship.id)],
      );

      const response = await fetch(`${BASE_URL}/api/v1/internships`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: studentCookies,
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({
          companyId: company.rows[0].id,
          startDate: '2030-01-01',
          endDate: '2030-02-10',
        }),
      });

      expect(response.status).toBe(201);
      const body = await response.json();
      createdId = body.id;
      expect(body).toMatchObject({
        studentId,
        companyId: company.rows[0].id,
        status: 'DRAFT',
        startDate: '2030-01-01',
        endDate: '2030-02-10',
        locked: false,
      });
      expect(body.departmentId).toBeTruthy();

      const persisted = await dbClient.query(
        `SELECT student_id, department_id, company_id, status,
                start_date::date::text AS start_date, end_date::date::text AS end_date, locked
         FROM internships WHERE id = $1`,
        [createdId],
      );
      expect(persisted.rows).toHaveLength(1);
      expect(persisted.rows[0]).toMatchObject({
        student_id: studentId,
        department_id: body.departmentId,
        company_id: company.rows[0].id,
        status: 'DRAFT',
        start_date: '2030-01-01',
        end_date: '2030-02-10',
        locked: false,
      });
      const createdHistory = await dbClient.query(
        'SELECT id FROM internship_status_history WHERE internship_id = $1',
        [createdId],
      );
      expect(createdHistory.rows).toHaveLength(0);

      const afterCount = await dbClient.query(
        'SELECT COUNT(*)::int AS total FROM internships WHERE student_id = $1',
        [studentId],
      );
      expect(afterCount.rows[0].total).toBe(beforeCount.rows[0].total + 1);

      const historiesAfter = (await dbClient.query(
        `SELECT id FROM internship_status_history
         WHERE internship_id = ANY($1::uuid[]) ORDER BY id`,
        [activeInternships.map((internship) => internship.id)],
      )).rows.map((row) => row.id);
      expect(historiesAfter).toEqual(priorHistoryIds);
    } finally {
      if (createdId) await dbClient.query('DELETE FROM internships WHERE id = $1', [createdId]);
      for (const internship of activeInternships) {
        await dbClient.query(
          'UPDATE internships SET status = $2 WHERE id = $1',
          [internship.id, internship.status],
        );
      }
    }
  });
});
