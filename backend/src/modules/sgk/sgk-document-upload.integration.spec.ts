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

  it('rolls back uploaded SGK state and compensates stored files when SGK history persistence fails', async () => {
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

    const failureContents = '%PDF-1.4\nSGK history failure document';
    await dbClient.query(`
      CREATE OR REPLACE FUNCTION fail_sgk_history_insert()
      RETURNS trigger AS $$
      BEGIN
        RAISE EXCEPTION 'synthetic SGK history persistence failure';
      END;
      $$ LANGUAGE plpgsql;
    `);
    try {
      await dbClient.query(`
        CREATE TRIGGER fail_sgk_history_insert
        BEFORE INSERT ON sgk_status_history
        FOR EACH ROW EXECUTE FUNCTION fail_sgk_history_insert();
      `);

      const failureForm = new FormData();
      failureForm.append(
        'file',
        new Blob([failureContents], { type: 'application/pdf' }),
        'sgk-history-failure.pdf',
      );
      const failedUpload = await fetch(`${BASE_URL}/api/v1/sgk/${trackingId}/document`, {
        method: 'POST',
        headers: { Cookie: staffCookies, 'X-CSRF-Token': csrfToken },
        body: failureForm,
      });
      expect(failedUpload.status).toBe(500);

      const persistedAfterFailure = await dbClient.query<{ status: string; document_path: string }>(
        'SELECT status, document_path FROM sgk_tracking WHERE id = $1',
        [trackingId],
      );
      expect(persistedAfterFailure.rows[0].status).toBe('SUBMITTED');
      expect(persistedAfterFailure.rows[0].document_path).toBe(returnedPaths[1]);

      const historyAfterFailure = await dbClient.query<{ count: string }>(
        'SELECT count(*)::text AS count FROM sgk_status_history WHERE sgk_tracking_id = $1',
        [trackingId],
      );
      expect(Number(historyAfterFailure.rows[0].count)).toBe(initialHistoryCount + 2);

      const persistedFileResponse = await fetch(`${BASE_URL}/api/v1/sgk/${trackingId}/document`, {
        headers: { Cookie: staffCookies },
      });
      expect(persistedFileResponse.status).toBe(200);
      expect(Buffer.from(await persistedFileResponse.arrayBuffer())).toEqual(Buffer.from(documentContents));
    } finally {
      await dbClient.query('DROP TRIGGER IF EXISTS fail_sgk_history_insert ON sgk_status_history');
      await dbClient.query('DROP FUNCTION IF EXISTS fail_sgk_history_insert()');
    }

    const beforeActivation = await dbClient.query<{
      internship_id: string;
      status: string;
      internship_status: string;
      document_path: string;
    }>(
      `SELECT tracking.internship_id, tracking.status, tracking.document_path,
              internship.status AS internship_status
       FROM sgk_tracking tracking
       JOIN internships internship ON internship.id = tracking.internship_id
       WHERE tracking.id = $1`,
      [trackingId],
    );
    expect(beforeActivation.rows[0]).toMatchObject({
      status: 'SUBMITTED',
      internship_status: 'APPROVED_PENDING_SGK',
    });
    const sgkHistoryBeforeActivation = await dbClient.query<{ count: string }>(
      'SELECT count(*)::text AS count FROM sgk_status_history WHERE sgk_tracking_id = $1',
      [trackingId],
    );
    const internshipHistoryBeforeActivation = await dbClient.query<{ count: string }>(
      'SELECT count(*)::text AS count FROM internship_status_history WHERE internship_id = $1',
      [beforeActivation.rows[0].internship_id],
    );

    await dbClient.query(`
      CREATE OR REPLACE FUNCTION fail_sgk_internship_history_insert()
      RETURNS trigger AS $$
      BEGIN
        RAISE EXCEPTION 'synthetic internship history persistence failure';
      END;
      $$ LANGUAGE plpgsql;
    `);
    try {
      await dbClient.query(`
        CREATE TRIGGER fail_sgk_internship_history_insert
        BEFORE INSERT ON internship_status_history
        FOR EACH ROW EXECUTE FUNCTION fail_sgk_internship_history_insert();
      `);

      const failedActivation = await fetch(`${BASE_URL}/api/v1/sgk/${trackingId}/status`, {
        method: 'PATCH',
        headers: {
          Cookie: staffCookies,
          'X-CSRF-Token': csrfToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'ACTIVE' }),
      });
      expect(failedActivation.status).toBe(500);

      const stateAfterFailedActivation = await dbClient.query<{
        status: string;
        internship_status: string;
      }>(
        `SELECT tracking.status, internship.status AS internship_status
         FROM sgk_tracking tracking
         JOIN internships internship ON internship.id = tracking.internship_id
         WHERE tracking.id = $1`,
        [trackingId],
      );
      expect(stateAfterFailedActivation.rows[0]).toEqual({
        status: 'SUBMITTED',
        internship_status: 'APPROVED_PENDING_SGK',
      });

      const sgkHistoryAfterFailure = await dbClient.query<{ count: string }>(
        'SELECT count(*)::text AS count FROM sgk_status_history WHERE sgk_tracking_id = $1',
        [trackingId],
      );
      const internshipHistoryAfterFailure = await dbClient.query<{ count: string }>(
        'SELECT count(*)::text AS count FROM internship_status_history WHERE internship_id = $1',
        [beforeActivation.rows[0].internship_id],
      );
      expect(sgkHistoryAfterFailure.rows[0].count).toBe(
        sgkHistoryBeforeActivation.rows[0].count,
      );
      expect(internshipHistoryAfterFailure.rows[0].count).toBe(
        internshipHistoryBeforeActivation.rows[0].count,
      );
    } finally {
      await dbClient.query(
        'DROP TRIGGER IF EXISTS fail_sgk_internship_history_insert ON internship_status_history',
      );
      await dbClient.query('DROP FUNCTION IF EXISTS fail_sgk_internship_history_insert()');
    }

    const activated = await fetch(`${BASE_URL}/api/v1/sgk/${trackingId}/status`, {
      method: 'PATCH',
      headers: {
        Cookie: staffCookies,
        'X-CSRF-Token': csrfToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status: 'ACTIVE' }),
    });
    expect(activated.status).toBe(200);
    expect(await activated.json()).toMatchObject({
      id: trackingId,
      internshipId: beforeActivation.rows[0].internship_id,
      status: 'ACTIVE',
      documentPath: beforeActivation.rows[0].document_path,
    });

    const finalState = await dbClient.query<{
      status: string;
      internship_status: string;
    }>(
      `SELECT tracking.status, internship.status AS internship_status
       FROM sgk_tracking tracking
       JOIN internships internship ON internship.id = tracking.internship_id
       WHERE tracking.id = $1`,
      [trackingId],
    );
    expect(finalState.rows[0]).toEqual({
      status: 'ACTIVE',
      internship_status: 'ONGOING',
    });

    const activationHistories = await dbClient.query<{
      from_status: string;
      to_status: string;
      changed_by: string;
    }>(
      `SELECT from_status, to_status, changed_by
       FROM sgk_status_history
       WHERE sgk_tracking_id = $1 AND to_status = 'ACTIVE'`,
      [trackingId],
    );
    expect(activationHistories.rows).toEqual([
      { from_status: 'SUBMITTED', to_status: 'ACTIVE', changed_by: expect.any(String) },
    ]);

    const internshipTransitions = await dbClient.query<{
      from_status: string;
      to_status: string;
      reason: string;
      changed_by: string;
    }>(
      `SELECT from_status, to_status, reason, changed_by
       FROM internship_status_history
       WHERE internship_id = $1 AND to_status = 'ONGOING'`,
      [beforeActivation.rows[0].internship_id],
    );
    expect(internshipTransitions.rows).toEqual([
      {
        from_status: 'APPROVED_PENDING_SGK',
        to_status: 'ONGOING',
        reason: 'SGK kaydı tamamlandı',
        changed_by: activationHistories.rows[0].changed_by,
      },
    ]);
  });
});
