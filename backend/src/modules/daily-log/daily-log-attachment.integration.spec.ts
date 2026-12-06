import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from 'pg';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';
const CALLER_EMAIL = 'student@example.com';

describe('Daily-log attachment authorization integration', () => {
  let dbClient: Client;
  let studentCookies = '';
  let foreignLogId = '';
  let createdFixtureLogId = '';
  let foreignLogOwnerEmail = '';
  let expectedFilename = '';

  beforeAll(async () => {
    dbClient = new Client({
      host: process.env.DB_HOST || 'db',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'secure_postgres_password',
      database: process.env.DB_NAME || 'imas',
    });
    await dbClient.connect();

    const login = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: CALLER_EMAIL, password: 'Test1234' }),
    });
    expect(login.status).toBe(200);
    const body = await login.json();
    expect(body.user.role).toBe('STUDENT');
    studentCookies = (login.headers.getSetCookie?.() || [])
      .map((cookie) => cookie.split(';')[0])
      .join('; ');

    let foreignAttachment = await dbClient.query(
      `SELECT dl.id, u.email, dl.log_date::text AS log_date, dl.attachment_storage_key
       FROM daily_logs dl
       JOIN internships i ON i.id = dl.internship_id
       JOIN users u ON u.id = i.student_id
       WHERE dl.attachment_storage_key IS NOT NULL AND u.email <> $1
       ORDER BY dl.created_at
       LIMIT 1`,
      [CALLER_EMAIL],
    );
    if (foreignAttachment.rows.length === 0) {
      const otherInternship = await dbClient.query(
        `SELECT i.id AS internship_id, u.email
         FROM internships i
         JOIN users u ON u.id = i.student_id
         WHERE u.email <> $1
         ORDER BY i.created_at
         LIMIT 1`,
        [CALLER_EMAIL],
      );
      expect(otherInternship.rows.length).toBe(1);
      const inserted = await dbClient.query(
        `INSERT INTO daily_logs (internship_id, log_date, content, attachment_storage_key)
         VALUES ($1, '2040-02-01', 'synthetic foreign log attachment fixture', 'daily-logs/synthetic-foreign.pdf')
         RETURNING id, log_date::text AS log_date, attachment_storage_key`,
        [otherInternship.rows[0].internship_id],
      );
      createdFixtureLogId = inserted.rows[0].id;
      foreignAttachment = {
        ...foreignAttachment,
        rows: [{ ...inserted.rows[0], email: otherInternship.rows[0].email }],
      };
    }
    expect(foreignAttachment.rows.length).toBe(1);
    foreignLogId = foreignAttachment.rows[0].id;
    foreignLogOwnerEmail = foreignAttachment.rows[0].email;
    const extension = foreignAttachment.rows[0].attachment_storage_key.match(/\.[^.]+$/)?.[0] || '.pdf';
    expectedFilename = `gunluk_ek_${foreignAttachment.rows[0].log_date}${extension}`;
    expect(foreignLogOwnerEmail).not.toBe(CALLER_EMAIL);
  });

  afterAll(async () => {
    if (dbClient) {
      if (createdFixtureLogId) {
        await dbClient.query('DELETE FROM daily_logs WHERE id = $1', [createdFixtureLogId]);
      }
      await dbClient.end();
    }
  });

  it('rejects a foreign student attachment request from another Student session', async () => {
    const response = await fetch(
      `${BASE_URL}/api/v1/daily-logs/${foreignLogId}/attachment`,
      { headers: { Cookie: studentCookies } },
    );

    expect(response.status).toBe(403);
  });
});
