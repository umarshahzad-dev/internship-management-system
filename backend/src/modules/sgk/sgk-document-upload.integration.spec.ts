import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from 'pg';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

interface SgkQueueResponse {
  items: Array<{
    id: string;
    internshipStatus?: string;
  }>;
}

describe('SGK document upload route integration', () => {
  let dbClient: Client;
  let staffCookies = '';
  let csrfToken = '';
  let trackingId = '';
  let initialHistoryCount = 0;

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
      body: JSON.stringify({
        email: 'admin_staff.ai@example.com',
        password: 'Test1234',
      }),
    });
    expect(login.status).toBe(200);
    const loginBody = await login.json();
    csrfToken = loginBody.csrfToken;
    staffCookies = (login.headers.getSetCookie?.() ?? [])
      .map((cookie) => cookie.split(';')[0])
      .join('; ');

    const queueResponse = await fetch(`${BASE_URL}/api/v1/sgk?page=1&pageSize=100`, {
      headers: { Cookie: staffCookies },
    });
    expect(queueResponse.status).toBe(200);
    const queue = (await queueResponse.json()) as SgkQueueResponse;
    const pendingInternship = queue.items.find(
      (item) => item.internshipStatus === 'APPROVED_PENDING_SGK',
    );
    expect(pendingInternship).toBeDefined();
    trackingId = pendingInternship!.id;

    const historyCount = await dbClient.query<{ count: string }>(
      'SELECT count(*)::text AS count FROM sgk_status_history WHERE sgk_tracking_id = $1',
      [trackingId],
    );
    initialHistoryCount = Number(historyCount.rows[0].count);
  });

  afterAll(async () => {
    await dbClient?.end();
  });

  it('uploads through both existing route aliases and persists each submission', async () => {
    const returnedPaths: string[] = [];
    const documentContents = '%PDF-1.4\nSGK test document';

    for (const route of ['upload', 'document']) {
      const formData = new FormData();
      formData.append(
        'file',
        new Blob([documentContents], { type: 'application/pdf' }),
        'sgk-evidence.pdf',
      );

      const response = await fetch(`${BASE_URL}/api/v1/sgk/${trackingId}/${route}`, {
        method: 'POST',
        headers: { Cookie: staffCookies, 'X-CSRF-Token': csrfToken },
        body: formData,
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result).toMatchObject({ id: trackingId, status: 'SUBMITTED' });
      expect(typeof result.documentPath).toBe('string');
      returnedPaths.push(result.documentPath);
    }

    const tracking = await dbClient.query<{ status: string; document_path: string }>(
      'SELECT status, document_path FROM sgk_tracking WHERE id = $1',
      [trackingId],
    );
    expect(tracking.rows[0]).toMatchObject({
      status: 'SUBMITTED',
      document_path: returnedPaths[1],
    });

    const historyCount = await dbClient.query<{ count: string }>(
      'SELECT count(*)::text AS count FROM sgk_status_history WHERE sgk_tracking_id = $1',
      [trackingId],
    );
    expect(Number(historyCount.rows[0].count)).toBe(initialHistoryCount + 2);

    const downloadResponse = await fetch(`${BASE_URL}/api/v1/sgk/${trackingId}/document`, {
      headers: { Cookie: staffCookies },
    });
    expect(downloadResponse.status).toBe(200);
    expect(downloadResponse.headers.get('content-type')).toContain('application/pdf');
    expect(downloadResponse.headers.get('content-disposition')).toBe(
      `attachment; filename="sgk-${trackingId}.pdf"`,
    );
    const downloadedContents = Buffer.from(await downloadResponse.arrayBuffer());
    expect(downloadedContents).toEqual(Buffer.from(documentContents));
  });
});
