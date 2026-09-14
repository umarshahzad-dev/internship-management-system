import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { Client } from 'pg';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

describe('C1: Logbook Submission (Complete Internship) Integration Test', () => {
  let dbClient: Client;
  let studentCookies = '';
  let studentCsrfToken = '';
  let testInternshipId = '';
  let studentEmail = '';
  let targetEvaluationEmail = '';
  let originalEndDate = '';

  beforeAll(async () => {
    dbClient = new Client({
      host: process.env.DB_HOST || 'db',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'secure_postgres_password',
      database: process.env.DB_NAME || 'imas',
    });
    await dbClient.connect();

    // Select an ONGOING internship
    const ongoingRes = await dbClient.query(
      `SELECT i.id, i.end_date, i.supervisor, u.email as student_email, c.contact_email 
       FROM internships i 
       JOIN users u ON i.student_id = u.id 
       JOIN companies c ON i.company_id = c.id 
       WHERE i.status = 'ONGOING' 
       ORDER BY i.created_at ASC 
       LIMIT 1`,
    );
    expect(ongoingRes.rows.length).toBeGreaterThan(0);
    testInternshipId = ongoingRes.rows[0].id;
    originalEndDate = ongoingRes.rows[0].end_date;
    studentEmail = ongoingRes.rows[0].student_email;
    const supervisor = ongoingRes.rows[0].supervisor;
    targetEvaluationEmail = (supervisor && supervisor.email) ? supervisor.email.trim() : ongoingRes.rows[0].contact_email;

    // Ensure the internship is in ONGOING status and end_date has arrived
    await dbClient.query(
      `UPDATE internships SET status = 'ONGOING', locked = false, end_date = '2026-09-10' WHERE id = $1`,
      [testInternshipId],
    );

    // Insert a dummy unused prior token to verify invalidation
    await dbClient.query(
      `INSERT INTO employer_tokens (token_hash, internship_id, "tokenType", expires_at, is_used, created_at)
       VALUES ('prior_dummy_hash_${Date.now()}', $1, 'EVALUATION', NOW() + INTERVAL '5 days', false, NOW())
       ON CONFLICT (token_hash) DO NOTHING`,
      [testInternshipId],
    );
  });

  afterAll(async () => {
    if (dbClient) {
      if (testInternshipId) {
        await dbClient.query(
          `UPDATE internships SET status = 'ONGOING', locked = false, end_date = $2 WHERE id = $1`,
          [testInternshipId, originalEndDate],
        );
      }
      await dbClient.end();
    }
  });

  it('1. Student logs in successfully', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: studentEmail, password: 'Test1234' }),
    });

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.user.role).toBe('STUDENT');
    studentCsrfToken = data.csrfToken;

    const rawCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    studentCookies = rawCookies.map((c: string) => c.split(';')[0]).join('; ');
  });

  it('2. Student submits logbook via POST /api/v1/internships/:id/complete -> triggers atomic completion', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/internships/${testInternshipId}/complete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: studentCookies,
        'x-csrf-token': studentCsrfToken,
      },
    });

    expect([200, 201]).toContain(res.status);
    const body = await res.json();
    expect(body.success).toBe(true);

    // (a) Assert status is PENDING_EVALUATION in DB
    const internshipRes = await dbClient.query(
      `SELECT status FROM internships WHERE id = $1`,
      [testInternshipId],
    );
    expect(internshipRes.rows.length).toBe(1);
    expect(internshipRes.rows[0].status).toBe('PENDING_EVALUATION');

    // (b) Assert a fresh active EmployerToken row exists (15 days expiry, unused)
    const tokenRes = await dbClient.query(
      `SELECT * FROM employer_tokens WHERE internship_id = $1 AND is_used = false`,
      [testInternshipId],
    );
    expect(tokenRes.rows.length).toBe(1);
    const tokenRow = tokenRes.rows[0];
    expect(tokenRow.tokenType || tokenRow.token_type).toBe('EVALUATION');
    expect(tokenRow.is_used).toBe(false);
    expect(tokenRow.consumed_at).toBeNull();
    const expiry = new Date(tokenRow.expires_at).getTime();
    const now = Date.now();
    // Expiry should be roughly 15 days in future (between 14 and 16 days)
    const daysUntilExpiry = (expiry - now) / (1000 * 60 * 60 * 24);
    expect(daysUntilExpiry).toBeGreaterThan(14);
    expect(daysUntilExpiry).toBeLessThanOrEqual(16);

    // Assert prior dummy token was invalidated (is_used = true)
    const priorTokensRes = await dbClient.query(
      `SELECT * FROM employer_tokens WHERE internship_id = $1 AND is_used = true`,
      [testInternshipId],
    );
    expect(priorTokensRes.rows.length).toBeGreaterThanOrEqual(1);

    // (c) Assert an outbox row exists with subject/target matching targetEvaluationEmail
    const outboxRes = await dbClient.query(
      `SELECT * FROM notification_outbox WHERE recipient_email = $1 ORDER BY created_at DESC LIMIT 1`,
      [targetEvaluationEmail],
    );
    expect(outboxRes.rows.length).toBe(1);
    const outboxRow = outboxRes.rows[0];
    expect(outboxRow.recipient_email).toBe(targetEvaluationEmail);
    expect(outboxRow.subject).toBe('Öğrenci Staj Değerlendirme Anketi');
    expect(outboxRow.body).toContain('/employer/evaluate/');
    expect(['PENDING', 'SENT']).toContain(outboxRow.status);
  });
});
