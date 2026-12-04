import { createHash } from 'crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from 'pg';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:13011';

const VALID_MINIMAL_PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] >> endobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer << /Size 4 /Root 1 0 R >>\nstartxref\n190\n%%EOF\n',
);

interface Session {
  id: string;
  departmentId: string | null;
  cookies: string;
  csrf: string;
}

async function login(email: string): Promise<Session> {
  const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'Test1234' }),
  });
  expect(res.status, `login failed for ${email}`).toBe(200);
  const body = await res.json();
  const rawCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  return {
    id: body.user.id,
    departmentId: body.user.departmentId ?? null,
    cookies: rawCookies.map((c) => c.split(';')[0]).join('; '),
    csrf: body.csrfToken,
  };
}

describe('F-07 SGK, User Provisioning, Schema & Lifecycle Integration', () => {
  let db: Client;
  let admin: Session;
  let academic: Session;
  let staff: Session;
  const suffix = Date.now().toString();
  const createdUserIds: string[] = [];
  const createdInternshipIds: string[] = [];
  let companyId = '';

  beforeAll(async () => {
    db = new Client({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 15443,
      user: process.env.DB_USER || 'imas_test_user',
      password: process.env.DB_PASSWORD || 'imas_test_pass_only',
      database: process.env.DB_NAME || 'imas_test',
    });
    await db.connect();

    const dbIdentity = await db.query<{ db: string; usr: string }>(
      'SELECT current_database() AS db, current_user AS usr',
    );
    expect(dbIdentity.rows[0]).toEqual({
      db: 'imas_test',
      usr: 'imas_test_user',
    });

    [admin, academic, staff] = await Promise.all([
      login('admin@example.com'),
      login('academic.se@example.com'),
      login('admin_staff.se@example.com'),
    ]);

    const companyRes = await db.query(
      `SELECT id FROM companies WHERE is_verified = true AND is_active = true LIMIT 1`,
    );
    companyId = companyRes.rows[0].id;
  });

  afterAll(async () => {
    try {
      for (const internshipId of createdInternshipIds) {
        await db.query('DELETE FROM internships WHERE id = $1', [internshipId]);
      }
      for (const userId of createdUserIds) {
        await db.query('DELETE FROM users WHERE id = $1', [userId]);
      }
    } finally {
      await db?.end();
    }
  });

  it('enforces case-insensitive users.email unique index UQ_users_email_lower and atomic provisioning rollback', async () => {
    const idx = await db.query<{ indexname: string }>(
      `SELECT indexname FROM pg_indexes WHERE tablename = 'users' AND LOWER(indexname) = 'uq_users_email_lower'`,
    );
    expect(idx.rows).toHaveLength(1);

    const mixedEmail = `F07.User.${suffix}@Example.com`;
    const createRes = await fetch(`${BASE_URL}/api/v1/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: admin.cookies,
        'X-CSRF-Token': admin.csrf,
      },
      body: JSON.stringify({
        email: mixedEmail,
        role: 'STUDENT',
        firstName: 'Test',
        lastName: 'Student',
        departmentId: academic.departmentId,
        studentNumber: `F07${suffix.slice(-5)}`,
        tcKimlik: '10000000146',
      }),
    });
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    createdUserIds.push(created.id);

    const dupRes = await fetch(`${BASE_URL}/api/v1/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: admin.cookies,
        'X-CSRF-Token': admin.csrf,
      },
      body: JSON.stringify({
        email: mixedEmail.toLowerCase(),
        role: 'STUDENT',
        firstName: 'Dup',
        lastName: 'Student',
        departmentId: academic.departmentId,
        studentNumber: `F07D${suffix.slice(-4)}`,
        tcKimlik: '10000000146',
      }),
    });
    expect(dupRes.status).toBe(409);

    const badTcUpdate = await fetch(`${BASE_URL}/api/v1/users/${created.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: admin.cookies,
        'X-CSRF-Token': admin.csrf,
      },
      body: JSON.stringify({ tcKimlik: '12345678901' }),
    });
    expect(badTcUpdate.status).toBe(400);

    // Rollback check: trigger failure on user_security_state must roll back users & outbox rows
    const rollbackEmail = `f07.rollback.${suffix}@example.com`;
    await db.query(`
      CREATE OR REPLACE FUNCTION fail_user_security_state_insert()
      RETURNS trigger AS $$
      BEGIN
        RAISE EXCEPTION 'synthetic security state failure';
      END;
      $$ LANGUAGE plpgsql;
    `);
    try {
      await db.query(`
        CREATE TRIGGER fail_user_security_state_insert
        BEFORE INSERT ON user_security_state
        FOR EACH ROW EXECUTE FUNCTION fail_user_security_state_insert();
      `);

      const failedProvision = await fetch(`${BASE_URL}/api/v1/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: admin.cookies,
          'X-CSRF-Token': admin.csrf,
        },
        body: JSON.stringify({
          email: rollbackEmail,
          role: 'STUDENT',
          firstName: 'Rollback',
          lastName: 'User',
          departmentId: academic.departmentId,
          studentNumber: `F07R${suffix.slice(-4)}`,
          tcKimlik: '10000000146',
        }),
      });
      expect(failedProvision.status).toBe(500);

      const orphanUser = await db.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
        [rollbackEmail],
      );
      expect(orphanUser.rows).toHaveLength(0);
    } finally {
      await db.query('DROP TRIGGER IF EXISTS fail_user_security_state_insert ON user_security_state');
      await db.query('DROP FUNCTION IF EXISTS fail_user_security_state_insert()');
    }
  });

  it('prevents concurrent draft creation bypass, blocks GRADED new drafts, and eliminates GET mutations', async () => {
    const seedStudent = await db.query(
      `SELECT password_hash FROM users WHERE email = 'student.se3@example.com' LIMIT 1`,
    );
    const raceEmail = `f07.race.${suffix}@example.com`;
    const insertedUser = await db.query<{ id: string }>(
      `INSERT INTO users (department_id, email, password_hash, role, first_name, last_name, student_number, tc_kimlik, is_active)
       VALUES ($1, $2, $3, 'STUDENT', 'Race', 'Tester', $4, '10000000146', true)
       RETURNING id`,
      [academic.departmentId, raceEmail, seedStudent.rows[0].password_hash, `RC${suffix.slice(-6)}`],
    );
    const raceStudentId = insertedUser.rows[0].id;
    createdUserIds.push(raceStudentId);
    await db.query(`INSERT INTO user_security_state ("userId") VALUES ($1)`, [raceStudentId]);

    const raceSession = await login(raceEmail);
    const [r1, r2] = await Promise.all([
      fetch(`${BASE_URL}/api/v1/student/internships/draft`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: raceSession.cookies,
          'X-CSRF-Token': raceSession.csrf,
        },
        body: JSON.stringify({ companyId }),
      }),
      fetch(`${BASE_URL}/api/v1/student/internships/draft`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: raceSession.cookies,
          'X-CSRF-Token': raceSession.csrf,
        },
        body: JSON.stringify({ companyId }),
      }),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const drafts = await db.query<{ id: string }>(
      `SELECT id FROM internships WHERE student_id = $1`,
      [raceStudentId],
    );
    expect(drafts.rows).toHaveLength(1);
    const internshipId = drafts.rows[0].id;
    createdInternshipIds.push(internshipId);

    // Move to GRADED: must remain an active internship and block creating another draft
    await db.query(
      `UPDATE internships SET status = 'GRADED', start_date = '2026-06-01', end_date = '2026-07-01' WHERE id = $1`,
      [internshipId],
    );
    const secondDraftBlocked = await fetch(`${BASE_URL}/api/v1/student/internships/draft`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: raceSession.cookies,
        'X-CSRF-Token': raceSession.csrf,
      },
      body: JSON.stringify({ companyId }),
    });
    expect(secondDraftBlocked.status).toBe(409);

    // Move to APPROVED_PENDING_SGK with ACTIVE sgk and past start date: GET dashboard must NOT mutate DB
    await db.query(
      `UPDATE internships SET status = 'APPROVED_PENDING_SGK', start_date = '2025-01-01', end_date = '2025-02-01' WHERE id = $1`,
      [internshipId],
    );
    const insertedSgk = await db.query<{ id: string }>(
      `INSERT INTO sgk_tracking (internship_id, status) VALUES ($1, 'ACTIVE') RETURNING id`,
      [internshipId],
    );

    const dashRes = await fetch(`${BASE_URL}/api/v1/student/dashboard`, {
      headers: { Cookie: raceSession.cookies },
    });
    expect(dashRes.status).toBe(200);
    const afterDash = await db.query<{ status: string }>(
      'SELECT status FROM internships WHERE id = $1',
      [internshipId],
    );
    expect(afterDash.rows[0].status).toBe('APPROVED_PENDING_SGK');

    // Removed SGK read-side auto-heal INSERT check: delete sgk_tracking row and verify GET /sgk does NOT recreate it
    await db.query('DELETE FROM sgk_tracking WHERE id = $1', [insertedSgk.rows[0].id]);
    const sgkListRes = await fetch(`${BASE_URL}/api/v1/sgk?page=1&pageSize=20`, {
      headers: { Cookie: staff.cookies },
    });
    expect(sgkListRes.status).toBe(200);
    const sgkRowCheck = await db.query(
      'SELECT id FROM sgk_tracking WHERE internship_id = $1',
      [internshipId],
    );
    expect(sgkRowCheck.rows).toHaveLength(0);
  });

  it('completes SGK atomically with PDF and validates DTOs on academic/system-config', async () => {
    const seedStudent = await db.query(
      `SELECT password_hash FROM users WHERE email = 'student.se3@example.com' LIMIT 1`,
    );
    const sgkEmail = `f07.sgk.${suffix}@example.com`;
    const insertedUser = await db.query<{ id: string }>(
      `INSERT INTO users (department_id, email, password_hash, role, first_name, last_name, student_number, tc_kimlik, is_active)
       VALUES ($1, $2, $3, 'STUDENT', 'Sgk', 'Tester', $4, '10000000146', true)
       RETURNING id`,
      [academic.departmentId, sgkEmail, seedStudent.rows[0].password_hash, `SG${suffix.slice(-6)}`],
    );
    createdUserIds.push(insertedUser.rows[0].id);

    const insertedInternship = await db.query<{ id: string }>(
      `INSERT INTO internships (department_id, student_id, company_id, status, start_date, end_date)
       VALUES ($1, $2, $3, 'APPROVED_PENDING_SGK', '2025-01-01', '2025-02-01')
       RETURNING id`,
      [academic.departmentId, insertedUser.rows[0].id, companyId],
    );
    const internshipId = insertedInternship.rows[0].id;
    createdInternshipIds.push(internshipId);

    const sgkRow = await db.query<{ id: string }>(
      `INSERT INTO sgk_tracking (internship_id, status) VALUES ($1, 'PENDING') RETURNING id`,
      [internshipId],
    );
    const trackingId = sgkRow.rows[0].id;

    const formData = new FormData();
    formData.append(
      'file',
      new Blob([VALID_MINIMAL_PDF], { type: 'application/pdf' }),
      'sgk-atomic.pdf',
    );
    const completeRes = await fetch(`${BASE_URL}/api/v1/sgk/${trackingId}/complete`, {
      method: 'POST',
      headers: { Cookie: staff.cookies, 'X-CSRF-Token': staff.csrf },
      body: formData,
    });
    expect(completeRes.status).toBe(201);
    const completed = await completeRes.json();
    expect(completed).toMatchObject({
      id: trackingId,
      internshipId,
      status: 'ACTIVE',
    });

    const stateCheck = await db.query<{ sgk_status: string; int_status: string }>(
      `SELECT s.status AS sgk_status, i.status AS int_status
       FROM sgk_tracking s
       JOIN internships i ON i.id = s.internship_id
       WHERE s.id = $1`,
      [trackingId],
    );
    expect(stateCheck.rows[0]).toEqual({
      sgk_status: 'ACTIVE',
      int_status: 'ONGOING',
    });

    // DTO validation checks on academic profile and system-config
    const badProfile = await fetch(`${BASE_URL}/api/v1/academic/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: academic.cookies,
        'X-CSRF-Token': academic.csrf,
      },
      body: JSON.stringify({ phone: 12345 }),
    });
    expect(badProfile.status).toBe(400);

    const badOverride = await fetch(`${BASE_URL}/api/v1/system-configs/override`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: admin.cookies,
        'X-CSRF-Token': admin.csrf,
      },
      body: JSON.stringify({ departmentId: 'not-a-uuid', key: '', value: '' }),
    });
    expect(badOverride.status).toBe(400);

    // Employer token lifecycle validation gate: unused EVALUATION token for ONGOING internship returns 409
    const plainEvalToken = `f07-lifecycle-token-${suffix}`;
    const evalTokenHash = createHash('sha256').update(plainEvalToken).digest('hex');
    await db.query(
      `INSERT INTO employer_tokens (token_hash, internship_id, "tokenType", expires_at, is_used, created_at)
       VALUES ($1, $2, 'EVALUATION', NOW() + INTERVAL '7 days', false, NOW())`,
      [evalTokenHash, internshipId],
    );
    const validateBlocked = await fetch(
      `${BASE_URL}/employer-evaluation/validate?token=${encodeURIComponent(plainEvalToken)}`,
    );
    expect(validateBlocked.status).toBe(409);

    const dailyLogsBlocked = await fetch(
      `${BASE_URL}/employer-evaluation/daily-logs?token=${encodeURIComponent(plainEvalToken)}`,
    );
    expect(dailyLogsBlocked.status).toBe(409);
  });
});
