import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHash, randomUUID } from 'node:crypto';
import * as Minio from 'minio';
import { Client } from 'pg';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

describe('Employer evaluation daily-log attachment HTTP flow', () => {
  let dbClient: Client;
  let token = '';
  let tokenHash = '';
  let ownedInternshipId = '';
  let priorOwnedStatus = '';
  let ownedStorageKey = '';
  let minioClient: Minio.Client | null = null;
  let logId = '';
  let foreignLogId = '';
  let noAttachmentLogId = '';

  beforeAll(async () => {
    dbClient = new Client({
      host: process.env.DB_HOST || 'db',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'imas',
      password: process.env.DB_PASSWORD || 'secure_postgres_password',
      database: process.env.DB_NAME || 'imas_test',
    });
    await dbClient.connect();

    const internships = await dbClient.query(
      `SELECT internship.id, internship.student_id, internship.status, student.email
       FROM users student
       CROSS JOIN LATERAL (
         SELECT id, student_id, status FROM internships
         WHERE student_id = student.id ORDER BY created_at LIMIT 1
       ) internship
       WHERE student.email IN ('student.c1@example.com', 'student.se1@example.com')
       ORDER BY student.email`,
    );
    expect(internships.rows).toHaveLength(2);
    const student = await dbClient.query(`SELECT id FROM users WHERE email = 'student.c1@example.com'`);
    expect(student.rows).toHaveLength(1);
    const ownedRow = internships.rows.find((row) => row.email === 'student.c1@example.com');
    ownedInternshipId = ownedRow?.id as string;
    priorOwnedStatus = ownedRow?.status as string;
    const foreignInternshipId = internships.rows.find((row) => row.email === 'student.se1@example.com')?.id as string;
    expect(ownedInternshipId).toBeTruthy();
    expect(foreignInternshipId).toBeTruthy();
    await dbClient.query(
      `UPDATE internships SET status = 'PENDING_EVALUATION' WHERE id = $1`,
      [ownedInternshipId],
    );

    token = `employer-attachment-${randomUUID()}`;
    tokenHash = createHash('sha256').update(token).digest('hex');
    await dbClient.query(
      `INSERT INTO employer_tokens (token_hash, internship_id, "tokenType", expires_at, is_used)
       VALUES ($1, $2, 'EVALUATION', NOW() + INTERVAL '1 day', false)`,
      [tokenHash, ownedInternshipId],
    );
    ownedStorageKey = `employer-attachment-test/${randomUUID()}.pdf`;
    minioClient = new Minio.Client({
      endPoint: process.env.MINIO_ENDPOINT || '127.0.0.1',
      port: Number(process.env.MINIO_PORT) || 19010,
      useSSL: process.env.MINIO_USE_SSL === 'true',
      accessKey: process.env.MINIO_ACCESS_KEY || 'imas_test_minio',
      secretKey: process.env.MINIO_SECRET_KEY || 'imas_test_minio_secret',
    });
    const bucket = process.env.MINIO_BUCKET || 'imas-test-storage';
    await minioClient.putObject(
      bucket,
      ownedStorageKey,
      Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n'),
    );
    const ownedLog = await dbClient.query(
      `INSERT INTO daily_logs (internship_id, log_date, content, attachment_storage_key)
       VALUES ($1, '2040-01-01', 'synthetic employer attachment fixture', $2) RETURNING id`,
      [ownedInternshipId, ownedStorageKey],
    );
    logId = ownedLog.rows[0].id;
    const foreignLog = await dbClient.query(
      `INSERT INTO daily_logs (internship_id, log_date, content, attachment_storage_key)
       VALUES ($1, '2040-01-02', 'synthetic foreign attachment fixture', $2) RETURNING id`,
      [foreignInternshipId, `employer-attachment-test/${randomUUID()}.pdf`],
    );
    foreignLogId = foreignLog.rows[0].id;
    const noAttachment = await dbClient.query(
      `INSERT INTO daily_logs (internship_id, log_date, content, attachment_storage_key)
       VALUES ($1, '2040-01-03', 'synthetic unattached fixture', NULL) RETURNING id`,
      [ownedInternshipId],
    );
    noAttachmentLogId = noAttachment.rows[0].id;
  });

  afterAll(async () => {
    if (!dbClient) return;
    if (logId || foreignLogId || noAttachmentLogId) {
      await dbClient.query(
        `DELETE FROM daily_logs WHERE id = ANY($1::uuid[])`,
        [[logId, foreignLogId, noAttachmentLogId].filter(Boolean)],
      );
    }
    if (minioClient && ownedStorageKey) {
      await minioClient.removeObject(
        process.env.MINIO_BUCKET || 'imas-test-storage',
        ownedStorageKey,
      ).catch(() => undefined);
    }
    if (tokenHash) await dbClient.query(`DELETE FROM employer_tokens WHERE token_hash = $1`, [tokenHash]);
    if (ownedInternshipId && priorOwnedStatus) {
      await dbClient.query(`UPDATE internships SET status = $1 WHERE id = $2`, [priorOwnedStatus, ownedInternshipId]);
    }
    await dbClient.end();
  });

  it('serves the scoped PDF with the existing inline headers and placeholder fallback bytes', async () => {
    const response = await fetch(
      `${BASE_URL}/employer-evaluation/daily-logs/${logId}/attachment?token=${encodeURIComponent(token)}`,
    );
    expect(response.status, await response.clone().text()).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(response.headers.get('content-disposition')).toBe('inline; filename="gunluk_ek_2040-01-01.pdf"');
    const bytes = await response.arrayBuffer();
    expect(bytes.byteLength).toBeGreaterThan(0);
    expect(response.headers.get('content-length')).toBe(String(bytes.byteLength));
  });

  it('returns not found for a log from another internship before reading its object', async () => {
    const response = await fetch(
      `${BASE_URL}/employer-evaluation/daily-logs/${foreignLogId}/attachment?token=${encodeURIComponent(token)}`,
    );
    expect(response.status).toBe(404);
  });

  it('returns not found when the scoped log has no attachment', async () => {
    const response = await fetch(
      `${BASE_URL}/employer-evaluation/daily-logs/${noAttachmentLogId}/attachment?token=${encodeURIComponent(token)}`,
    );
    expect(response.status).toBe(404);
  });

  it('requires a token before invoking the attachment operation', async () => {
    const response = await fetch(
      `${BASE_URL}/employer-evaluation/daily-logs/${logId}/attachment`,
    );
    expect(response.status, await response.clone().text()).toBe(400);
  });

  it('rejects an invalid token', async () => {
    const response = await fetch(
      `${BASE_URL}/employer-evaluation/daily-logs/${logId}/attachment?token=invalid-${randomUUID()}`,
    );
    expect(response.status).toBe(404);
  });
});
