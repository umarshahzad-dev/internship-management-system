import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from 'pg';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:13010';

const VALID_1X1_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

const VALID_1X1_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==',
  'base64',
);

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

function addDaysUtc(base: Date, days: number): string {
  const d = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + days));
  return d.toISOString().slice(0, 10);
}

describe('F-06 Unified Internship Lifecycle & Evaluation E2E Integration', () => {
  let db: Client;
  let academic: Session;
  let staff: Session;
  let admin: Session;
  let student1: Session;
  let student2: Session;

  const suffix = Date.now().toString();
  const student1Email = `f06.stu1.${suffix}@example.com`;
  const student2Email = `f06.stu2.${suffix}@example.com`;
  const createdStudentIds: string[] = [];
  const createdInternshipIds: string[] = [];
  let companyId = '';
  let seDeptId = '';

  beforeAll(async () => {
    db = new Client({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 15442,
      user: process.env.DB_USER || 'imas_test_user',
      password: process.env.DB_PASSWORD || 'imas_test_pass_only',
      database: process.env.DB_NAME || 'imas_test',
    });
    await db.connect();

    [academic, staff, admin] = await Promise.all([
      login('academic.se@example.com'),
      login('admin_staff.se@example.com'),
      login('admin@example.com'),
    ]);
    seDeptId = academic.departmentId!;

    const seedStudent = await db.query(
      `SELECT password_hash FROM users WHERE email = 'student.se3@example.com' LIMIT 1`,
    );
    const passwordHash = seedStudent.rows[0].password_hash;
    const companyRes = await db.query(`SELECT id FROM companies WHERE is_verified = true LIMIT 1`);
    companyId = companyRes.rows[0].id;

    for (const [index, email] of [student1Email, student2Email].entries()) {
      const inserted = await db.query(
        `INSERT INTO users (id, email, password_hash, role, first_name, last_name, department_id, student_number, tc_kimlik, phone, address, is_active, created_at, updated_at)
         VALUES (gen_random_uuid(), $1, $2, 'STUDENT', $3, 'TestOgrenci', $4, $5, $6, '05551112233', 'Konya', true, NOW(), NOW())
         RETURNING id`,
        [email, passwordHash, `F06${index + 1}`, seDeptId, `26${suffix.slice(-5)}${index}`, `1234567890${index * 2 + 2}`],
      );
      createdStudentIds.push(inserted.rows[0].id);
    }

    [student1, student2] = await Promise.all([login(student1Email), login(student2Email)]);
  });

  afterAll(async () => {
    if (db) {
      for (const internshipId of createdInternshipIds) {
        await db.query('DELETE FROM final_grades WHERE internship_id = $1', [internshipId]);
        await db.query('DELETE FROM employer_evaluations WHERE internship_id = $1', [internshipId]);
        await db.query('DELETE FROM employer_tokens WHERE internship_id = $1', [internshipId]);
        await db.query('DELETE FROM daily_logs WHERE internship_id = $1', [internshipId]);
        await db.query('DELETE FROM application_documents WHERE internship_id = $1', [internshipId]);
        await db.query('DELETE FROM sgk_tracking WHERE internship_id = $1', [internshipId]);
        await db.query('DELETE FROM internship_status_history WHERE internship_id = $1', [internshipId]);
        await db.query('DELETE FROM internships WHERE id = $1', [internshipId]);
      }
      for (const studentId of createdStudentIds) {
        await db.query('DELETE FROM user_security_state WHERE user_id = $1', [studentId]);
        await db.query('DELETE FROM refresh_tokens WHERE user_id = $1', [studentId]);
        await db.query('DELETE FROM sessions WHERE user_id = $1', [studentId]);
        await db.query('DELETE FROM users WHERE id = $1', [studentId]);
      }
      await db.end();
    }
  });

  async function uploadAndAcceptDocs(student: Session, internshipId: string, includeIssizlik: boolean) {
    const docTypesRes = await fetch(`${BASE_URL}/api/v1/academic/document-types`, {
      headers: { Cookie: academic.cookies },
    });
    expect(docTypesRes.status).toBe(200);
    const docTypes = (await docTypesRes.json()) as Array<{
      id: string;
      name: string;
      isRequired: boolean;
      source: string;
    }>;

    const targetTypes = docTypes.filter((dt) => {
      if (dt.source !== 'EXTERNAL_UPLOAD') return false;
      const lower = dt.name.toLocaleLowerCase('tr-TR');
      if (lower.includes('işsizlik') || lower.includes('issizlik')) {
        return includeIssizlik;
      }
      return dt.isRequired;
    });

    for (const dt of targetTypes) {
      const form = new FormData();
      form.set('documentTypeId', dt.id);
      form.set('file', new Blob([VALID_MINIMAL_PDF], { type: 'application/pdf' }), `${dt.id}.pdf`);
      const uploadRes = await fetch(`${BASE_URL}/api/v1/student/internships/${internshipId}/documents`, {
        method: 'POST',
        headers: { Cookie: student.cookies, 'x-csrf-token': student.csrf },
        body: form,
      });
      expect([200, 201], `doc upload failed for ${dt.name}`).toContain(uploadRes.status);
      const uploaded = await uploadRes.json();

      const acceptRes = await fetch(`${BASE_URL}/api/v1/application-documents/${uploaded.id}/accept`, {
        method: 'POST',
        headers: { Cookie: academic.cookies, 'x-csrf-token': academic.csrf },
      });
      expect([200, 201], `doc accept failed for ${dt.name}`).toContain(acceptRes.status);
    }
  }

  it('executes full D5/D6/D7/D4/D8/D3, IMAS-021, IMAS-010, concurrency, and F-05 4-PDF runtime workflow', async () => {
    const futureStart = addDaysUtc(new Date(), 30);
    const futureEnd = addDaysUtc(new Date(), 110);

    // 1. Create unpaid draft -> test D5 withdrawal -> WITHDRAWN
    const withdrawDraftRes = await fetch(`${BASE_URL}/api/v1/student/internships/draft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
      body: JSON.stringify({
        companyId,
        startDate: futureStart,
        endDate: futureEnd,
        scope: ['SOFTWARE'],
        isRemote: false,
        isPaidInternship: false,
        supervisor: { fullName: 'Ali Amir', branch: 'Yazılım', title: 'Müdür', email: 'ali@example.test' },
      }),
    });
    expect(withdrawDraftRes.status).toBe(201);
    const withdrawDraft = await withdrawDraftRes.json();
    createdInternshipIds.push(withdrawDraft.id);

    const withdrawRes = await fetch(`${BASE_URL}/api/v1/student/internships/${withdrawDraft.id}/withdraw`, {
      method: 'POST',
      headers: { Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
    });
    expect(withdrawRes.status).toBe(201);
    expect((await withdrawRes.json()).status).toBe('WITHDRAWN');

    // Editing withdrawn draft must fail with 409
    const editWithdrawn = await fetch(`${BASE_URL}/api/v1/student/internships/${withdrawDraft.id}/draft`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
      body: JSON.stringify({ isRemote: true }),
    });
    expect(editWithdrawn.status).toBe(409);

    // 2. Paid internship draft -> D6 blocks submit without ACCEPTED docs & İşsizlik
    const draftRes = await fetch(`${BASE_URL}/api/v1/student/internships/draft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
      body: JSON.stringify({
        companyId,
        startDate: futureStart,
        endDate: futureEnd,
        scope: ['SOFTWARE'],
        isRemote: false,
        isPaidInternship: true,
        supervisor: { fullName: 'Ayşe Mühendis', branch: 'Yazılım', title: 'Lider', email: 'ayse.sup@example.test' },
      }),
    });
    expect(draftRes.status).toBe(201);
    const internship = await draftRes.json();
    createdInternshipIds.push(internship.id);

    const blockedSubmit = await fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}/submit`, {
      method: 'POST',
      headers: { Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
    });
    expect(blockedSubmit.status).toBe(400);

    // Upload & accept mandatory docs WITHOUT İşsizlik -> paid requires İşsizlik only if department configured it as required
    await uploadAndAcceptDocs(student1, internship.id, false);
    const docTypesRes = await fetch(`${BASE_URL}/api/v1/academic/document-types`, {
      headers: { Cookie: academic.cookies },
    });
    const docTypes = (await docTypesRes.json()) as Array<{
      name: string;
      isRequired: boolean;
      source: string;
    }>;
    const hasRequiredIssizlik = docTypes.some(
      (d) =>
        d.isRequired &&
        d.source === 'EXTERNAL_UPLOAD' &&
        d.name.toLocaleLowerCase('tr-TR').includes('işsizlik'),
    );
    if (hasRequiredIssizlik) {
      const missingIssizlikSubmit = await fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}/submit`, {
        method: 'POST',
        headers: { Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
      });
      expect(missingIssizlikSubmit.status).toBe(400);
      await uploadAndAcceptDocs(student1, internship.id, true);
    }

    // 3. Direct commission submission -> PENDING_COMMISSION, then academic request-revision -> REVISION_REQUESTED -> re-submit -> PENDING_COMMISSION
    const submitRes = await fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}/submit`, {
      method: 'POST',
      headers: { Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
    });
    expect(submitRes.status, await submitRes.clone().text()).toBe(201);
    expect((await submitRes.json()).status).toBe('PENDING_COMMISSION');

    const reqRevRes = await fetch(`${BASE_URL}/api/v1/academic/applications/${internship.id}/request-revision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: academic.cookies, 'x-csrf-token': academic.csrf },
      body: JSON.stringify({ reason: 'Kapsam açıklaması güncellenmelidir lütfen düzeltin.' }),
    });
    expect(reqRevRes.status).toBe(201);

    const resubmitRes = await fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}/submit`, {
      method: 'POST',
      headers: { Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
    });
    expect(resubmitRes.status).toBe(201);

    // 4. Commission approve -> APPROVED_PENDING_SGK
    const approveRes = await fetch(`${BASE_URL}/api/v1/academic/applications/${internship.id}/approve`, {
      method: 'POST',
      headers: { Cookie: academic.cookies, 'x-csrf-token': academic.csrf },
    });
    expect(approveRes.status).toBe(201);

    // 5. D7 SGK ACTIVE before future startDate stays APPROVED_PENDING_SGK
    const sgkRow = await db.query('SELECT id FROM sgk_tracking WHERE internship_id = $1', [internship.id]);
    expect(sgkRow.rows).toHaveLength(1);
    const sgkPatch = await fetch(`${BASE_URL}/api/v1/sgk/${sgkRow.rows[0].id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: staff.cookies, 'x-csrf-token': staff.csrf },
      body: JSON.stringify({ status: 'ACTIVE' }),
    });
    expect(sgkPatch.status).toBe(200);

    const beforeStartDetail = await fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}`, {
      headers: { Cookie: student1.cookies },
    });
    expect(beforeStartDetail.status).toBe(200);
    expect((await beforeStartDetail.json()).status).toBe('APPROVED_PENDING_SGK');

    // 6. Advance internship start/end into due past range (no weekend holidays), verify GET /student/dashboard stays read-only, then activate explicitly via transition-to-ongoing
    const startPast = '2025-07-07';
    const endPast = '2025-07-11';
    await db.query('UPDATE internships SET start_date = $2, end_date = $3 WHERE id = $1', [
      internship.id,
      startPast,
      endPast,
    ]);

    const readOnlyDashRes = await fetch(`${BASE_URL}/api/v1/student/dashboard`, {
      headers: { Cookie: student1.cookies },
    });
    expect(readOnlyDashRes.status).toBe(200);
    expect((await readOnlyDashRes.json()).activeInternship?.status).toBe('APPROVED_PENDING_SGK');

    const startRes = await fetch(
      `${BASE_URL}/api/v1/internships/${internship.id}/transition-to-ongoing`,
      {
        method: 'POST',
        headers: { Cookie: staff.cookies, 'x-csrf-token': staff.csrf },
      },
    );
    expect(startRes.status).toBe(201);

    const dashboardRes = await fetch(`${BASE_URL}/api/v1/student/dashboard`, {
      headers: { Cookie: student1.cookies },
    });
    expect(dashboardRes.status).toBe(200);
    const dashboardData = await dashboardRes.json();
    expect(dashboardData.activeInternship?.status).toBe('ONGOING');

    // Future daily log rejected (400)
    const futureLogRes = await fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}/daily-logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
      body: JSON.stringify({ date: addDaysUtc(new Date(), 5), content: 'Future log should be blocked' }),
    });
    expect(futureLogRes.status).toBe(400);

    // Fill all working days cleanly
    const gridRes = await fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}/daily-logs`, {
      headers: { Cookie: student1.cookies },
    });
    expect(gridRes.status).toBe(200);
    const grid = (await gridRes.json()) as Array<{ date: string; id: string | null }>;
    for (const day of grid) {
      const logRes = await fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}/daily-logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
        body: JSON.stringify({ date: day.date, content: `F06 daily log entry for ${day.date}` }),
      });
      expect([200, 201]).toContain(logRes.status);
    }

    // 7. Submit logbook -> PENDING_EVALUATION & generate/use employer link -> EVALUATION
    const completeRes = await fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}/submit-logbook`, {
      method: 'POST',
      headers: { Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
    });
    expect(completeRes.status).toBe(201);

    const resendRes = await fetch(`${BASE_URL}/api/v1/academic/evaluations/${internship.id}/resend-employer-link`, {
      method: 'POST',
      headers: { Cookie: academic.cookies, 'x-csrf-token': academic.csrf },
    });
    expect([200, 201]).toContain(resendRes.status);
    const outboxRes = await db.query(
      `SELECT body FROM notification_outbox
       WHERE recipient_email = 'ayse.sup@example.test'
       ORDER BY created_at DESC LIMIT 1`,
    );
    expect(outboxRes.rows).toHaveLength(1);
    const linkMatch = String(outboxRes.rows[0].body).match(/\/employer\/evaluate\/([A-Za-z0-9]+)/);
    expect(linkMatch, `expected /employer/evaluate/:token in ${outboxRes.rows[0].body}`).toBeTruthy();
    const rawToken = linkMatch![1];

    const evalSubmitRes = await fetch(`${BASE_URL}/employer-evaluation/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: rawToken,
        employerName: 'Ayşe Mühendis',
        grades: {
          attendance: 'A',
          effort: 'A',
          timeliness: 'A',
          conduct: 'A',
          teamwork: 'A',
          ethics: 'A',
          self_improvement: 'A',
        },
        comments: 'Mükemmel staj performansı.',
      }),
    });
    expect(evalSubmitRes.status).toBe(201);
    expect((await evalSubmitRes.json()).internshipId).toBe(internship.id);

    // 8. D4 Logbook revision (EVALUATION -> ONGOING), revokes tokens, supersedes eval, restricts edits to flagged log only
    const logbookRevRes = await fetch(`${BASE_URL}/api/v1/academic/evaluations/${internship.id}/request-revision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: academic.cookies, 'x-csrf-token': academic.csrf },
      body: JSON.stringify({ reason: 'Defterdeki 2. gün açıklaması eksik olduğu için düzeltiniz.' }),
    });
    expect(logbookRevRes.status).toBe(201);

    const afterD4 = await fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}`, {
      headers: { Cookie: student1.cookies },
    });
    expect(await afterD4.json()).toMatchObject({
      status: 'ONGOING',
      isLogbookRevision: true,
    });

    // Clear revision flags on second log to verify flagged-only edit restriction
    const dbLogs = await db.query('SELECT id FROM daily_logs WHERE internship_id = $1 ORDER BY log_date ASC', [internship.id]);
    expect(dbLogs.rows.length).toBeGreaterThanOrEqual(2);
    const flaggedId = dbLogs.rows[0].id;
    const unflaggedId = dbLogs.rows[1].id;
    await db.query('UPDATE daily_logs SET revision_flagged = false, revision_requested = false WHERE id = $1', [
      unflaggedId,
    ]);

    const blockedEdit = await fetch(`${BASE_URL}/api/v1/student/daily-logs/${unflaggedId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
      body: JSON.stringify({ content: 'Should not update unflagged day' }),
    });
    expect(blockedEdit.status).toBe(409);

    const allowedEdit = await fetch(`${BASE_URL}/api/v1/student/daily-logs/${flaggedId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
      body: JSON.stringify({ content: 'Updated flagged daily log details accurately' }),
    });
    expect(allowedEdit.status).toBe(200);

    // Re-submit logbook & perform manual eval + D8 MANUAL_OVERRIDE
    expect((await fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}/submit-logbook`, {
      method: 'POST',
      headers: { Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
    })).status).toBe(201);

    const manualFirst = await fetch(`${BASE_URL}/api/v1/academic/evaluations/${internship.id}/manual-evaluation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: academic.cookies, 'x-csrf-token': academic.csrf },
      body: JSON.stringify({
        employerName: 'Manual Evaluator 1',
        grades: {
          attendance: { letter: 'B' },
          effort: { letter: 'B' },
          timeliness: { letter: 'B' },
          conduct: { letter: 'B' },
          teamwork: { letter: 'B' },
          ethics: { letter: 'B' },
          self_improvement: { letter: 'B' },
        },
        scannedPdfBase64: VALID_MINIMAL_PDF.toString('base64'),
      }),
    });
    expect(manualFirst.status).toBe(201);

    // D8 override without reason -> 400
    const missingOverrideReason = await fetch(`${BASE_URL}/api/v1/academic/evaluations/${internship.id}/manual-evaluation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: academic.cookies, 'x-csrf-token': academic.csrf },
      body: JSON.stringify({
        employerName: 'Manual Evaluator 2',
        grades: {
          attendance: { letter: 'A' },
          effort: { letter: 'A' },
          timeliness: { letter: 'A' },
          conduct: { letter: 'A' },
          teamwork: { letter: 'A' },
          ethics: { letter: 'A' },
          self_improvement: { letter: 'A' },
        },
      }),
    });
    expect(missingOverrideReason.status).toBe(400);

    // D8 override with >= 10 char overrideReason -> 201 + supersedes old row + audit log
    const validOverride = await fetch(`${BASE_URL}/api/v1/academic/evaluations/${internship.id}/manual-evaluation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: academic.cookies, 'x-csrf-token': academic.csrf },
      body: JSON.stringify({
        employerName: 'Manual Evaluator Override',
        overrideReason: 'Yeni mühürlü sicil fişi komisyona ulaştığı için güncellendi.',
        grades: {
          attendance: { letter: 'A' },
          effort: { letter: 'A' },
          timeliness: { letter: 'A' },
          conduct: { letter: 'A' },
          teamwork: { letter: 'A' },
          ethics: { letter: 'A' },
          self_improvement: { letter: 'A' },
        },
      }),
    });
    expect(validOverride.status).toBe(201);

    // 9. F-05 Live Typst Compilation with PNG & JPEG student profile photos + concurrent PDF requests
    const pngForm = new FormData();
    pngForm.set('file', new Blob([VALID_1X1_PNG], { type: 'image/png' }), 'photo.png');
    expect((await fetch(`${BASE_URL}/api/v1/users/me/photo`, {
      method: 'POST',
      headers: { Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
      body: pngForm,
    })).status).toBe(201);

    const concurrentPdfResponses = await Promise.all([
      fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}/documents/basvuru-formu`, { headers: { Cookie: student1.cookies } }),
      fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}/documents/zorunlu-staj-belgesi`, { headers: { Cookie: student1.cookies } }),
      fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}/documents/staj-defteri`, { headers: { Cookie: student1.cookies } }),
      fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}/documents/sicil-fisi`, { headers: { Cookie: student1.cookies } }),
    ]);
    for (const pdfRes of concurrentPdfResponses) {
      expect(pdfRes.status).toBe(200);
      expect(pdfRes.headers.get('content-type')).toContain('application/pdf');
      const bytes = Buffer.from(await pdfRes.arrayBuffer());
      expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
    }

    const jpgForm = new FormData();
    jpgForm.set('file', new Blob([VALID_1X1_JPEG], { type: 'image/jpeg' }), 'photo.jpg');
    expect((await fetch(`${BASE_URL}/api/v1/users/me/photo`, {
      method: 'POST',
      headers: { Cookie: student1.cookies, 'x-csrf-token': student1.csrf },
      body: jpgForm,
    })).status).toBe(201);

    const jpgAppPdf = await fetch(`${BASE_URL}/api/v1/student/internships/${internship.id}/documents/basvuru-formu`, {
      headers: { Cookie: student1.cookies },
    });
    expect(jpgAppPdf.status).toBe(200);
    expect(Buffer.from(await jpgAppPdf.arrayBuffer()).subarray(0, 5).toString()).toBe('%PDF-');

    // 10. Concurrent numeric scoring -> 1 succeeds (201) + 1 gets 409 CONFLICT
    const scoreResults = await Promise.all([
      fetch(`${BASE_URL}/api/v1/internships/${internship.id}/academic-score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: academic.cookies, 'x-csrf-token': academic.csrf },
        body: JSON.stringify({ logQuality: 85, reportQuality: 90 }),
      }),
      fetch(`${BASE_URL}/api/v1/internships/${internship.id}/academic-score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: academic.cookies, 'x-csrf-token': academic.csrf },
        body: JSON.stringify({ logQuality: 85, reportQuality: 90 }),
      }),
    ]);
    const scoreStatuses = scoreResults.map((r) => r.status).sort();
    expect(scoreStatuses).toEqual([201, 409]);

    // Contradictory FAIL against passing numeric score -> 409
    const contradictoryFail = await fetch(`${BASE_URL}/api/v1/academic/evaluations/${internship.id}/finalize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: academic.cookies, 'x-csrf-token': academic.csrf },
      body: JSON.stringify({ result: 'FAIL', note: 'Should reject contradictory fail' }),
    });
    expect(contradictoryFail.status).toBe(409);

    // Valid PASS finalization -> COMPLETED, IMAS-021 rejects post-completion revision with 409
    const finalizePass = await fetch(`${BASE_URL}/api/v1/academic/evaluations/${internship.id}/finalize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: academic.cookies, 'x-csrf-token': academic.csrf },
      body: JSON.stringify({ result: 'PASS', note: 'Başarılı staj tamamlandı.' }),
    });
    expect(finalizePass.status).toBe(201);

    const postCompleteRevision = await fetch(`${BASE_URL}/api/v1/academic/evaluations/${internship.id}/request-revision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: academic.cookies, 'x-csrf-token': academic.csrf },
      body: JSON.stringify({ reason: 'Completed internship cannot be reopened (IMAS-021).' }),
    });
    expect(postCompleteRevision.status).toBe(409);

    // 11. Pass/Fail-only internship (student2) -> no fabricated final_grades + IMAS-010 admin detail/export verification
    const s2DraftRes = await fetch(`${BASE_URL}/api/v1/student/internships/draft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: student2.cookies, 'x-csrf-token': student2.csrf },
      body: JSON.stringify({
        companyId,
        startDate: futureStart,
        endDate: futureEnd,
        scope: ['SOFTWARE'],
        isRemote: false,
        isPaidInternship: false,
        supervisor: { fullName: 'Veli Amir', branch: 'Yazılım', title: 'Uzman', email: 'veli.sup@example.test' },
      }),
    });
    expect(s2DraftRes.status).toBe(201);
    const s2Internship = await s2DraftRes.json();
    createdInternshipIds.push(s2Internship.id);

    await db.query(
      `UPDATE internships SET status = 'EVALUATION', start_date = '2025-07-07', end_date = '2025-07-11', updated_at = NOW() WHERE id = $1`,
      [s2Internship.id],
    );
    await db.query(
      `INSERT INTO employer_evaluations (id, internship_id, method, employer_name, grades, submitted_at, updated_at)
       VALUES (gen_random_uuid(), $1, 'DIGITAL', 'Veli Amir', $2::jsonb, NOW(), NOW())`,
      [
        s2Internship.id,
        JSON.stringify({
          attendance: { letter: 'A', score: 100 },
          effort: { letter: 'A', score: 100 },
          timeliness: { letter: 'A', score: 100 },
          conduct: { letter: 'A', score: 100 },
          teamwork: { letter: 'A', score: 100 },
          ethics: { letter: 'A', score: 100 },
          self_improvement: { letter: 'A', score: 100 },
        }),
      ],
    );
    const s2FinalizeRes = await fetch(`${BASE_URL}/api/v1/academic/evaluations/${s2Internship.id}/finalize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: academic.cookies, 'x-csrf-token': academic.csrf },
      body: JSON.stringify({ result: 'PASS', note: 'Pass/Fail binary acceptance only.' }),
    });
    expect(s2FinalizeRes.status).toBe(201);

    const s2Grades = await db.query('SELECT COUNT(*)::int AS count FROM final_grades WHERE internship_id = $1', [
      s2Internship.id,
    ]);
    expect(s2Grades.rows[0].count).toBe(0);

    // IMAS-010 Admin Detail & CSV check
    const adminNumericDetail = await fetch(`${BASE_URL}/api/v1/admin/internships/${internship.id}`, {
      headers: { Cookie: admin.cookies },
    });
    expect(adminNumericDetail.status).toBe(200);
    const numericDetailJson = await adminNumericDetail.json();
    expect(numericDetailJson.officialOutcome).toBe('PASS');
    expect(numericDetailJson.finalScore).toBeGreaterThanOrEqual(80);
    expect(numericDetailJson.letterGrade).toBeTruthy();

    const adminPassFailDetail = await fetch(`${BASE_URL}/api/v1/admin/internships/${s2Internship.id}`, {
      headers: { Cookie: admin.cookies },
    });
    expect(adminPassFailDetail.status).toBe(200);
    const passFailDetailJson = await adminPassFailDetail.json();
    expect(passFailDetailJson.officialOutcome).toBe('PASS');
    expect(passFailDetailJson.finalScore).toBeNull();
    expect(passFailDetailJson.letterGrade).toBeNull();
  }, 120000);
});
