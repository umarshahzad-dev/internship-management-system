import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { Client } from 'pg';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

describe('Student Portal Integration Tests', () => {
  let dbClient: Client;

  let studentCookies = '';
  let studentCsrfToken = '';
  let studentId = '';
  let notificationStudentCookies = '';
  let notificationStudentCsrfToken = '';

  let foreignStudentCookies = '';
  let foreignStudentCsrfToken = '';

  let withdrawStudentCookies = '';
  let withdrawStudentCsrfToken = '';

  let academicCookies = '';
  let electricalAcademicCookies = '';
  let completedElectricalStudentCookies = '';
  let completedElectricalInternshipId = '';

  let draftInternshipId = '';
  let testDocTypeId = '';
  let uploadedDocId = '';

  beforeAll(async () => {
    // 0. Connect DB client
    dbClient = new Client({
      host: process.env.DB_HOST || 'db',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'secure_postgres_password',
      database: process.env.DB_NAME || 'imas',
    });
    await dbClient.connect();

    // 1. Login as primary student
    const studentRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@example.com', password: 'Test1234' }),
    });
    expect(studentRes.status).toBe(200);
    const studentData = await studentRes.json();
    expect(studentData.user.role).toBe('STUDENT');
    studentId = studentData.user.id;
    studentCsrfToken = studentData.csrfToken;
    const rawStudentCookies = studentRes.headers.getSetCookie ? studentRes.headers.getSetCookie() : [];
    studentCookies = rawStudentCookies.map((c) => c.split(';')[0]).join('; ');

    const notificationStudentRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student.se3@example.com', password: 'Test1234' }),
    });
    expect(notificationStudentRes.status).toBe(200);
    const notificationStudentData = await notificationStudentRes.json();
    notificationStudentCsrfToken = notificationStudentData.csrfToken;
    const rawNotificationStudentCookies = notificationStudentRes.headers.getSetCookie
      ? notificationStudentRes.headers.getSetCookie()
      : [];
    notificationStudentCookies = rawNotificationStudentCookies
      .map((cookie) => cookie.split(';')[0])
      .join('; ');

    // 2. Clear active internships for foreign student so it can test draft creation cleanly
    const foreignUserRow = await dbClient.query(`SELECT id, password_hash, department_id FROM users WHERE email = 'student.ee1@example.com'`);
    if (foreignUserRow.rows.length > 0) {
      await dbClient.query(
        `UPDATE users SET tc_kimlik = COALESCE(tc_kimlik, '10000000146') WHERE id = $1`,
        [foreignUserRow.rows[0].id],
      );
      await dbClient.query(
        `UPDATE internships SET status = 'COMPLETED' WHERE student_id = $1 AND status IN ('DRAFT', 'PENDING_COMMISSION', 'APPROVED_PENDING_SGK', 'ONGOING', 'PENDING_EVALUATION', 'REVISION_REQUESTED', 'REVISION', 'APPLIED')`,
        [foreignUserRow.rows[0].id],
      );

      // Create or ensure a separate student for the withdraw test
      const existingWithdraw = await dbClient.query(`SELECT id FROM users WHERE email = 'student.withdraw@example.com'`);
      if (existingWithdraw.rows.length === 0) {
        await dbClient.query(
          `INSERT INTO users (id, email, password_hash, role, first_name, last_name, department_id, student_number, is_active, created_at, updated_at)
           VALUES (gen_random_uuid(), 'student.withdraw@example.com', $1, 'STUDENT', 'Deneme', 'Öğrenci', $2, '20269999', true, NOW(), NOW())`,
          [foreignUserRow.rows[0].password_hash, foreignUserRow.rows[0].department_id],
        );
      } else {
        await dbClient.query(
          `UPDATE users SET student_number = '20269999' WHERE email = 'student.withdraw@example.com'`,
        );
      }

      await dbClient.query(
        `UPDATE internships SET status = 'COMPLETED' WHERE student_id IN (SELECT id FROM users WHERE email = 'student.withdraw@example.com') AND status IN ('DRAFT', 'PENDING_COMMISSION', 'APPROVED_PENDING_SGK', 'ONGOING', 'PENDING_EVALUATION', 'REVISION_REQUESTED', 'REVISION', 'APPLIED')`,
      );
    }

    // Login as foreign student
    const foreignRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student.ee1@example.com', password: 'Test1234' }),
    });
    expect(foreignRes.status).toBe(200);
    const foreignData = await foreignRes.json();
    foreignStudentCsrfToken = foreignData.csrfToken;
    const rawForeignCookies = foreignRes.headers.getSetCookie ? foreignRes.headers.getSetCookie() : [];
    foreignStudentCookies = rawForeignCookies.map((c) => c.split(';')[0]).join('; ');

    // Login as withdraw student
    const withdrawRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student.withdraw@example.com', password: 'Test1234' }),
    });
    expect(withdrawRes.status).toBe(200);
    const withdrawData = await withdrawRes.json();
    withdrawStudentCsrfToken = withdrawData.csrfToken;
    const rawWithdrawCookies = withdrawRes.headers.getSetCookie ? withdrawRes.headers.getSetCookie() : [];
    withdrawStudentCookies = rawWithdrawCookies.map((c) => c.split(';')[0]).join('; ');

    // 3. Login as academic
    const academicRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'academic@example.com', password: 'Test1234' }),
    });
    expect(academicRes.status).toBe(200);
    const rawAcademicCookies = academicRes.headers.getSetCookie ? academicRes.headers.getSetCookie() : [];
    academicCookies = rawAcademicCookies.map((c) => c.split(';')[0]).join('; ');

    const electricalAcademicRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'academic.ee@example.com', password: 'Test1234' }),
    });
    expect(electricalAcademicRes.status).toBe(200);
    const rawElectricalAcademicCookies = electricalAcademicRes.headers.getSetCookie
      ? electricalAcademicRes.headers.getSetCookie()
      : [];
    electricalAcademicCookies = rawElectricalAcademicCookies.map((c) => c.split(';')[0]).join('; ');

    await dbClient.query(
      `UPDATE users SET tc_kimlik = COALESCE(tc_kimlik, '10000000146') WHERE email = 'student.ee2@example.com'`,
    );

    const completedStudentRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student.ee2@example.com', password: 'Test1234' }),
    });
    expect(completedStudentRes.status).toBe(200);
    const rawCompletedStudentCookies = completedStudentRes.headers.getSetCookie
      ? completedStudentRes.headers.getSetCookie()
      : [];
    completedElectricalStudentCookies = rawCompletedStudentCookies.map((c) => c.split(';')[0]).join('; ');

    const completedInternship = await dbClient.query(
      `SELECT i.id
       FROM internships i
       JOIN users u ON u.id = i.student_id
       WHERE u.email = 'student.ee2@example.com' AND i.status = 'COMPLETED'`,
    );
    completedElectricalInternshipId = completedInternship.rows[0]?.id || '';
    expect(completedElectricalInternshipId).toBeTruthy();
  });

  afterAll(async () => {
    if (dbClient) {
      if (draftInternshipId) {
        await dbClient.query(`DELETE FROM application_documents WHERE internship_id = $1`, [draftInternshipId]);
        await dbClient.query(`DELETE FROM daily_logs WHERE internship_id = $1`, [draftInternshipId]);
        await dbClient.query(`DELETE FROM internships WHERE id = $1`, [draftInternshipId]);
      }
      await dbClient.query(`DELETE FROM application_documents WHERE internship_id IN (SELECT id FROM internships WHERE student_id IN (SELECT id FROM users WHERE email = 'student.withdraw@example.com'))`);
      await dbClient.query(`DELETE FROM daily_logs WHERE internship_id IN (SELECT id FROM internships WHERE student_id IN (SELECT id FROM users WHERE email = 'student.withdraw@example.com'))`);
      await dbClient.query(`DELETE FROM internships WHERE student_id IN (SELECT id FROM users WHERE email = 'student.withdraw@example.com')`);
      await dbClient.query(`DELETE FROM user_security_state WHERE user_id IN (SELECT id FROM users WHERE email = 'student.withdraw@example.com')`);
      await dbClient.query(`DELETE FROM users WHERE email = 'student.withdraw@example.com'`);
      // Restore student.ee1 internship status to CANCELLED
      await dbClient.query(`UPDATE internships SET status = 'CANCELLED' WHERE student_id IN (SELECT id FROM users WHERE email = 'student.ee1@example.com')`);
      await dbClient.query(`DELETE FROM companies WHERE tax_number IN ('1112223334', '9988776655', '4455667788', '8877665544')`);
      await dbClient.end();
    }
  });

  // -------------------------------------------------------------
  // SECURITY & ROLE ISOLATION
  // -------------------------------------------------------------
  it('R3: Academic cannot access student endpoints (403 FORBIDDEN)', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/student/dashboard`, {
      headers: { Cookie: academicCookies },
    });
    expect(res.status).toBe(403);
  });

  // -------------------------------------------------------------
  // PRE-APPLICATION DOWNLOAD
  // -------------------------------------------------------------
  it('Q3: Zorunlu Staj Belgesi is downloadable before any internship exists', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/student/documents/zorunlu-staj-belgesi`, {
      headers: { Cookie: studentCookies },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/pdf');
    const buffer = await res.arrayBuffer();
    expect(buffer.byteLength).toBeGreaterThan(500);
  });

  // -------------------------------------------------------------
  // DASHBOARD
  // -------------------------------------------------------------
  it('4.1.1: Student dashboard summary returns structured response', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/student/dashboard`, {
      headers: { Cookie: studentCookies },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('activeInternship');
    expect(body).toHaveProperty('history');
    expect(body).toHaveProperty('announcements');
    expect(body).toHaveProperty('upcomingCalendar');
    expect(Array.isArray(body.announcements)).toBe(true);
  });

  it('Student internship list preserves its pagination response contract', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/student/internships?page=2&limit=3`, {
      headers: { Cookie: studentCookies },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.meta).toMatchObject({ page: 2, limit: 3 });
    expect(body.meta).toHaveProperty('total');
    expect(body.meta).toHaveProperty('totalPages');
  });

  // -------------------------------------------------------------
  // CATALOGS
  // -------------------------------------------------------------
  it('4.1.6: Student can view verified companies and resources', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/student/companies?limit=10`, {
      headers: { Cookie: studentCookies },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.data)).toBe(true);

    const res2 = await fetch(`${BASE_URL}/api/v1/student/resources`, {
      headers: { Cookie: studentCookies },
    });
    expect(res2.status).toBe(200);
    const resources = await res2.json();
    expect(Array.isArray(resources)).toBe(true);
  });

  it('4.1.6: Student catalog routes preserve their existing response shapes', async () => {
    const announcementsRes = await fetch(`${BASE_URL}/api/v1/student/announcements`, {
      headers: { Cookie: studentCookies },
    });
    expect(announcementsRes.status).toBe(200);
    expect(Array.isArray(await announcementsRes.json())).toBe(true);

    const calendarRes = await fetch(`${BASE_URL}/api/v1/student/calendar`, {
      headers: { Cookie: studentCookies },
    });
    expect(calendarRes.status).toBe(200);
    const calendar = await calendarRes.json();
    expect(Array.isArray(calendar.terms)).toBe(true);
    expect(Array.isArray(calendar.holidays)).toBe(true);
    expect(calendar.activeWindow === null || typeof calendar.activeWindow === 'object').toBe(true);

    const companiesRes = await fetch(`${BASE_URL}/api/v1/student/companies?limit=10`, {
      headers: { Cookie: studentCookies },
    });
    expect(companiesRes.status).toBe(200);
    const companies = await companiesRes.json();
    expect(companies.data.length).toBeGreaterThan(0);

    const companyDetailRes = await fetch(
      `${BASE_URL}/api/v1/student/companies/${companies.data[0].id}`,
      { headers: { Cookie: studentCookies } },
    );
    expect(companyDetailRes.status).toBe(200);
    expect((await companyDetailRes.json()).id).toBe(companies.data[0].id);

    const missingResourceRes = await fetch(
      `${BASE_URL}/api/v1/student/resources/00000000-0000-4000-8000-000000000000/download`,
      { headers: { Cookie: studentCookies } },
    );
    expect(missingResourceRes.status).toBe(404);
  });

  // -------------------------------------------------------------
  // PROFILE
  // -------------------------------------------------------------
  it('4.1.7 / Q11: Profile endpoint returns read-only institutional info and allows phone/address update', async () => {
    const getRes = await fetch(`${BASE_URL}/api/v1/student/profile`, {
      headers: { Cookie: studentCookies },
    });
    expect(getRes.status).toBe(200);
    const profile = await getRes.json();
    expect(profile.id).toBe(studentId);
    expect(profile).toHaveProperty('studentNumber');
    expect(profile).toHaveProperty('department');

    // Update phone & address
    const patchRes = await fetch(`${BASE_URL}/api/v1/student/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: studentCookies,
        'x-csrf-token': studentCsrfToken,
      },
      body: JSON.stringify({
        phone: '05551234567',
        address: 'Konya Teknik Kampüsü',
      }),
    });
    expect(patchRes.status).toBe(200);
    const updated = await patchRes.json();
    expect(updated.phone).toBe('05551234567');
    expect(updated.address).toBe('Konya Teknik Kampüsü');

    // Trying to alter forbidden field (e.g. email or role)
    const badRes = await fetch(`${BASE_URL}/api/v1/student/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: studentCookies,
        'x-csrf-token': studentCsrfToken,
      },
      body: JSON.stringify({ email: 'hacked@example.com' }),
    });
    expect(badRes.status).toBe(400);
  });

  it('Student notifications preserve their list and mark-read behavior', async () => {
    const listRes = await fetch(`${BASE_URL}/api/v1/student/notifications`, {
      headers: { Cookie: notificationStudentCookies },
    });
    expect(listRes.status).toBe(200);
    const notificationList = await listRes.json();
    expect(Array.isArray(notificationList.notifications)).toBe(true);
    expect(notificationList.unreadCount).toBeGreaterThan(0);

    const notification = notificationList.notifications[0];
    const markReadRes = await fetch(
      `${BASE_URL}/api/v1/student/notifications/${notification.id}/read`,
      {
        method: 'POST',
        headers: {
          Cookie: notificationStudentCookies,
          'x-csrf-token': notificationStudentCsrfToken,
        },
      },
    );
    expect(markReadRes.status).toBe(201);
    expect(await markReadRes.json()).toEqual({ success: true });

    const persisted = await dbClient.query(
      'SELECT read_at FROM notification_outbox WHERE id = $1',
      [notification.id],
    );
    expect(persisted.rows[0]?.read_at).not.toBeNull();
  });

  // -------------------------------------------------------------
  // APPLICATION WIZARD & WORKING DAYS VALIDATION
  // -------------------------------------------------------------
  it('4.1.3: Creating draft with < 40 working days is rejected with 400 VALIDATION_ERROR', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/student/internships/draft`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: foreignStudentCookies,
        'x-csrf-token': foreignStudentCsrfToken,
      },
      body: JSON.stringify({
        newCompany: {
          name: 'Kısa Staj A.Ş.',
          taxNumber: '1112223334',
          city: 'Konya',
          address: 'Selçuklu',
          industry: 'Yazılım',
          contactEmail: 'info@kisa.example',
        },
        supervisor: {
          fullName: 'Ali Veli',
          branch: 'Yazılım',
          title: 'Mühendis',
          email: 'ali@kisa.example',
        },
        startDate: '2027-07-01',
        endDate: '2027-07-15', // Only ~11 working days
        scope: ['SOFTWARE'],
        isRemote: false,
      }),
    });
    expect(res.status).toBe(400);
    const body = await res.json();
    const errMsg = body.message || body.error?.message || '';
    expect(errMsg).toMatch(/en az (20|40) iş günü/i);
  });

  it('4.1.3: Creating draft with >= 40 working days succeeds', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/student/internships/draft`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: foreignStudentCookies,
        'x-csrf-token': foreignStudentCsrfToken,
      },
      body: JSON.stringify({
        newCompany: {
          name: 'Teknoloji A.Ş.',
          taxNumber: '9988776655',
          city: 'Konya',
          address: 'Teknokent B Blok',
          industry: 'Bilişim',
          contactEmail: 'contact@teknoloji.example',
        },
        supervisor: {
          fullName: 'Hasan Yılmaz',
          branch: 'Bilgisayar',
          title: 'Kıdemli Yazılım Mimarı',
          email: 'hasan@teknoloji.example',
        },
        // 2027-07-01 to 2027-08-31 (~44 working days)
        startDate: '2027-07-01',
        endDate: '2027-08-31',
        scope: ['SOFTWARE', 'PROJECT'],
        isRemote: true,
      }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.status).toBe('DRAFT');
    expect(body.isRemote).toBe(true);
    expect(body.totalWorkingDays).toBeGreaterThanOrEqual(40);
    draftInternshipId = body.id;
  });

  it('updates a draft company and dates with the existing validation and persistence behavior', async () => {
    const response = await fetch(
      `${BASE_URL}/api/v1/student/internships/${draftInternshipId}/draft`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: foreignStudentCookies,
          'x-csrf-token': foreignStudentCsrfToken,
        },
        body: JSON.stringify({
          startDate: '2027-07-01',
          endDate: '2027-09-10',
          newCompany: {
            name: 'Updated Draft Company',
            taxNumber: '8877665544',
            sgkNumber: '',
            city: 'Konya',
            address: 'Updated test address',
            industry: 'Software',
            phone: '',
            website: '',
            contactEmail: 'updated-company@example.test',
          },
        }),
      },
    );

    expect(response.status).toBe(200);

    const result = await dbClient.query(
      `SELECT i.company_id, i.start_date::date::text AS start_date, i.end_date::date::text AS end_date,
              c.name, c.tax_number, c.sgk_number, c.city, c.address,
              c.industry, c.contact_phone, c.contact_email, c.website,
              c.is_verified, c.created_by_student_id, u.id AS student_id
       FROM internships i
       JOIN companies c ON c.id = i.company_id
       JOIN users u ON u.id = i.student_id
       WHERE i.id = $1`,
      [draftInternshipId],
    );

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({
      start_date: '2027-07-01',
      end_date: '2027-09-10',
      name: 'Updated Draft Company',
      tax_number: '8877665544',
      sgk_number: null,
      city: 'Konya',
      address: 'Updated test address',
      industry: 'Software',
      contact_phone: null,
      contact_email: 'updated-company@example.test',
      website: null,
      is_verified: false,
      created_by_student_id: result.rows[0].student_id,
    });

    const invalidDateUpdate = await fetch(
      `${BASE_URL}/api/v1/student/internships/${draftInternshipId}/draft`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: foreignStudentCookies,
          'x-csrf-token': foreignStudentCsrfToken,
        },
        body: JSON.stringify({ startDate: '2027-07-01', endDate: '2027-07-15' }),
      },
    );

    expect(invalidDateUpdate.status).toBe(400);

    const unchangedDates = await dbClient.query(
      `SELECT start_date::date::text AS start_date, end_date::date::text AS end_date
       FROM internships WHERE id = $1`,
      [draftInternshipId],
    );
    expect(unchangedDates.rows[0]).toEqual({
      start_date: '2027-07-01',
      end_date: '2027-09-10',
    });

    const insertedLog = await dbClient.query(
      `INSERT INTO daily_logs (internship_id, log_date, content)
       VALUES ($1, $2, $3) RETURNING id`,
      [draftInternshipId, '2027-09-05', 'Out-of-range date validation fixture'],
    );

    try {
      const logRangeUpdate = await fetch(
        `${BASE_URL}/api/v1/student/internships/${draftInternshipId}/draft`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Cookie: foreignStudentCookies,
            'x-csrf-token': foreignStudentCsrfToken,
          },
          body: JSON.stringify({ startDate: '2027-07-01', endDate: '2027-08-31' }),
        },
      );

      expect(logRangeUpdate.status).toBe(400);
      const logRangeError = await logRangeUpdate.json();
      expect(String(logRangeError.message ?? logRangeError.error?.message)).toContain(
        '1 adet günlük kayıt',
      );

      const datesAfterLogRangeRejection = await dbClient.query(
        `SELECT start_date::date::text AS start_date, end_date::date::text AS end_date
         FROM internships WHERE id = $1`,
        [draftInternshipId],
      );
      expect(datesAfterLogRangeRejection.rows[0]).toEqual({
        start_date: '2027-07-01',
        end_date: '2027-09-10',
      });
    } finally {
      await dbClient.query('DELETE FROM daily_logs WHERE id = $1', [insertedLog.rows[0].id]);
    }
  });

  it('Q1: Creating a second active internship while one exists returns 409 CONFLICT', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/student/internships/draft`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: foreignStudentCookies,
        'x-csrf-token': foreignStudentCsrfToken,
      },
      body: JSON.stringify({
        newCompany: {
          name: 'İkinci Staj Ltd.',
          taxNumber: '1231231234',
          city: 'Konya',
          address: 'Meram',
          industry: 'Yazılım',
          contactEmail: 'ikinci@staj.example',
        },
        supervisor: {
          fullName: 'Mehmet Öz',
          branch: 'Yazılım',
          title: 'Yönetici',
          email: 'mehmet@staj.example',
        },
        startDate: '2027-07-01',
        endDate: '2027-08-31',
        scope: ['SOFTWARE'],
        isRemote: false,
      }),
    });
    expect(res.status).toBe(409);
    const body = await res.json();
    const errMsg = body.message || body.error?.message || '';
    expect(errMsg).toMatch(/aktif bir staj/i);
  });

  // -------------------------------------------------------------
  // CROSS-STUDENT ACCESS
  // -------------------------------------------------------------
  it('R2: Cross-student access returns 403 FORBIDDEN', async () => {
    // Student 1 tries to access Student 2's draft internship
    const res = await fetch(`${BASE_URL}/api/v1/student/internships/${draftInternshipId}`, {
      headers: { Cookie: studentCookies },
    });
    expect(res.status).toBe(403);
  });

  // -------------------------------------------------------------
  // DOCUMENT UPLOAD & DELETE
  // -------------------------------------------------------------
  it('4.1.3: Student can upload and delete document on draft internship', async () => {
    // Get document types
    const docTypesRes = await fetch(`${BASE_URL}/api/v1/academic/document-types`, {
      headers: { Cookie: academicCookies },
    });
    expect(docTypesRes.status).toBe(200);
    const docTypes = await docTypesRes.json();
    const targetType = docTypes.find((dt: { source: string }) => dt.source === 'EXTERNAL_UPLOAD') || docTypes[0];
    testDocTypeId = targetType.id;

    // Multipart upload
    const boundary = '----WebKitFormBoundaryTestStudent123';
    const fileContent = '%PDF-1.4 Mock PDF content for test';
    const postData = [
      `--${boundary}`,
      `Content-Disposition: form-data; name="documentTypeId"`,
      '',
      testDocTypeId,
      `--${boundary}`,
      `Content-Disposition: form-data; name="file"; filename="staj_kabul.pdf"`,
      `Content-Type: application/pdf`,
      '',
      fileContent,
      `--${boundary}--`,
      '',
    ].join('\r\n');

    const uploadRes = await fetch(`${BASE_URL}/api/v1/student/internships/${draftInternshipId}/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        Cookie: foreignStudentCookies,
        'x-csrf-token': foreignStudentCsrfToken,
      },
      body: postData,
    });
    expect(uploadRes.status).toBe(201);
    const uploaded = await uploadRes.json();
    expect(uploaded).toHaveProperty('id');
    expect(uploaded.originalFilename).toBe('staj_kabul.pdf');
    uploadedDocId = uploaded.id;

    const ownerDownload = await fetch(
      `${BASE_URL}/api/v1/internships/${draftInternshipId}/documents/${uploadedDocId}/download`,
      { headers: { Cookie: electricalAcademicCookies } },
    );
    expect(ownerDownload.status).toBe(200);
    expect(ownerDownload.headers.get('content-type')).toContain('application/pdf');
    expect(ownerDownload.headers.get('content-disposition')).toBe(
      'attachment; filename="staj_kabul.pdf"',
    );
    expect(Buffer.from(await ownerDownload.arrayBuffer()).toString()).toBe(fileContent);

    const foreignDepartmentDownload = await fetch(
      `${BASE_URL}/api/v1/internships/${draftInternshipId}/documents/${uploadedDocId}/download`,
      { headers: { Cookie: academicCookies } },
    );
    expect(foreignDepartmentDownload.status).toBe(403);

    // Delete document
    const deleteRes = await fetch(`${BASE_URL}/api/v1/student/internships/${draftInternshipId}/documents/${uploadedDocId}`, {
      method: 'DELETE',
      headers: {
        Cookie: foreignStudentCookies,
        'x-csrf-token': foreignStudentCsrfToken,
      },
    });
    expect(deleteRes.status).toBe(200);

    // Re-upload document so submit has required document
    const reUploadRes = await fetch(`${BASE_URL}/api/v1/student/internships/${draftInternshipId}/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        Cookie: foreignStudentCookies,
        'x-csrf-token': foreignStudentCsrfToken,
      },
      body: postData,
    });
    expect(reUploadRes.status).toBe(201);
  });

  // -------------------------------------------------------------
  // WITHDRAW / SUBMIT APPLICATION
  // -------------------------------------------------------------
  it('4.1.3: Student can withdraw a draft or pending commission application', async () => {
    // Create a temporary draft to test withdraw
    const tempDraftRes = await fetch(`${BASE_URL}/api/v1/student/internships/draft`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: withdrawStudentCookies,
        'x-csrf-token': withdrawStudentCsrfToken,
      },
      body: JSON.stringify({
        newCompany: {
          name: 'Geri Çekilecek Firma A.Ş.',
          taxNumber: '4455667788',
          city: 'Konya',
          address: 'Karatay',
          industry: 'Elektrik',
          contactEmail: 'cekil@example.com',
        },
        supervisor: {
          fullName: 'Kemal Güneş',
          branch: 'Elektronik',
          title: 'Tekniker',
          email: 'kemal@cekil.example',
        },
        startDate: '2027-07-01',
        endDate: '2027-08-31',
        scope: ['HARDWARE'],
        isRemote: false,
      }),
    });
    expect(tempDraftRes.status).toBe(201);
    const tempDraft = await tempDraftRes.json();

    const withdrawRes = await fetch(`${BASE_URL}/api/v1/student/internships/${tempDraft.id}/withdraw`, {
      method: 'POST',
      headers: {
        Cookie: withdrawStudentCookies,
        'x-csrf-token': withdrawStudentCsrfToken,
      },
    });
    expect(withdrawRes.status).toBe(201);
    const body = await withdrawRes.json();
    expect(body.status).toBe('WITHDRAWN');
  });

  // -------------------------------------------------------------
  // DAILY LOGS EXPECTED GRID
  // -------------------------------------------------------------
  it('4.1.4: Student can query expected working days grid for internship', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/student/internships/${draftInternshipId}/daily-logs`, {
      headers: { Cookie: foreignStudentCookies },
    });
    expect(res.status).toBe(200);
    const days = await res.json();
    expect(Array.isArray(days)).toBe(true);
    expect(days.length).toBeGreaterThanOrEqual(40);
    expect(days[0]).toHaveProperty('dayNumber');
    expect(days[0]).toHaveProperty('date');
    expect(days[0]).toHaveProperty('isFilled');
  });

  it('preserves the current revision-logbook conflict and leaves completion records unchanged', async () => {
    const original = await dbClient.query(
      'SELECT status, start_date::text AS start_date, end_date::text AS end_date FROM internships WHERE id = $1',
      [draftInternshipId],
    );
    expect(original.rows).toHaveLength(1);
    const studentDepartment = await dbClient.query(
      'SELECT department_id FROM users WHERE id = $1',
      [studentId],
    );
    const holidayRows = await dbClient.query(
      'SELECT holiday_date::text AS holiday_date FROM holidays WHERE department_id = $1 OR department_id IS NULL',
      [studentDepartment.rows[0].department_id],
    );
    const holidays = new Set(holidayRows.rows.map((row) => row.holiday_date.slice(0, 10)));
    const workingDates: string[] = [];
    const candidate = new Date('2030-01-01T00:00:00.000Z');
    while (workingDates.length < 2) {
      const date = candidate.toISOString().slice(0, 10);
      const weekday = candidate.getUTCDay();
      if (weekday !== 0 && weekday !== 6 && !holidays.has(date)) workingDates.push(date);
      candidate.setUTCDate(candidate.getUTCDate() + 1);
    }

    let insertedLogIds: string[] = [];
    let priorHistoryIds: string[] = [];
    let priorTokenHashes: string[] = [];
    let recipientEmail: string | null = null;
    let priorOutboxIds: string[] = [];

    priorHistoryIds = (await dbClient.query(
      'SELECT id FROM internship_status_history WHERE internship_id = $1 ORDER BY id',
      [draftInternshipId],
    )).rows.map((row) => row.id);
    priorTokenHashes = (await dbClient.query(
      'SELECT token_hash::text AS token_hash FROM employer_tokens WHERE internship_id = $1 ORDER BY token_hash',
      [draftInternshipId],
    )).rows.map((row) => row.token_hash);
    const recipient = await dbClient.query(
      `SELECT COALESCE(NULLIF(BTRIM(i.supervisor->>'email'), ''), c.contact_email) AS email
       FROM internships i JOIN companies c ON c.id = i.company_id WHERE i.id = $1`,
      [draftInternshipId],
    );
    recipientEmail = recipient.rows[0]?.email ?? null;
    if (recipientEmail) {
      priorOutboxIds = (await dbClient.query(
        `SELECT id FROM notification_outbox
         WHERE recipient_email = $1 AND subject = 'Öğrenci Staj Değerlendirme Anketi' ORDER BY id`,
        [recipientEmail],
      )).rows.map((row) => row.id);
    }

    try {
      await dbClient.query(
        `UPDATE internships SET status = 'REVISION_REQUESTED', start_date = $2, end_date = $3 WHERE id = $1`,
        [draftInternshipId, workingDates[0], workingDates[1]],
      );
      for (const [index, logDate] of workingDates.entries()) {
        const inserted = await dbClient.query(
          `INSERT INTO daily_logs (internship_id, log_date, content)
           VALUES ($1, $2, $3) RETURNING id`,
          [draftInternshipId, logDate, `Synthetic logbook characterization ${index + 1}`],
        );
        insertedLogIds.push(inserted.rows[0].id);
      }

      const response = await fetch(
        `${BASE_URL}/api/v1/student/internships/${draftInternshipId}/submit-logbook`,
        {
          method: 'POST',
          headers: {
            Cookie: foreignStudentCookies,
            'x-csrf-token': foreignStudentCsrfToken,
          },
        },
      );
      expect(response.status).toBe(409);
      const body = await response.json();
      expect(body.error).toMatchObject({
        code: 'INVALID_STATE',
        message: 'Yalnızca devam eden stajın defteri teslim edilebilir',
      });

      const persisted = await dbClient.query(
        'SELECT status FROM internships WHERE id = $1',
        [draftInternshipId],
      );
      expect(persisted.rows[0].status).toBe('REVISION_REQUESTED');
      expect((await dbClient.query(
        'SELECT id FROM internship_status_history WHERE internship_id = $1 ORDER BY id',
        [draftInternshipId],
      )).rows.map((row) => row.id)).toEqual(priorHistoryIds);
      expect((await dbClient.query(
        'SELECT token_hash::text AS token_hash FROM employer_tokens WHERE internship_id = $1 ORDER BY token_hash',
        [draftInternshipId],
      )).rows.map((row) => row.token_hash)).toEqual(priorTokenHashes);
      if (recipientEmail) {
        expect((await dbClient.query(
          `SELECT id FROM notification_outbox
           WHERE recipient_email = $1 AND subject = 'Öğrenci Staj Değerlendirme Anketi' ORDER BY id`,
          [recipientEmail],
        )).rows.map((row) => row.id)).toEqual(priorOutboxIds);
      }
    } finally {
      try {
        const currentHistoryIds = (await dbClient.query(
          'SELECT id FROM internship_status_history WHERE internship_id = $1',
          [draftInternshipId],
        )).rows.map((row) => row.id).filter((id) => !priorHistoryIds.includes(id));
        if (currentHistoryIds.length) {
          await dbClient.query('DELETE FROM internship_status_history WHERE id = ANY($1::uuid[])', [currentHistoryIds]);
        }
        const currentTokenHashes = (await dbClient.query(
          'SELECT token_hash::text AS token_hash FROM employer_tokens WHERE internship_id = $1',
          [draftInternshipId],
        )).rows.map((row) => row.token_hash).filter((hash) => !priorTokenHashes.includes(hash));
        if (currentTokenHashes.length) {
          await dbClient.query(
            'DELETE FROM employer_tokens WHERE token_hash::text = ANY($1::text[])',
            [currentTokenHashes],
          );
        }
        if (recipientEmail) {
          const currentOutboxIds = (await dbClient.query(
            `SELECT id FROM notification_outbox
             WHERE recipient_email = $1 AND subject = 'Öğrenci Staj Değerlendirme Anketi'`,
            [recipientEmail],
          )).rows.map((row) => row.id).filter((id) => !priorOutboxIds.includes(id));
          if (currentOutboxIds.length) {
            await dbClient.query('DELETE FROM notification_outbox WHERE id = ANY($1::uuid[])', [currentOutboxIds]);
          }
        }
        if (insertedLogIds.length) {
          await dbClient.query('DELETE FROM daily_logs WHERE id = ANY($1::uuid[])', [insertedLogIds]);
        }
      } finally {
        await dbClient.query(
          'UPDATE internships SET status = $2, start_date = $3, end_date = $4 WHERE id = $1',
          [draftInternshipId, original.rows[0].status, original.rows[0].start_date, original.rows[0].end_date],
        );
      }
    }
  });

  // -------------------------------------------------------------
  // IN-APP NOTIFICATIONS
  // -------------------------------------------------------------
  it('5.9: Student can query in-app notifications and mark them as read', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/student/notifications`, {
      headers: { Cookie: studentCookies },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('notifications');
    expect(body).toHaveProperty('unreadCount');
    expect(Array.isArray(body.notifications)).toBe(true);

    if (body.notifications.length > 0) {
      const notifId = body.notifications[0].id;
      const readRes = await fetch(`${BASE_URL}/api/v1/student/notifications/${notifId}/read`, {
        method: 'POST',
        headers: {
          Cookie: studentCookies,
          'x-csrf-token': studentCsrfToken,
        },
      });
      expect(readRes.status).toBe(201);
    }
  });

  it('application form route returns a PDF to its owner and denies another student', async () => {
    const previous = await dbClient.query(
      'SELECT status FROM internships WHERE id = $1',
      [draftInternshipId],
    );
    expect(previous.rows[0]?.status).toBe('DRAFT');

    await dbClient.query(
      "UPDATE internships SET status = 'PENDING_COMMISSION' WHERE id = $1",
      [draftInternshipId],
    );

    try {
      const ownerResponse = await fetch(
        `${BASE_URL}/api/v1/internships/${draftInternshipId}/application-form`,
        { headers: { Cookie: foreignStudentCookies } },
      );
      expect(ownerResponse.status).toBe(200);
      expect(ownerResponse.headers.get('content-type')).toContain('application/pdf');
      expect(ownerResponse.headers.get('content-disposition')).toBe(
        'attachment; filename="basvuru_formu.pdf"',
      );
      expect(Buffer.from(await ownerResponse.arrayBuffer()).subarray(0, 5).toString()).toBe('%PDF-');

      const otherStudentResponse = await fetch(
        `${BASE_URL}/api/v1/internships/${draftInternshipId}/application-form`,
        { headers: { Cookie: studentCookies } },
      );
      expect(otherStudentResponse.status).toBe(403);
    } finally {
      await dbClient.query(
        'UPDATE internships SET status = $2 WHERE id = $1',
        [draftInternshipId, previous.rows[0].status],
      );
    }
  });

  it('general mandatory certificate route generates a student PDF', async () => {
    const response = await fetch(
      `${BASE_URL}/api/v1/internships/documents/zorunlu-staj-belgesi`,
      { headers: { Cookie: studentCookies } },
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/pdf');
    expect(response.headers.get('content-disposition')).toBe(
      'attachment; filename="zorunlu_staj_belgesi.pdf"',
    );
    expect(Buffer.from(await response.arrayBuffer()).subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('Sicil Fişi route generates an evaluated internship PDF for its department academic', async () => {
    const response = await fetch(
      `${BASE_URL}/api/v1/internships/${completedElectricalInternshipId}/sicil-fisi`,
      { headers: { Cookie: electricalAcademicCookies } },
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/pdf');
    expect(response.headers.get('content-disposition')).toBe(
      'attachment; filename="sicil_fisi.pdf"',
    );
    expect(Buffer.from(await response.arrayBuffer()).subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('student internship PDF routes preserve inline filenames and PDF responses', async () => {
    const documents = [
      ['basvuru-formu', 'basvuru-formu.pdf'],
      ['staj-defteri', 'staj-defteri.pdf'],
      ['sicil-fisi', 'sicil-fisi.pdf'],
      ['zorunlu-staj-belgesi', 'zorunlu-staj-belgesi.pdf'],
    ] as const;

    for (const [documentPath, filename] of documents) {
      const response = await fetch(
        `${BASE_URL}/api/v1/student/internships/${completedElectricalInternshipId}/documents/${documentPath}`,
        { headers: { Cookie: completedElectricalStudentCookies } },
      );
      expect(response.status, documentPath).toBe(200);
      expect(response.headers.get('content-type'), documentPath).toContain('application/pdf');
      expect(response.headers.get('content-disposition'), documentPath).toBe(
        `inline; filename="${filename}"`,
      );
      expect(Buffer.from(await response.arrayBuffer()).subarray(0, 5).toString(), documentPath).toBe('%PDF-');
    }
  });

  it('completes an ONGOING student logbook and persists its existing completion effects', async () => {
    const original = await dbClient.query(
      `SELECT student_id, status, start_date::text AS start_date, end_date::text AS end_date, locked
       FROM internships WHERE id = $1`,
      [draftInternshipId],
    );
    expect(original.rows).toHaveLength(1);

    const studentDepartment = await dbClient.query(
      'SELECT department_id FROM users WHERE id = $1',
      [studentId],
    );
    const holidayRows = await dbClient.query(
      'SELECT holiday_date::text AS holiday_date FROM holidays WHERE department_id = $1 OR department_id IS NULL',
      [studentDepartment.rows[0].department_id],
    );
    const holidays = new Set(holidayRows.rows.map((row) => row.holiday_date.slice(0, 10)));
    const workingDates: string[] = [];
    const candidate = new Date('2020-01-01T00:00:00.000Z');
    while (workingDates.length < 2) {
      const date = candidate.toISOString().slice(0, 10);
      const weekday = candidate.getUTCDay();
      if (weekday !== 0 && weekday !== 6 && !holidays.has(date)) workingDates.push(date);
      candidate.setUTCDate(candidate.getUTCDate() + 1);
    }

    const priorHistoryIds = (await dbClient.query(
      'SELECT id FROM internship_status_history WHERE internship_id = $1 ORDER BY id',
      [draftInternshipId],
    )).rows.map((row) => row.id);
    const priorTokens = (await dbClient.query(
      `SELECT token_hash::text AS token_hash, is_used, used_at, consumed_at
       FROM employer_tokens WHERE internship_id = $1 ORDER BY token_hash`,
      [draftInternshipId],
    )).rows;
    const recipient = await dbClient.query(
      `SELECT COALESCE(NULLIF(BTRIM(i.supervisor->>'email'), ''), c.contact_email) AS email
       FROM internships i JOIN companies c ON c.id = i.company_id WHERE i.id = $1`,
      [draftInternshipId],
    );
    const recipientEmail = recipient.rows[0]?.email ?? null;
    expect(recipientEmail).toBeTruthy();
    const priorOutboxIds = recipientEmail
      ? (await dbClient.query(
        `SELECT id FROM notification_outbox
         WHERE recipient_email = $1 AND subject = 'Öğrenci Staj Değerlendirme Anketi' ORDER BY id`,
        [recipientEmail],
      )).rows.map((row) => row.id)
      : [];
    const insertedLogIds: string[] = [];

    try {
      await dbClient.query(
        `UPDATE internships SET status = 'ONGOING', start_date = $2, end_date = $3, locked = false
         WHERE id = $1`,
        [draftInternshipId, workingDates[0], workingDates[1]],
      );
      for (const [index, logDate] of workingDates.entries()) {
        const inserted = await dbClient.query(
          `INSERT INTO daily_logs (internship_id, log_date, content)
           VALUES ($1, $2, $3) RETURNING id`,
          [draftInternshipId, logDate, `Synthetic successful logbook ${index + 1}`],
        );
        insertedLogIds.push(inserted.rows[0].id);
      }

      const response = await fetch(
        `${BASE_URL}/api/v1/student/internships/${draftInternshipId}/submit-logbook`,
        {
          method: 'POST',
          headers: {
            Cookie: foreignStudentCookies,
            'x-csrf-token': foreignStudentCsrfToken,
          },
        },
      );

      expect(response.status).toBe(201);
      const body = await response.json();
      expect(body).toMatchObject({ success: true, status: 'PENDING_EVALUATION' });
      expect(typeof body.stajDefteriGenerated).toBe('boolean');

      const persisted = await dbClient.query(
        'SELECT status FROM internships WHERE id = $1',
        [draftInternshipId],
      );
      expect(persisted.rows[0].status).toBe('PENDING_EVALUATION');

      const newHistory = (await dbClient.query(
        `SELECT id, from_status, to_status, changed_by FROM internship_status_history
         WHERE internship_id = $1 ORDER BY changed_at, id`,
        [draftInternshipId],
      )).rows.filter((row) => !priorHistoryIds.includes(row.id));
      expect(newHistory).toHaveLength(1);
      expect(newHistory[0]).toMatchObject({
        from_status: 'ONGOING',
        to_status: 'PENDING_EVALUATION',
        changed_by: original.rows[0].student_id,
      });

      const tokens = (await dbClient.query(
        `SELECT token_hash::text AS token_hash, is_used, "tokenType" AS token_type
         FROM employer_tokens WHERE internship_id = $1 ORDER BY token_hash`,
        [draftInternshipId],
      )).rows;
      const newTokens = tokens.filter((token) => !priorTokens.some((prior) => prior.token_hash === token.token_hash));
      expect(newTokens).toHaveLength(1);
      expect(newTokens[0]).toMatchObject({ is_used: false, token_type: 'EVALUATION' });
      expect(tokens.filter((token) => !token.is_used)).toEqual([newTokens[0]]);

      const newOutbox = recipientEmail
        ? (await dbClient.query(
          `SELECT id, recipient_email, subject, body FROM notification_outbox
           WHERE recipient_email = $1 AND subject = 'Öğrenci Staj Değerlendirme Anketi' ORDER BY id`,
          [recipientEmail],
        )).rows.filter((row) => !priorOutboxIds.includes(row.id))
        : [];
      expect(newOutbox).toHaveLength(1);
      expect(newOutbox[0].body).toContain('/employer/evaluate/');
    } finally {
      if (insertedLogIds.length) {
        await dbClient.query('DELETE FROM daily_logs WHERE id = ANY($1::uuid[])', [insertedLogIds]);
      }
      const currentHistoryIds = (await dbClient.query(
        'SELECT id FROM internship_status_history WHERE internship_id = $1',
        [draftInternshipId],
      )).rows.map((row) => row.id).filter((id) => !priorHistoryIds.includes(id));
      if (currentHistoryIds.length) {
        await dbClient.query('DELETE FROM internship_status_history WHERE id = ANY($1::uuid[])', [currentHistoryIds]);
      }
      const priorTokenHashes = priorTokens.map((token) => token.token_hash);
      const currentTokenHashes = (await dbClient.query(
        'SELECT token_hash::text AS token_hash FROM employer_tokens WHERE internship_id = $1',
        [draftInternshipId],
      )).rows.map((row) => row.token_hash).filter((hash) => !priorTokenHashes.includes(hash));
      if (currentTokenHashes.length) {
        await dbClient.query('DELETE FROM employer_tokens WHERE token_hash::text = ANY($1::text[])', [currentTokenHashes]);
      }
      for (const token of priorTokens) {
        await dbClient.query(
          'UPDATE employer_tokens SET is_used = $2, used_at = $3, consumed_at = $4 WHERE token_hash = $1',
          [token.token_hash, token.is_used, token.used_at, token.consumed_at],
        );
      }
      if (recipientEmail) {
        const currentOutboxIds = (await dbClient.query(
          `SELECT id FROM notification_outbox
           WHERE recipient_email = $1 AND subject = 'Öğrenci Staj Değerlendirme Anketi'`,
          [recipientEmail],
        )).rows.map((row) => row.id).filter((id) => !priorOutboxIds.includes(id));
        if (currentOutboxIds.length) {
          await dbClient.query('DELETE FROM notification_outbox WHERE id = ANY($1::uuid[])', [currentOutboxIds]);
        }
      }
      await dbClient.query(
        `UPDATE internships SET status = $2, start_date = $3, end_date = $4, locked = $5 WHERE id = $1`,
        [draftInternshipId, original.rows[0].status, original.rows[0].start_date, original.rows[0].end_date, original.rows[0].locked],
      );
    }
  });

  it('submits draft and revision-requested applications after required documents are present', async () => {
    const original = await dbClient.query(
      `SELECT student_id, department_id, status, start_date::text AS start_date,
              end_date::text AS end_date, locked
       FROM internships WHERE id = $1`,
      [draftInternshipId],
    );
    expect(original.rows).toHaveLength(1);

    const requiredTypes = (await dbClient.query(
      `SELECT id, name FROM document_types
       WHERE department_id = $1 AND source = 'EXTERNAL_UPLOAD' AND is_required = true ORDER BY display_order`,
      [original.rows[0].department_id],
    )).rows;
    expect(requiredTypes.length).toBeGreaterThan(0);

    const existingDocuments = (await dbClient.query(
      'SELECT id, document_type_id FROM application_documents WHERE internship_id = $1',
      [draftInternshipId],
    )).rows;
    const existingTypeIds = new Set(existingDocuments.map((document) => document.document_type_id));
    const missingTypes = requiredTypes.filter((type) => !existingTypeIds.has(type.id));
    expect(missingTypes.length).toBeGreaterThan(0);

    const priorHistoryIds = (await dbClient.query(
      'SELECT id FROM internship_status_history WHERE internship_id = $1 ORDER BY id',
      [draftInternshipId],
    )).rows.map((row) => row.id);
    const academics = (await dbClient.query(
      `SELECT email FROM users WHERE role = 'ACADEMIC' AND department_id = $1 AND is_active = true ORDER BY email`,
      [original.rows[0].department_id],
    )).rows.map((row) => row.email);
    expect(academics.length).toBeGreaterThan(0);
    const priorOutboxIds = (await dbClient.query(
      `SELECT id FROM notification_outbox WHERE recipient_email = ANY($1::text[])
       AND subject = 'Yeni Staj Başvurusu İnceleme Bekliyor' ORDER BY id`,
      [academics],
    )).rows.map((row) => row.id);
    const insertedDocumentIds: string[] = [];

    try {
      await dbClient.query(
        `UPDATE internships SET status = 'DRAFT', locked = false WHERE id = $1`,
        [draftInternshipId],
      );

      const rejectedResponse = await fetch(
        `${BASE_URL}/api/v1/student/internships/${draftInternshipId}/submit`,
        {
          method: 'POST',
          headers: {
            Cookie: foreignStudentCookies,
            'x-csrf-token': foreignStudentCsrfToken,
          },
        },
      );
      expect(rejectedResponse.status).toBe(400);
      const rejectedBody = await rejectedResponse.json();
      expect(String(rejectedBody.message ?? rejectedBody.error?.message)).toContain('Zorunlu belge eksik');

      const afterRejectedStatus = await dbClient.query(
        'SELECT status FROM internships WHERE id = $1',
        [draftInternshipId],
      );
      expect(afterRejectedStatus.rows[0].status).toBe('DRAFT');
      expect((await dbClient.query(
        'SELECT id FROM internship_status_history WHERE internship_id = $1 ORDER BY id',
        [draftInternshipId],
      )).rows.map((row) => row.id)).toEqual(priorHistoryIds);

      for (const type of missingTypes) {
        const inserted = await dbClient.query(
          `INSERT INTO application_documents
             (internship_id, document_type_id, file_path, original_filename, status, version_number)
           VALUES ($1, $2, $3, $4, 'PENDING', 1) RETURNING id`,
          [draftInternshipId, type.id, `integration/${type.id}.pdf`, `${type.name}.pdf`],
        );
        insertedDocumentIds.push(inserted.rows[0].id);
      }

      const response = await fetch(
        `${BASE_URL}/api/v1/student/internships/${draftInternshipId}/submit`,
        {
          method: 'POST',
          headers: {
            Cookie: foreignStudentCookies,
            'x-csrf-token': foreignStudentCsrfToken,
          },
        },
      );
      expect(response.status).toBe(201);
      const body = await response.json();
      expect(body.status).toBe('PENDING_COMMISSION');

      const persisted = await dbClient.query(
        'SELECT status FROM internships WHERE id = $1',
        [draftInternshipId],
      );
      expect(persisted.rows[0].status).toBe('PENDING_COMMISSION');

      const newHistory = (await dbClient.query(
        `SELECT id, from_status, to_status, changed_by, reason
         FROM internship_status_history WHERE internship_id = $1 ORDER BY changed_at, id`,
        [draftInternshipId],
      )).rows.filter((row) => !priorHistoryIds.includes(row.id));
      expect(newHistory).toHaveLength(1);
      expect(newHistory[0]).toMatchObject({
        from_status: 'DRAFT',
        to_status: 'PENDING_COMMISSION',
        changed_by: original.rows[0].student_id,
        reason: 'Öğrenci başvuruyu komisyon incelemesine sundu.',
      });

      const newOutbox = (await dbClient.query(
        `SELECT id, recipient_email, subject, body FROM notification_outbox
         WHERE recipient_email = ANY($1::text[]) AND subject = 'Yeni Staj Başvurusu İnceleme Bekliyor'
         ORDER BY id`,
        [academics],
      )).rows.filter((row) => !priorOutboxIds.includes(row.id));
      expect(newOutbox).toHaveLength(academics.length);
      expect(newOutbox.map((row) => row.recipient_email).sort()).toEqual([...academics].sort());
      expect(newOutbox.every((row) => row.body.includes(draftInternshipId))).toBe(true);

      const firstHistoryIds = newHistory.map((row) => row.id);
      const firstOutboxIds = newOutbox.map((row) => row.id);
      await dbClient.query(
        `UPDATE internships SET status = 'REVISION_REQUESTED' WHERE id = $1`,
        [draftInternshipId],
      );

      const revisionResponse = await fetch(
        `${BASE_URL}/api/v1/student/internships/${draftInternshipId}/submit`,
        {
          method: 'POST',
          headers: {
            Cookie: foreignStudentCookies,
            'x-csrf-token': foreignStudentCsrfToken,
          },
        },
      );
      expect(revisionResponse.status).toBe(201);
      expect((await revisionResponse.json()).status).toBe('PENDING_COMMISSION');

      const revisionHistory = (await dbClient.query(
        `SELECT id, from_status, to_status, changed_by FROM internship_status_history
         WHERE internship_id = $1 ORDER BY changed_at, id`,
        [draftInternshipId],
      )).rows.filter((row) => !priorHistoryIds.includes(row.id) && !firstHistoryIds.includes(row.id));
      expect(revisionHistory).toHaveLength(1);
      expect(revisionHistory[0]).toMatchObject({
        from_status: 'REVISION_REQUESTED',
        to_status: 'PENDING_COMMISSION',
        changed_by: original.rows[0].student_id,
      });

      const revisionOutbox = (await dbClient.query(
        `SELECT id, recipient_email, body FROM notification_outbox
         WHERE recipient_email = ANY($1::text[]) AND subject = 'Yeni Staj Başvurusu İnceleme Bekliyor'
         ORDER BY id`,
        [academics],
      )).rows.filter((row) => !priorOutboxIds.includes(row.id) && !firstOutboxIds.includes(row.id));
      expect(revisionOutbox).toHaveLength(academics.length);
      expect(revisionOutbox.every((row) => row.body.includes(draftInternshipId))).toBe(true);
    } finally {
      if (insertedDocumentIds.length) {
        await dbClient.query('DELETE FROM application_documents WHERE id = ANY($1::uuid[])', [insertedDocumentIds]);
      }
      const currentHistoryIds = (await dbClient.query(
        'SELECT id FROM internship_status_history WHERE internship_id = $1',
        [draftInternshipId],
      )).rows.map((row) => row.id).filter((id) => !priorHistoryIds.includes(id));
      if (currentHistoryIds.length) {
        await dbClient.query('DELETE FROM internship_status_history WHERE id = ANY($1::uuid[])', [currentHistoryIds]);
      }
      const currentOutboxIds = (await dbClient.query(
        `SELECT id FROM notification_outbox WHERE recipient_email = ANY($1::text[])
         AND subject = 'Yeni Staj Başvurusu İnceleme Bekliyor'`,
        [academics],
      )).rows.map((row) => row.id).filter((id) => !priorOutboxIds.includes(id));
      if (currentOutboxIds.length) {
        await dbClient.query('DELETE FROM notification_outbox WHERE id = ANY($1::uuid[])', [currentOutboxIds]);
      }
      await dbClient.query(
        `UPDATE internships SET status = $2, start_date = $3, end_date = $4, locked = $5 WHERE id = $1`,
        [draftInternshipId, original.rows[0].status, original.rows[0].start_date, original.rows[0].end_date, original.rows[0].locked],
      );
    }
  });
});
