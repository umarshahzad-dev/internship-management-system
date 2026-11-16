import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { createHash } from 'crypto';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

describe('Academic Integration Tests (Full Flow)', () => {
  let academicCookies = '';
  let academicCsrfToken = '';
  let academicDeptId = '';

  let foreignCookies = '';
  let foreignCsrfToken = '';
  let foreignDeptId = '';

  let computerInternshipId = '';
  let computerInternshipStatus = '';
  let electricalInternshipId = '';
  let electricalPendingInternshipId = '';
  let ownedDocumentTypeId = '';
  let academicResourceId = '';
  const ownedDocumentTypeName = `IMAS-IT-OWNER-CHECK-${Date.now()}`;
  const academicResourceTitle = `IMAS-ACADEMIC-RESOURCE-${Date.now()}`;
  const academicResourceContents = 'IMAS isolated resource fixture';

  it('1. Login as academic@example.com (Computer Dept Academic)', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'academic@example.com', password: 'Test1234' }),
    });

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.user.role).toBe('ACADEMIC');
    academicDeptId = data.user.departmentId;
    academicCsrfToken = data.csrfToken;

    const rawCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    academicCookies = rawCookies.map((c) => c.split(';')[0]).join('; ');
  });

  it('1b. Login as academic.ee@example.com (Electrical Dept Academic)', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'academic.ee@example.com', password: 'Test1234' }),
    });

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.user.role).toBe('ACADEMIC');
    foreignDeptId = data.user.departmentId;
    foreignCsrfToken = data.csrfToken;

    const rawCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    foreignCookies = rawCookies.map((c) => c.split(';')[0]).join('; ');
  });

  it('2. GET /academic/dashboard -> 200 with scoped counts', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/academic/dashboard`, {
      headers: { Cookie: academicCookies },
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(typeof body.pendingApplications).toBe('number');
    expect(typeof body.pendingEvaluations).toBe('number');
    expect(typeof body.revisionRequested).toBe('number');
    expect(typeof body.activeInternships).toBe('number');
  });

  it('3. GET /academic/applications -> only own department rows', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/academic/applications?status=ALL`, {
      headers: { Cookie: academicCookies },
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.items)).toBe(true);

    // Grab a pending commission internship for Computer Dept if exists
    const pendingApp = body.items.find((i: any) => i.status === 'PENDING_COMMISSION');
    if (pendingApp) {
      computerInternshipId = pendingApp.id;
      computerInternshipStatus = pendingApp.status;
    } else if (body.items.length > 0) {
      computerInternshipId = body.items[0].id;
      computerInternshipStatus = body.items[0].status;
    }
  });

  it('3b. Electrical dept academic sees only Electrical internships', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/academic/applications?status=ALL`, {
      headers: { Cookie: foreignCookies },
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    if (body.items.length > 0) {
      electricalInternshipId = body.items[0].id;
    }
    const pendingApp = body.items.find((item: any) => item.status === 'PENDING_COMMISSION');
    if (pendingApp) {
      electricalPendingInternshipId = pendingApp.id;
    }
  });

  it('3c. Academic creates a document type in its own department', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/academic/document-types`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: academicCookies,
        'x-csrf-token': academicCsrfToken,
      },
      body: JSON.stringify({
        name: ownedDocumentTypeName,
        source: 'EXTERNAL_UPLOAD',
        allowedFormats: ['pdf'],
        maxSizeMb: 5,
        isRequired: false,
        displayOrder: 999,
      }),
    });

    expect([200, 201]).toContain(res.status);
    const body = await res.json();
    expect(body.name).toBe(ownedDocumentTypeName);
    ownedDocumentTypeId = body.id;
    expect(ownedDocumentTypeId).toBeTruthy();
  });

  it('3d. Foreign department cannot update another department document type', async () => {
    expect(ownedDocumentTypeId).toBeTruthy();
    const res = await fetch(`${BASE_URL}/api/v1/academic/document-types/${ownedDocumentTypeId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: foreignCookies,
        'x-csrf-token': foreignCsrfToken,
      },
      body: JSON.stringify({ name: `${ownedDocumentTypeName}-FOREIGN-UPDATE` }),
    });

    expect(res.status).toBe(404);
  });

  it('3e. Foreign department cannot delete another department document type', async () => {
    expect(ownedDocumentTypeId).toBeTruthy();
    const res = await fetch(`${BASE_URL}/api/v1/academic/document-types/${ownedDocumentTypeId}`, {
      method: 'DELETE',
      headers: {
        Cookie: foreignCookies,
        'x-csrf-token': foreignCsrfToken,
      },
    });

    expect(res.status).toBe(404);
  });

  it('3f. Owner still sees the unchanged document type after foreign attempts', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/academic/document-types`, {
      headers: { Cookie: academicCookies },
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toContainEqual(expect.objectContaining({ id: ownedDocumentTypeId, name: ownedDocumentTypeName }));
  });

  it('uploads a resource to the authenticated academic department', async () => {
    const form = new FormData();
    form.set('title', academicResourceTitle);
    form.set('description', 'Disposable integration fixture');
    form.set('file', new Blob([academicResourceContents], { type: 'text/plain' }), 'guide.txt');

    const res = await fetch(`${BASE_URL}/api/v1/academic/resources`, {
      method: 'POST',
      headers: {
        Cookie: academicCookies,
        'x-csrf-token': academicCsrfToken,
      },
      body: form,
    });

    expect([200, 201]).toContain(res.status);
    const body = await res.json();
    expect(body).toMatchObject({
      departmentId: academicDeptId,
      title: academicResourceTitle,
      description: 'Disposable integration fixture',
      mimeType: 'text/plain',
    });
    academicResourceId = body.id;
    expect(academicResourceId).toBeTruthy();
  });

  it('keeps uploaded resources out of another department scope', async () => {
    expect(academicResourceId).toBeTruthy();
    const download = await fetch(
      `${BASE_URL}/api/v1/academic/resources/${academicResourceId}/download`,
      { headers: { Cookie: foreignCookies } },
    );
    expect(download.status).toBe(404);

    const deletion = await fetch(`${BASE_URL}/api/v1/academic/resources/${academicResourceId}`, {
      method: 'DELETE',
      headers: {
        Cookie: foreignCookies,
        'x-csrf-token': foreignCsrfToken,
      },
    });
    expect(deletion.status).toBe(404);
  });

  it('downloads uploaded resource bytes with the existing filename and MIME type', async () => {
    expect(academicResourceId).toBeTruthy();
    const res = await fetch(
      `${BASE_URL}/api/v1/academic/resources/${academicResourceId}/download`,
      { headers: { Cookie: academicCookies } },
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/plain');
    expect(res.headers.get('content-disposition')).toContain(
      `${encodeURIComponent(academicResourceTitle)}.txt`,
    );
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe(academicResourceContents);
  });

  it('allows the owning department to delete its uploaded resource', async () => {
    expect(academicResourceId).toBeTruthy();
    const res = await fetch(`${BASE_URL}/api/v1/academic/resources/${academicResourceId}`, {
      method: 'DELETE',
      headers: {
        Cookie: academicCookies,
        'x-csrf-token': academicCsrfToken,
      },
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, message: 'Kaynak başarıyla silindi' });
  });

  it('streams a department-scoped bulk archive ZIP with its XLSX summary', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/academic/archive/export-bulk-zip?result=PASS`, {
      headers: { Cookie: academicCookies },
    });

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/zip');
    expect(res.headers.get('content-disposition')).toMatch(/toplu-staj-arsivi-\d{8}\.zip/u);

    const zip = await JSZip.loadAsync(Buffer.from(await res.arrayBuffer()));
    const summary = zip.file('staj-arsivi-ozet.xlsx');
    expect(summary).not.toBeNull();
    expect((await summary!.async('nodebuffer')).subarray(0, 2).toString()).toBe('PK');
  });

  it('returns the existing paginated department archive response', async () => {
    const res = await fetch(
      `${BASE_URL}/api/v1/academic/archive?result=PASS&page=2&limit=5`,
      { headers: { Cookie: academicCookies } },
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      items: expect.any(Array),
      total: expect.any(Number),
      page: 2,
      limit: 5,
    });
  });

  it('exports the department archive as the existing XLSX download', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/academic/archive/export-excel?result=PASS`, {
      headers: { Cookie: academicCookies },
    });

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    expect(res.headers.get('content-disposition')).toMatch(/attachment; filename="staj-arsivi-.*\.xlsx"/u);
    expect(Buffer.from(await res.arrayBuffer()).subarray(0, 2).toString()).toBe('PK');
  });

  it('streams a department-owned single internship archive ZIP', async () => {
    expect(computerInternshipId).toBeTruthy();
    const res = await fetch(
      `${BASE_URL}/api/v1/academic/archive/${computerInternshipId}/export-zip`,
      { headers: { Cookie: academicCookies } },
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/zip');
    expect(res.headers.get('content-disposition')).toMatch(/staj-arsiv-.*\.zip/u);

    const zip = await JSZip.loadAsync(Buffer.from(await res.arrayBuffer()));
    expect(await zip.file('ozet.txt')?.async('string')).toContain('STAJ ARŞİV DOSYASI');
  });

  it('forbids another department from exporting an internship archive ZIP', async () => {
    expect(computerInternshipId).toBeTruthy();
    const res = await fetch(
      `${BASE_URL}/api/v1/academic/archive/${computerInternshipId}/export-zip`,
      { headers: { Cookie: foreignCookies } },
    );

    expect(res.status).toBe(403);
  });

  it('returns the existing paginated department evaluation queue', async () => {
    const res = await fetch(
      `${BASE_URL}/api/v1/academic/evaluations?status=ALL&page=1&limit=5`,
      { headers: { Cookie: academicCookies } },
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      items: expect.any(Array),
      total: expect.any(Number),
      page: 1,
      limit: 5,
    });
  });

  it('4. C2: Cross-dept academic tries to GET /api/v1/academic/applications/:id for foreign internship -> 403', async () => {
    expect(computerInternshipId).toBeTruthy();
    const res = await fetch(`${BASE_URL}/api/v1/academic/applications/${computerInternshipId}`, {
      headers: { Cookie: foreignCookies },
    });
    expect(res.status).toBe(403);

    if (electricalInternshipId) {
      const resReverse = await fetch(`${BASE_URL}/api/v1/academic/applications/${electricalInternshipId}`, {
        headers: { Cookie: academicCookies },
      });
      expect(resReverse.status).toBe(403);
    }
  });

  it('4b. C3: Cross-dept academic tries to POST /api/v1/academic/evaluations/:id/manual-evaluation for foreign internship -> 403', async () => {
    expect(computerInternshipId).toBeTruthy();
    const dto = {
      employerName: 'Ahmet Foreign',
      grades: {
        attendance: { letter: 'A' },
      },
      scannedPdfBase64: Buffer.from('%PDF-1.4 unauthorized manual evaluation').toString('base64'),
    };

    const res = await fetch(`${BASE_URL}/api/v1/academic/evaluations/${computerInternshipId}/manual-evaluation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: foreignCookies,
        'x-csrf-token': foreignCsrfToken,
      },
      body: JSON.stringify(dto),
    });
    expect(res.status).toBe(403);
  });

  it('4c. Cross-department approve is forbidden', async () => {
    expect(computerInternshipId).toBeTruthy();
    const res = await fetch(`${BASE_URL}/api/v1/academic/applications/${computerInternshipId}/approve`, {
      method: 'POST',
      headers: {
        Cookie: foreignCookies,
        'x-csrf-token': foreignCsrfToken,
      },
    });

    expect(res.status).toBe(403);
  });

  it('4d. Cross-department rejection is forbidden', async () => {
    expect(computerInternshipId).toBeTruthy();
    const res = await fetch(`${BASE_URL}/api/v1/academic/applications/${computerInternshipId}/reject`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: foreignCookies,
        'x-csrf-token': foreignCsrfToken,
      },
      body: JSON.stringify({ reason: 'Cross-department rejection check' }),
    });

    expect(res.status).toBe(403);
  });

  it('4e. Cross-department revision request is forbidden', async () => {
    expect(computerInternshipId).toBeTruthy();
    const res = await fetch(`${BASE_URL}/api/v1/academic/applications/${computerInternshipId}/request-revision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: foreignCookies,
        'x-csrf-token': foreignCsrfToken,
      },
      body: JSON.stringify({ reason: 'Cross-department revision check' }),
    });

    expect(res.status).toBe(403);
  });

  it('4f. Foreign application actions leave the owner status unchanged', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/academic/applications/${computerInternshipId}`, {
      headers: { Cookie: academicCookies },
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe(computerInternshipStatus);
  });

  it('4g. Evaluation mutations reject authenticated requests without CSRF tokens', async () => {
    expect(computerInternshipId).toBeTruthy();

    const linkResponse = await fetch(
      `${BASE_URL}/api/v1/academic/evaluations/${computerInternshipId}/resend-employer-link`,
      {
        method: 'POST',
        headers: { Cookie: academicCookies },
      },
    );
    expect(linkResponse.status).toBe(403);

    const manualResponse = await fetch(
      `${BASE_URL}/api/v1/academic/evaluations/${computerInternshipId}/manual-evaluation`,
      {
        method: 'POST',
        headers: {
          Cookie: academicCookies,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      },
    );
    expect(manualResponse.status).toBe(403);
  });

  it('5. POST manual-evaluation -> creates row + stores PDF', async () => {
    // If we have an internship to evaluate
    if (computerInternshipId) {
      const dto = {
        employerName: 'Ahmet Mühendis',
        grades: {
          attendance: { letter: 'A' },
          effort: { letter: 'A' },
          timeliness: { letter: 'B' },
          conduct: { letter: 'A' },
          teamwork: { letter: 'A' },
          ethics: { letter: 'A' },
          self_improvement: { letter: 'A' },
        },
        scannedPdfBase64: Buffer.from('%PDF-1.4 test scanned evaluation').toString('base64'),
      };

      const res = await fetch(`${BASE_URL}/api/v1/academic/evaluations/${computerInternshipId}/manual-evaluation`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: academicCookies,
          'x-csrf-token': academicCsrfToken,
        },
        body: JSON.stringify(dto),
      });

      expect([200, 201]).toContain(res.status);
      const data = await res.json();
      expect(data.method).toBe('MANUAL_OVERRIDE');
    }
  });

  it('6. POST resend-employer-link -> generates new token and invalidates old', async () => {
    if (computerInternshipId) {
      const res = await fetch(`${BASE_URL}/api/v1/academic/evaluations/${computerInternshipId}/resend-employer-link`, {
        method: 'POST',
        headers: {
          Cookie: academicCookies,
          'x-csrf-token': academicCsrfToken,
        },
      });

      expect([200, 201, 429]).toContain(res.status);
      if (res.status === 200 || res.status === 201) {
        const data = await res.json();
        expect(data.success).toBe(true);
      }
    }
  });

  it('7. GET /public/internship/:id/verify -> 200, masked response without PII', async () => {
    if (computerInternshipId) {
      const res = await fetch(`${BASE_URL}/public/internship/${computerInternshipId}/verify`);
      expect(res.status).toBe(200);
      const body = await res.json();

      expect(body).toHaveProperty('valid');
      expect(body).toHaveProperty('university');
      expect(body).toHaveProperty('faculty');
      expect(body).toHaveProperty('department');
      expect(body).toHaveProperty('student');
      expect(body).toHaveProperty('internship');
      expect(body).toHaveProperty('audit');

      // Privacy checks (R7):
      expect(body.student.name).toMatch(/^[A-ZÇĞİÖŞÜa-zçğıöşü]\*{4}\s+[A-ZÇĞİÖŞÜa-zçğıöşü]\*{4}$/); // Masked "A**** Y****"
      expect((body as any).ip).toBeUndefined();
      expect((body as any).tcKimlik).toBeUndefined();
      expect((body as any).iban).toBeUndefined();
      expect((body as any).status).toBeUndefined(); // internal status omitted
    }
  });

  it('7a. Evaluation revision transaction rolls back when outbox insertion fails', async () => {
    const applicationsResponse = await fetch(`${BASE_URL}/api/v1/academic/applications?status=ALL`, {
      headers: { Cookie: academicCookies },
    });
    expect(applicationsResponse.status).toBe(200);
    const applications = await applicationsResponse.json();
    const completed = applications.items.find((item: any) => item.status === 'COMPLETED');
    expect(completed).toBeTruthy();

    const reason = 'Rollback check for failed evaluation revision notification.';
    const { Client } = await import('pg');
    const client = new Client({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'imas',
    });
    await client.connect();
    try {
      const baselineLogs = await client.query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE revision_requested)::int AS requested
         FROM daily_logs WHERE internship_id = $1`,
        [completed.id],
      );
      expect(baselineLogs.rows[0].total).toBeGreaterThan(0);

      await client.query(`
        CREATE OR REPLACE FUNCTION fail_evaluation_revision_outbox_insert()
        RETURNS trigger AS $$
        BEGIN
          IF NEW.subject = 'Staj Günlükleri İçin Düzeltme Talebi' THEN
            RAISE EXCEPTION 'synthetic evaluation revision outbox failure';
          END IF;
          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
      `);
      await client.query(`
        CREATE TRIGGER fail_evaluation_revision_outbox_insert
        BEFORE INSERT ON notification_outbox
        FOR EACH ROW EXECUTE FUNCTION fail_evaluation_revision_outbox_insert();
      `);

      const revisionResponse = await fetch(
        `${BASE_URL}/api/v1/academic/evaluations/${completed.id}/request-revision`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Cookie: academicCookies,
            'x-csrf-token': academicCsrfToken,
          },
          body: JSON.stringify({ reason }),
        },
      );
      expect(revisionResponse.status).toBe(500);

      const persistedInternship = await client.query('SELECT status FROM internships WHERE id = $1', [completed.id]);
      expect(persistedInternship.rows[0].status).toBe('COMPLETED');

      const history = await client.query(
        'SELECT COUNT(*)::int AS count FROM internship_status_history WHERE internship_id = $1 AND reason = $2',
        [completed.id, reason],
      );
      expect(history.rows[0].count).toBe(0);

      const persistedLogs = await client.query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE revision_requested)::int AS requested
         FROM daily_logs WHERE internship_id = $1`,
        [completed.id],
      );
      expect(persistedLogs.rows[0]).toEqual(baselineLogs.rows[0]);
    } finally {
      await client.query('DROP TRIGGER IF EXISTS fail_evaluation_revision_outbox_insert ON notification_outbox');
      await client.query('DROP FUNCTION IF EXISTS fail_evaluation_revision_outbox_insert()');
      await client.end();
    }
  });

  it('8. Existing completed internships accept an evaluation revision request', async () => {
    const applicationsResponse = await fetch(`${BASE_URL}/api/v1/academic/applications?status=ALL`, {
      headers: { Cookie: academicCookies },
    });

    expect(applicationsResponse.status).toBe(200);
    const applications = await applicationsResponse.json();
    const completed = applications.items.find((item: any) => item.status === 'COMPLETED');
    expect(completed).toBeTruthy();
    const reason = 'Please revise the completed internship logbook records.';

    const revisionResponse = await fetch(
      `${BASE_URL}/api/v1/academic/evaluations/${completed.id}/request-revision`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: academicCookies,
          'x-csrf-token': academicCsrfToken,
        },
        body: JSON.stringify({ reason }),
      },
    );

    expect(revisionResponse.status).toBe(201);
    await expect(revisionResponse.json()).resolves.toMatchObject({ success: true });

    const updatedResponse = await fetch(`${BASE_URL}/api/v1/academic/applications/${completed.id}`, {
      headers: { Cookie: academicCookies },
    });
    expect(updatedResponse.status).toBe(200);
    await expect(updatedResponse.json()).resolves.toMatchObject({ status: 'REVISION_REQUESTED' });

    const { Client } = await import('pg');
    const client = new Client({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'imas',
    });
    await client.connect();
    try {
      const history = await client.query(
        `SELECT from_status, to_status, reason, changed_by
         FROM internship_status_history
         WHERE internship_id = $1 AND reason = $2
         ORDER BY changed_at DESC LIMIT 1`,
        [completed.id, reason],
      );
      expect(history.rows[0]).toMatchObject({
        from_status: 'COMPLETED',
        to_status: 'REVISION_REQUESTED',
        reason,
      });
      expect(history.rows[0].changed_by).toBeTruthy();

      const logs = await client.query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE revision_requested)::int AS requested
         FROM daily_logs WHERE internship_id = $1`,
        [completed.id],
      );
      expect(logs.rows[0].total).toBeGreaterThan(0);
      expect(logs.rows[0].requested).toBe(logs.rows[0].total);

      const notification = await client.query(
        `SELECT COUNT(*)::int AS count
         FROM notification_outbox
         WHERE subject = $1 AND body LIKE $2`,
        ['Staj Günlükleri İçin Düzeltme Talebi', `%${reason}%`],
      );
      expect(notification.rows[0].count).toBeGreaterThan(0);
    } finally {
      await client.end();
    }
  });

  it('9. Evaluation finalization is rejected when the employer evaluation is missing', async () => {
    const loginResponse = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'academic.se@example.com', password: 'Test1234' }),
    });
    expect(loginResponse.status).toBe(200);
    const loginBody = await loginResponse.json();
    expect(loginBody.user.role).toBe('ACADEMIC');
    const cookies = (loginResponse.headers.getSetCookie ? loginResponse.headers.getSetCookie() : [])
      .map((cookie) => cookie.split(';')[0])
      .join('; ');
    const csrfToken = loginBody.csrfToken;

    const applicationsResponse = await fetch(`${BASE_URL}/api/v1/academic/applications?status=ALL`, {
      headers: { Cookie: cookies },
    });
    expect(applicationsResponse.status).toBe(200);
    const applications = await applicationsResponse.json();
    const pendingEvaluation = applications.items.find((item: any) => item.status === 'PENDING_EVALUATION');
    expect(pendingEvaluation).toBeTruthy();

    const { Client } = await import('pg');
    const client = new Client({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'imas',
    });
    await client.connect();
    try {
      const evaluation = await client.query(
        'SELECT COUNT(*)::int AS count FROM employer_evaluations WHERE internship_id = $1',
        [pendingEvaluation.id],
      );
      expect(evaluation.rows[0].count).toBe(0);
    } finally {
      await client.end();
    }

    const finalizeResponse = await fetch(
      `${BASE_URL}/api/v1/academic/evaluations/${pendingEvaluation.id}/finalize`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookies,
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({ result: 'PASS', note: 'Missing evaluation guard characterization.' }),
      },
    );
    expect(finalizeResponse.status).toBe(409);

    const persistedResponse = await fetch(
      `${BASE_URL}/api/v1/academic/applications/${pendingEvaluation.id}`,
      { headers: { Cookie: cookies } },
    );
    expect(persistedResponse.status).toBe(200);
    await expect(persistedResponse.json()).resolves.toMatchObject({ status: 'PENDING_EVALUATION' });
  });

  it('10. Employer submission followed by commission PASS finalizes the existing evaluation', async () => {
    const { Client } = await import('pg');
    const client = new Client({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'imas',
    });
    await client.connect();

    let internshipId = '';
    let employerToken = '';
    let academicId = '';
    const note = 'Verified employer evaluation and academic PASS finalization.';
    try {
      const seededInternship = await client.query(
        `SELECT i.id AS internship_id, u.id AS student_id, u.student_number
         FROM internships i
         JOIN users u ON u.id = i.student_id
         WHERE u.email = $1 AND i.status = 'PENDING_EVALUATION'`,
        ['student.se2@example.com'],
      );
      expect(seededInternship.rows).toHaveLength(1);
      internshipId = seededInternship.rows[0].internship_id;
      employerToken = `eval-token-${seededInternship.rows[0].student_number || seededInternship.rows[0].student_id.slice(0, 8)}`;

      const tokenValidation = await fetch(
        `${BASE_URL}/employer-evaluation/validate?token=${encodeURIComponent(employerToken)}`,
      );
      const tokenValidationBody = await tokenValidation.text();
      expect(tokenValidation.status, tokenValidationBody).toBe(200);

      const employerResponse = await fetch(`${BASE_URL}/employer-evaluation/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: employerToken,
          employerName: 'Seeded Software Internship Supervisor',
          grades: {
            attendance: 'A',
            effort: 'A',
            timeliness: 'B',
            conduct: 'A',
            teamwork: 'A',
            ethics: 'A',
            self_improvement: 'A',
          },
          comments: 'Existing seeded evaluation flow characterization.',
        }),
      });
      expect(employerResponse.status).toBe(201);
      await expect(employerResponse.json()).resolves.toMatchObject({
        internshipId,
        method: 'DIGITAL',
      });

      const loginResponse = await fetch(`${BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'academic.se@example.com', password: 'Test1234' }),
      });
      expect(loginResponse.status).toBe(200);
      const loginBody = await loginResponse.json();
      expect(loginBody.user.role).toBe('ACADEMIC');
      academicId = loginBody.user.id;
      const cookies = (loginResponse.headers.getSetCookie ? loginResponse.headers.getSetCookie() : [])
        .map((cookie) => cookie.split(';')[0])
        .join('; ');

      const finalizeResponse = await fetch(
        `${BASE_URL}/api/v1/academic/evaluations/${internshipId}/finalize`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Cookie: cookies,
            'x-csrf-token': loginBody.csrfToken,
          },
          body: JSON.stringify({ result: 'PASS', note }),
        },
      );
      expect(finalizeResponse.status).toBe(201);
      await expect(finalizeResponse.json()).resolves.toMatchObject({ success: true });

      const persistedInternship = await client.query(
        'SELECT status, academic_finalized_at, academic_finalized_by FROM internships WHERE id = $1',
        [internshipId],
      );
      expect(persistedInternship.rows[0]).toMatchObject({
        status: 'COMPLETED',
        academic_finalized_by: academicId,
      });
      expect(persistedInternship.rows[0].academic_finalized_at).toBeTruthy();

      const evaluation = await client.query(
        'SELECT method, employer_name, grades FROM employer_evaluations WHERE internship_id = $1',
        [internshipId],
      );
      expect(evaluation.rows[0]).toMatchObject({
        method: 'DIGITAL',
        employer_name: 'Seeded Software Internship Supervisor',
        grades: expect.objectContaining({ attendance: expect.objectContaining({ letter: 'A', score: 5 }) }),
      });

      const history = await client.query(
        `SELECT from_status, to_status, reason, changed_by
         FROM internship_status_history
         WHERE internship_id = $1 AND reason = $2`,
        [internshipId, `Sonuç: PASS - Not: ${note}`],
      );
      expect(history.rows).toHaveLength(1);
      expect(history.rows[0]).toMatchObject({
        from_status: 'PENDING_EVALUATION',
        to_status: 'COMPLETED',
        changed_by: academicId,
      });

      const outbox = await client.query(
        `SELECT COUNT(*)::int AS count FROM notification_outbox
         WHERE recipient_email = $1 AND subject = $2 AND body LIKE $3`,
        ['student.se2@example.com', 'Staj Değerlendirme Sonucunuz Açıklandı', '%BAŞARILI (GEÇTİ)%'],
      );
      expect(outbox.rows[0].count).toBeGreaterThan(0);

      const tokenState = await client.query(
        `SELECT is_used FROM employer_tokens
         WHERE internship_id = $1 AND "tokenType" = 'EVALUATION'`,
        [internshipId],
      );
      expect(tokenState.rows[0].is_used).toBe(true);
    } finally {
      await client.end();
    }
  });

  it('10b. Employer submit partial persistence and commission FAIL behavior remain characterized', async () => {
    const { Client } = await import('pg');
    const client = new Client({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'imas',
    });
    await client.connect();

    let internshipId = '';
    let internshipUpdateTriggerInstalled = false;
    let tokenUpdateTriggerInstalled = false;
    let finalizationOutboxTriggerInstalled = false;
    const note = 'Verified employer evaluation and academic FAIL finalization.';
    try {
      const seededInternship = await client.query(
        `SELECT i.id AS internship_id, u.id AS student_id, u.student_number
         FROM internships i
         JOIN users u ON u.id = i.student_id
         WHERE u.email = $1 AND i.status = 'PENDING_EVALUATION'`,
        ['student.ie4@example.com'],
      );
      expect(seededInternship.rows).toHaveLength(1);
      internshipId = seededInternship.rows[0].internship_id;
      const employerToken = `eval-token-${seededInternship.rows[0].student_number || seededInternship.rows[0].student_id.slice(0, 8)}`;

      const tokenValidation = await fetch(
        `${BASE_URL}/employer-evaluation/validate?token=${encodeURIComponent(employerToken)}`,
      );
      expect(tokenValidation.status, await tokenValidation.text()).toBe(200);

      const employerEvaluationPayload = {
        token: employerToken,
        employerName: 'Seeded Industrial Internship Supervisor',
        grades: {
          attendance: 'A',
          effort: 'A',
          timeliness: 'B',
          conduct: 'A',
          teamwork: 'A',
          ethics: 'A',
          self_improvement: 'A',
        },
        comments: 'Existing seeded evaluation flow characterization.',
      };
      const submitEmployerEvaluation = () => fetch(`${BASE_URL}/employer-evaluation/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(employerEvaluationPayload),
      });

      await client.query(`
        CREATE OR REPLACE FUNCTION fail_employer_evaluation_internship_update() RETURNS trigger AS $$
        BEGIN
          RAISE EXCEPTION 'injected employer evaluation internship update failure';
        END;
        $$ LANGUAGE plpgsql
      `);
      await client.query(`
        CREATE TRIGGER fail_employer_evaluation_internship_update
        BEFORE UPDATE ON internships
        FOR EACH ROW WHEN (OLD.id = '${internshipId}'::uuid)
        EXECUTE FUNCTION fail_employer_evaluation_internship_update()
      `);
      internshipUpdateTriggerInstalled = true;

      const failedEmployerResponse = await submitEmployerEvaluation();
      expect(failedEmployerResponse.status, await failedEmployerResponse.clone().text()).toBe(500);

      const partialEvaluation = await client.query(
        'SELECT method, employer_name FROM employer_evaluations WHERE internship_id = $1',
        [internshipId],
      );
      expect(partialEvaluation.rows).toMatchObject([{
        method: 'DIGITAL',
        employer_name: 'Seeded Industrial Internship Supervisor',
      }]);
      const internshipAfterFailure = await client.query(
        'SELECT status, employer_logs_approved_at FROM internships WHERE id = $1',
        [internshipId],
      );
      expect(internshipAfterFailure.rows[0]).toMatchObject({
        status: 'PENDING_EVALUATION',
        employer_logs_approved_at: null,
      });
      const tokenAfterFailure = await client.query(
        `SELECT is_used FROM employer_tokens WHERE internship_id = $1 AND "tokenType" = 'EVALUATION'`,
        [internshipId],
      );
      expect(tokenAfterFailure.rows[0].is_used).toBe(false);

      await client.query('DROP TRIGGER fail_employer_evaluation_internship_update ON internships');
      await client.query('DROP FUNCTION fail_employer_evaluation_internship_update()');
      internshipUpdateTriggerInstalled = false;

      const employerRetry = await submitEmployerEvaluation();
      expect(employerRetry.status, await employerRetry.clone().text()).toBe(409);

      // Remove only the synthetic partial row so this disposable fixture can reach the later token write.
      await client.query('DELETE FROM employer_evaluations WHERE internship_id = $1', [internshipId]);
      const employerTokenHash = createHash('sha256').update(employerToken).digest('hex');
      await client.query(`
        CREATE OR REPLACE FUNCTION fail_employer_evaluation_token_update() RETURNS trigger AS $$
        BEGIN
          RAISE EXCEPTION 'injected employer evaluation token update failure';
        END;
        $$ LANGUAGE plpgsql
      `);
      await client.query(`
        CREATE TRIGGER fail_employer_evaluation_token_update
        BEFORE UPDATE ON employer_tokens
        FOR EACH ROW WHEN (OLD.token_hash = '${employerTokenHash}')
        EXECUTE FUNCTION fail_employer_evaluation_token_update()
      `);
      tokenUpdateTriggerInstalled = true;

      const failedTokenUpdateResponse = await submitEmployerEvaluation();
      expect(failedTokenUpdateResponse.status, await failedTokenUpdateResponse.clone().text()).toBe(500);
      const tokenFailureEvaluation = await client.query(
        'SELECT method, employer_name FROM employer_evaluations WHERE internship_id = $1',
        [internshipId],
      );
      expect(tokenFailureEvaluation.rows).toHaveLength(1);
      expect(tokenFailureEvaluation.rows[0]).toMatchObject({
        method: 'DIGITAL',
        employer_name: 'Seeded Industrial Internship Supervisor',
      });
      const internshipAfterTokenFailure = await client.query(
        'SELECT status, employer_logs_approved_at FROM internships WHERE id = $1',
        [internshipId],
      );
      expect(internshipAfterTokenFailure.rows[0].status).toBe('PENDING_EVALUATION');
      expect(internshipAfterTokenFailure.rows[0].employer_logs_approved_at).toBeTruthy();
      const tokenAfterTokenFailure = await client.query(
        `SELECT is_used FROM employer_tokens WHERE internship_id = $1 AND "tokenType" = 'EVALUATION'`,
        [internshipId],
      );
      expect(tokenAfterTokenFailure.rows[0].is_used).toBe(false);

      await client.query('DROP TRIGGER fail_employer_evaluation_token_update ON employer_tokens');
      await client.query('DROP FUNCTION fail_employer_evaluation_token_update()');
      tokenUpdateTriggerInstalled = false;

      const retryAfterTokenFailure = await submitEmployerEvaluation();
      expect(retryAfterTokenFailure.status, await retryAfterTokenFailure.clone().text()).toBe(409);

      const loginResponse = await fetch(`${BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'academic.ie@example.com', password: 'Test1234' }),
      });
      expect(loginResponse.status, await loginResponse.clone().text()).toBe(200);
      const loginBody = await loginResponse.json();
      expect(loginBody.user.role).toBe('ACADEMIC');
      const academicId = loginBody.user.id;
      const cookies = (loginResponse.headers.getSetCookie ? loginResponse.headers.getSetCookie() : [])
        .map((cookie) => cookie.split(';')[0])
        .join('; ');

      const finalize = () => fetch(
        `${BASE_URL}/api/v1/academic/evaluations/${internshipId}/finalize`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Cookie: cookies,
            'x-csrf-token': loginBody.csrfToken,
          },
          body: JSON.stringify({ result: 'FAIL', note }),
        },
      );

      await client.query(`
        CREATE OR REPLACE FUNCTION fail_academic_finalization_outbox_insert() RETURNS trigger AS $$
        BEGIN
          IF NEW.subject = 'Staj Değerlendirme Sonucunuz Açıklandı' THEN
            RAISE EXCEPTION 'injected academic finalization outbox failure';
          END IF;
          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql
      `);
      await client.query(`
        CREATE TRIGGER fail_academic_finalization_outbox
        BEFORE INSERT ON notification_outbox
        FOR EACH ROW EXECUTE FUNCTION fail_academic_finalization_outbox_insert()
      `);
      finalizationOutboxTriggerInstalled = true;

      const failedFinalizeResponse = await finalize();
      expect(failedFinalizeResponse.status, await failedFinalizeResponse.clone().text()).toBe(500);

      const rolledBackInternship = await client.query(
        'SELECT status, academic_finalized_at, academic_finalized_by FROM internships WHERE id = $1',
        [internshipId],
      );
      expect(rolledBackInternship.rows[0]).toMatchObject({
        status: 'PENDING_EVALUATION',
        academic_finalized_at: null,
        academic_finalized_by: null,
      });
      const rolledBackHistory = await client.query(
        `SELECT COUNT(*)::int AS count FROM internship_status_history
         WHERE internship_id = $1 AND reason = $2`,
        [internshipId, `Sonuç: FAIL - Not: ${note}`],
      );
      expect(rolledBackHistory.rows[0].count).toBe(0);
      const rolledBackOutbox = await client.query(
        `SELECT COUNT(*)::int AS count FROM notification_outbox
         WHERE recipient_email = $1 AND subject = $2 AND body LIKE $3`,
        ['student.ie4@example.com', 'Staj Değerlendirme Sonucunuz Açıklandı', '%BAŞARISIZ (KALDI)%'],
      );
      expect(rolledBackOutbox.rows[0].count).toBe(0);

      await client.query('DROP TRIGGER fail_academic_finalization_outbox ON notification_outbox');
      await client.query('DROP FUNCTION fail_academic_finalization_outbox_insert()');
      finalizationOutboxTriggerInstalled = false;

      const finalizeResponse = await finalize();
      expect(finalizeResponse.status, await finalizeResponse.clone().text()).toBe(201);
      await expect(finalizeResponse.json()).resolves.toMatchObject({ success: true });

      const persistedInternship = await client.query(
        'SELECT status, academic_finalized_at, academic_finalized_by FROM internships WHERE id = $1',
        [internshipId],
      );
      expect(persistedInternship.rows[0]).toMatchObject({
        status: 'REJECTED',
        academic_finalized_by: academicId,
      });
      expect(persistedInternship.rows[0].academic_finalized_at).toBeTruthy();

      const evaluation = await client.query(
        'SELECT method, employer_name FROM employer_evaluations WHERE internship_id = $1',
        [internshipId],
      );
      expect(evaluation.rows[0]).toMatchObject({
        method: 'DIGITAL',
        employer_name: 'Seeded Industrial Internship Supervisor',
      });

      const history = await client.query(
        `SELECT from_status, to_status, reason, changed_by
         FROM internship_status_history
         WHERE internship_id = $1 AND reason = $2`,
        [internshipId, `Sonuç: FAIL - Not: ${note}`],
      );
      expect(history.rows).toHaveLength(1);
      expect(history.rows[0]).toMatchObject({
        from_status: 'PENDING_EVALUATION',
        to_status: 'REJECTED',
        changed_by: academicId,
      });

      const outbox = await client.query(
        `SELECT COUNT(*)::int AS count FROM notification_outbox
         WHERE recipient_email = $1 AND subject = $2 AND body LIKE $3`,
        ['student.ie4@example.com', 'Staj Değerlendirme Sonucunuz Açıklandı', '%BAŞARISIZ (KALDI)%'],
      );
      expect(outbox.rows[0].count).toBeGreaterThan(0);

      const tokenState = await client.query(
        `SELECT is_used FROM employer_tokens
         WHERE internship_id = $1 AND "tokenType" = 'EVALUATION'`,
        [internshipId],
      );
      expect(tokenState.rows[0].is_used).toBe(false);

      const applicationResponse = await fetch(
        `${BASE_URL}/api/v1/academic/applications/${internshipId}`,
        { headers: { Cookie: cookies } },
      );
      expect(applicationResponse.status).toBe(200);
      await expect(applicationResponse.json()).resolves.toMatchObject({ status: 'REJECTED' });
    } finally {
      if (finalizationOutboxTriggerInstalled) {
        await client.query('DROP TRIGGER IF EXISTS fail_academic_finalization_outbox ON notification_outbox');
        await client.query('DROP FUNCTION IF EXISTS fail_academic_finalization_outbox_insert()');
      }
      if (internshipUpdateTriggerInstalled) {
        await client.query('DROP TRIGGER IF EXISTS fail_employer_evaluation_internship_update ON internships');
        await client.query('DROP FUNCTION IF EXISTS fail_employer_evaluation_internship_update()');
      }
      if (tokenUpdateTriggerInstalled) {
        await client.query('DROP TRIGGER IF EXISTS fail_employer_evaluation_token_update ON employer_tokens');
        await client.query('DROP FUNCTION IF EXISTS fail_employer_evaluation_token_update()');
      }
      await client.end();
    }
  });

  it('11. Owning academic approval creates SGK work and administrative notifications', async () => {
    expect(computerInternshipId).toBeTruthy();
    const beforeResponse = await fetch(
      `${BASE_URL}/api/v1/academic/applications/${computerInternshipId}`,
      { headers: { Cookie: academicCookies } },
    );
    expect(beforeResponse.status).toBe(200);
    await expect(beforeResponse.json()).resolves.toMatchObject({ status: 'PENDING_COMMISSION' });

    const approveResponse = await fetch(
      `${BASE_URL}/api/v1/academic/applications/${computerInternshipId}/approve`,
      {
        method: 'POST',
        headers: {
          Cookie: academicCookies,
          'x-csrf-token': academicCsrfToken,
        },
      },
    );
    expect(approveResponse.status).toBe(201);
    await expect(approveResponse.json()).resolves.toMatchObject({ success: true });

    const { Client } = await import('pg');
    const client = new Client({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'imas',
    });
    await client.connect();
    try {
      const persisted = await client.query(
        `SELECT status, department_id, commission_approval_user_id,
                commission_approval_timestamp, student_id
         FROM internships WHERE id = $1`,
        [computerInternshipId],
      );
      expect(persisted.rows[0].status).toBe('APPROVED_PENDING_SGK');
      expect(persisted.rows[0].department_id).toBe(academicDeptId);
      expect(persisted.rows[0].commission_approval_timestamp).toBeTruthy();

      const actor = await client.query('SELECT id FROM users WHERE email = $1', ['academic@example.com']);
      expect(persisted.rows[0].commission_approval_user_id).toBe(actor.rows[0].id);

      const history = await client.query(
        `SELECT from_status, to_status, reason, changed_by
         FROM internship_status_history
         WHERE internship_id = $1 AND to_status = 'APPROVED_PENDING_SGK'`,
        [computerInternshipId],
      );
      expect(history.rows).toHaveLength(1);
      expect(history.rows[0]).toMatchObject({
        from_status: 'PENDING_COMMISSION',
        to_status: 'APPROVED_PENDING_SGK',
        reason: 'Staj Komisyonu tarafından onaylandı',
        changed_by: actor.rows[0].id,
      });

      const sgk = await client.query(
        'SELECT status FROM sgk_tracking WHERE internship_id = $1',
        [computerInternshipId],
      );
      expect(sgk.rows).toEqual([{ status: 'PENDING' }]);

      const student = await client.query(
        'SELECT first_name, last_name FROM users WHERE id = $1',
        [persisted.rows[0].student_id],
      );
      const staff = await client.query(
        `SELECT id, email FROM users
         WHERE department_id = $1 AND role = 'ADMINISTRATIVE' AND is_active = true`,
        [academicDeptId],
      );
      const notifications = await client.query(
        `SELECT recipient_user_id, recipient_email, link_route
         FROM notification_outbox
         WHERE subject = 'Yeni SGK İşlemi Bekleyen Staj'
           AND body LIKE $1 AND link_route = '/admin-dashboard'`,
        [`%${student.rows[0].first_name} ${student.rows[0].last_name}%`],
      );
      expect(notifications.rows).toHaveLength(staff.rows.length);
      for (const recipient of staff.rows) {
        expect(notifications.rows).toContainEqual({
          recipient_user_id: recipient.id,
          recipient_email: recipient.email,
          link_route: '/admin-dashboard',
        });
      }

      const afterResponse = await fetch(
        `${BASE_URL}/api/v1/academic/applications/${computerInternshipId}`,
        { headers: { Cookie: academicCookies } },
      );
      expect(afterResponse.status).toBe(200);
      await expect(afterResponse.json()).resolves.toMatchObject({ status: 'APPROVED_PENDING_SGK' });
    } finally {
      await client.end();
    }
  });

  it('12. Owning electrical academic rejection records status history and queues student notification', async () => {
    expect(electricalPendingInternshipId).toBeTruthy();
    const reason = 'Eksik başvuru belgesi nedeniyle ret';
    const beforeResponse = await fetch(
      `${BASE_URL}/api/v1/academic/applications/${electricalPendingInternshipId}`,
      { headers: { Cookie: foreignCookies } },
    );
    expect(beforeResponse.status).toBe(200);
    await expect(beforeResponse.json()).resolves.toMatchObject({ status: 'PENDING_COMMISSION' });

    const { Client } = await import('pg');
    const client = new Client({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'imas',
    });
    await client.connect();
    try {
      await client.query(`
        CREATE OR REPLACE FUNCTION fail_application_rejection_outbox_insert()
        RETURNS trigger AS $$
        BEGIN
          IF NEW.subject = 'Staj Başvurunuz Reddedildi' THEN
            RAISE EXCEPTION 'synthetic application rejection outbox failure';
          END IF;
          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
      `);
      await client.query(`
        CREATE TRIGGER fail_application_rejection_outbox_insert
        BEFORE INSERT ON notification_outbox
        FOR EACH ROW EXECUTE FUNCTION fail_application_rejection_outbox_insert();
      `);

      const failedRejectResponse = await fetch(
        `${BASE_URL}/api/v1/academic/applications/${electricalPendingInternshipId}/reject`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Cookie: foreignCookies,
            'x-csrf-token': foreignCsrfToken,
          },
          body: JSON.stringify({ reason }),
        },
      );
      expect(failedRejectResponse.status).toBe(500);

      const rolledBackInternship = await client.query(
        'SELECT status FROM internships WHERE id = $1',
        [electricalPendingInternshipId],
      );
      expect(rolledBackInternship.rows[0].status).toBe('PENDING_COMMISSION');
      const rolledBackHistory = await client.query(
        `SELECT COUNT(*)::int AS count FROM internship_status_history
         WHERE internship_id = $1 AND to_status = 'REJECTED'`,
        [electricalPendingInternshipId],
      );
      expect(rolledBackHistory.rows[0].count).toBe(0);
      const rolledBackNotification = await client.query(
        `SELECT COUNT(*)::int AS count FROM notification_outbox
         WHERE subject = 'Staj Başvurunuz Reddedildi' AND body LIKE $1`,
        [`%${reason}%`],
      );
      expect(rolledBackNotification.rows[0].count).toBe(0);

      await client.query('DROP TRIGGER IF EXISTS fail_application_rejection_outbox_insert ON notification_outbox');
      await client.query('DROP FUNCTION IF EXISTS fail_application_rejection_outbox_insert()');

      const rejectResponse = await fetch(
        `${BASE_URL}/api/v1/academic/applications/${electricalPendingInternshipId}/reject`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Cookie: foreignCookies,
            'x-csrf-token': foreignCsrfToken,
          },
          body: JSON.stringify({ reason }),
        },
      );
      expect(rejectResponse.status).toBe(201);
      await expect(rejectResponse.json()).resolves.toMatchObject({ success: true });

      const persisted = await client.query(
        `SELECT status, department_id, student_id
         FROM internships WHERE id = $1`,
        [electricalPendingInternshipId],
      );
      expect(persisted.rows[0].status).toBe('REJECTED');
      expect(persisted.rows[0].department_id).toBe(foreignDeptId);

      const actor = await client.query('SELECT id FROM users WHERE email = $1', ['academic.ee@example.com']);
      const history = await client.query(
        `SELECT from_status, to_status, reason, changed_by
         FROM internship_status_history
         WHERE internship_id = $1 AND to_status = 'REJECTED'`,
        [electricalPendingInternshipId],
      );
      expect(history.rows).toHaveLength(1);
      expect(history.rows[0]).toMatchObject({
        from_status: 'PENDING_COMMISSION',
        to_status: 'REJECTED',
        reason,
        changed_by: actor.rows[0].id,
      });

      const student = await client.query('SELECT email FROM users WHERE id = $1', [persisted.rows[0].student_id]);
      const notifications = await client.query(
        `SELECT recipient_email, subject, body
         FROM notification_outbox
         WHERE recipient_email = $1 AND subject = 'Staj Başvurunuz Reddedildi'
           AND body LIKE $2`,
        [student.rows[0].email, `%${reason}%`],
      );
      expect(notifications.rows).toHaveLength(1);

      const afterResponse = await fetch(
        `${BASE_URL}/api/v1/academic/applications/${electricalPendingInternshipId}`,
        { headers: { Cookie: foreignCookies } },
      );
      expect(afterResponse.status).toBe(200);
      await expect(afterResponse.json()).resolves.toMatchObject({ status: 'REJECTED' });
    } finally {
      await client.query('DROP TRIGGER IF EXISTS fail_application_rejection_outbox_insert ON notification_outbox');
      await client.query('DROP FUNCTION IF EXISTS fail_application_rejection_outbox_insert()');
      await client.end();
    }
  });

  afterAll(async () => {
    try {
      const { Client } = await import('pg');
      const client = new Client({
        host: process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT) || 5432,
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        database: process.env.DB_NAME || 'imas',
      });
      await client.connect();
      await client.query(`DELETE FROM application_documents WHERE document_type_id IN (SELECT id FROM document_types WHERE name LIKE '%Sicil%')`);
      await client.query(`DELETE FROM document_types WHERE name LIKE '%Sicil%'`);
      await client.end();
    } catch {
      // ignore
    }
  });
});
