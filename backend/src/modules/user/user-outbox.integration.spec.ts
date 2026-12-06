import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from 'pg';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';
const OUTBOX_SUBJECT = 'KTÜN IMAS - Hesabınız Oluşturuldu';
const CREATE_EMAIL = 'audit-created-user@example.test';
const IMPORT_EMAIL = 'audit-imported-user@example.test';
const FIXTURE_EMAILS = [CREATE_EMAIL, IMPORT_EMAIL];

interface AdminLogin {
  cookies: string;
  csrfToken: string;
}

describe('user creation and import outbox persistence through the isolated API', () => {
  let dbClient: Client;
  let admin: AdminLogin;

  async function loginAdmin(): Promise<AdminLogin> {
    const response = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.com', password: 'Test1234' }),
    });
    expect(response.status).toBe(200);
    const body = await response.json();
    const cookies = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
    return {
      cookies: cookies.map((cookie) => cookie.split(';')[0]).join('; '),
      csrfToken: body.csrfToken,
    };
  }

  beforeAll(async () => {
    dbClient = new Client({
      host: process.env.DB_HOST || 'db',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'imas',
      password: process.env.DB_PASSWORD || 'secure_postgres_password',
      database: process.env.DB_NAME || 'imas_test',
    });
    await dbClient.connect();
    admin = await loginAdmin();
  });

  afterAll(async () => {
    if (dbClient) {
      const users = await dbClient.query(
        'SELECT id FROM users WHERE email = ANY($1::varchar[])',
        [FIXTURE_EMAILS],
      );
      const userIds = users.rows.map((row) => row.id);
      await dbClient.query(
        'DELETE FROM notification_outbox WHERE recipient_email = ANY($1::varchar[]) AND subject = $2',
        [FIXTURE_EMAILS, OUTBOX_SUBJECT],
      );
      if (userIds.length > 0) {
        await dbClient.query('DELETE FROM user_security_state WHERE user_id = ANY($1::uuid[])', [userIds]);
        await dbClient.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [userIds]);
      }
      await dbClient.end();
    }
  });

  it.skipIf(process.env.USER_OUTBOX_FIXTURE !== 'true')(
    'creates a user, security state, and pending outbox row through POST /users',
    async () => {
      const response = await fetch(`${BASE_URL}/api/v1/users`, {
        method: 'POST',
        headers: {
          Cookie: admin.cookies,
          'X-CSRF-Token': admin.csrfToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: CREATE_EMAIL,
          role: 'ADMIN',
          firstName: 'Audit',
          lastName: 'Created',
        }),
      });

      expect(response.status).toBe(201);
      const responseBody = await response.json();
      expect(responseBody).toMatchObject({ email: CREATE_EMAIL, role: 'ADMIN', isActive: true });
      expect(responseBody).not.toHaveProperty('password');

      const user = await dbClient.query(
        `SELECT id, role, is_active, must_change_password
         FROM users WHERE email = $1`,
        [CREATE_EMAIL],
      );
      expect(user.rows).toEqual([
        expect.objectContaining({
          id: responseBody.id,
          role: 'ADMIN',
          is_active: true,
          must_change_password: true,
        }),
      ]);

      const securityState = await dbClient.query(
        'SELECT failed_login_attempts FROM user_security_state WHERE user_id = $1',
        [responseBody.id],
      );
      expect(securityState.rows).toEqual([{ failed_login_attempts: 0 }]);

      const outbox = await dbClient.query(
        `SELECT recipient_email, subject, body, status, retry_count, last_error
         FROM notification_outbox WHERE recipient_email = $1 AND subject = $2`,
        [CREATE_EMAIL, OUTBOX_SUBJECT],
      );
      expect(outbox.rows).toHaveLength(1);
      expect(outbox.rows[0]).toMatchObject({
        recipient_email: CREATE_EMAIL,
        subject: OUTBOX_SUBJECT,
        status: 'PENDING',
        retry_count: 0,
        last_error: null,
      });
      expect(outbox.rows[0].body).toContain('<strong>Geçici Şifre:</strong>');
    },
  );

  it.skipIf(process.env.USER_OUTBOX_FIXTURE !== 'true')(
    'imports a user and pending outbox row through POST /users/import',
    async () => {
      const form = new FormData();
      form.append(
        'file',
        new Blob([`email,role,firstName,lastName\n${IMPORT_EMAIL},ADMIN,Audit,Imported`], {
          type: 'text/csv',
        }),
        'users.csv',
      );
      const response = await fetch(`${BASE_URL}/api/v1/users/import`, {
        method: 'POST',
        headers: { Cookie: admin.cookies, 'X-CSRF-Token': admin.csrfToken },
        body: form,
      });

      expect(response.status).toBe(201);
      await expect(response.json()).resolves.toEqual({ imported: 1, errors: [] });

      const user = await dbClient.query(
        `SELECT id, role, is_active, must_change_password
         FROM users WHERE email = $1`,
        [IMPORT_EMAIL],
      );
      expect(user.rows).toHaveLength(1);
      expect(user.rows[0]).toMatchObject({
        role: 'ADMIN',
        is_active: true,
        must_change_password: true,
      });

      const securityState = await dbClient.query(
        'SELECT failed_login_attempts FROM user_security_state WHERE user_id = $1',
        [user.rows[0].id],
      );
      expect(securityState.rows).toEqual([{ failed_login_attempts: 0 }]);

      const outbox = await dbClient.query(
        `SELECT recipient_email, subject, body, status, retry_count, last_error
         FROM notification_outbox WHERE recipient_email = $1 AND subject = $2`,
        [IMPORT_EMAIL, OUTBOX_SUBJECT],
      );
      expect(outbox.rows).toHaveLength(1);
      expect(outbox.rows[0]).toMatchObject({
        recipient_email: IMPORT_EMAIL,
        subject: OUTBOX_SUBJECT,
        status: 'PENDING',
        retry_count: 0,
        last_error: null,
      });
      expect(outbox.rows[0].body).toContain('<strong>Geçici Şifre:</strong>');
    },
  );
});
