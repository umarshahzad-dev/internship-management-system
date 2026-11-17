import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from 'pg';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

interface LoginResult {
  id: string;
  role: string;
  departmentId: string | null;
  cookies: string;
}

describe('Student file routes over the isolated API', () => {
  let dbClient: Client;
  let student: LoginResult;
  let sameDepartmentAcademic: LoginResult;
  let foreignDepartmentAcademic: LoginResult;
  let sameDepartmentAdministrative: LoginResult;
  let foreignDepartmentAdministrative: LoginResult;
  let administrator: LoginResult;
  let studentInternshipIds: string[];

  async function login(email: string): Promise<LoginResult> {
    const response = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'Test1234' }),
    });
    expect(response.status).toBe(200);
    const body = await response.json();
    const cookies = response.headers.getSetCookie ? response.headers.getSetCookie() : [];

    return {
      id: body.user.id,
      role: body.user.role,
      departmentId: body.user.departmentId,
      cookies: cookies.map((cookie) => cookie.split(';')[0]).join('; '),
    };
  }

  async function get(path: string, caller: LoginResult) {
    return fetch(`${BASE_URL}${path}`, {
      headers: { Cookie: caller.cookies },
    });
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

    [student, sameDepartmentAcademic, foreignDepartmentAcademic,
      sameDepartmentAdministrative, foreignDepartmentAdministrative, administrator] = await Promise.all([
      login('student.c1@example.com'),
      login('academic@example.com'),
      login('academic.ee@example.com'),
      login('admin_staff@example.com'),
      login('admin_staff.se@example.com'),
      login('admin@example.com'),
    ]);

    expect(student.role).toBe('STUDENT');
    expect(sameDepartmentAcademic.role).toBe('ACADEMIC');
    expect(foreignDepartmentAcademic.role).toBe('ACADEMIC');
    expect(sameDepartmentAdministrative.role).toBe('ADMINISTRATIVE');
    expect(foreignDepartmentAdministrative.role).toBe('ADMINISTRATIVE');
    expect(administrator.role).toBe('ADMIN');
    expect(sameDepartmentAcademic.departmentId).toBe(student.departmentId);
    expect(sameDepartmentAdministrative.departmentId).toBe(student.departmentId);
    expect(foreignDepartmentAcademic.departmentId).not.toBe(student.departmentId);
    expect(foreignDepartmentAdministrative.departmentId).not.toBe(student.departmentId);

    const internships = await dbClient.query(
      `SELECT id FROM internships WHERE student_id = $1 ORDER BY start_date DESC`,
      [student.id],
    );
    studentInternshipIds = internships.rows.map((row: { id: string }) => row.id);
    expect(studentInternshipIds.length).toBeGreaterThan(0);
  });

  afterAll(async () => {
    if (dbClient) await dbClient.end();
  });

  it('returns the same-department student file to the Academic route with existing projections and generated links', async () => {
    const response = await get(
      `/api/v1/academic/students/${student.id}/file`,
      sameDepartmentAcademic,
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.student).toMatchObject({
      id: student.id,
      studentNumber: '20260002',
      departmentId: student.departmentId,
    });
    expect(body.internships.map((internship: { id: string }) => internship.id)).toEqual(
      studentInternshipIds,
    );

    const firstInternship = body.internships[0];
    expect(Array.isArray(firstInternship.documents)).toBe(true);
    expect(Array.isArray(firstInternship.statusHistory)).toBe(true);
    expect(firstInternship.documents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Staj Başvuru Formu',
          type: 'SYSTEM_GENERATED',
          source: 'generated',
          downloadUrl: `/api/v1/internships/${firstInternship.id}/application-form`,
        }),
        expect.objectContaining({
          name: 'Zorunlu Staj Belgesi',
          type: 'SYSTEM_GENERATED',
          source: 'generated',
          downloadUrl: `/api/v1/internships/documents/zorunlu-staj-belgesi?studentId=${student.id}`,
        }),
        expect.objectContaining({
          name: 'Staj Defteri',
          type: 'SYSTEM_GENERATED',
          source: 'generated',
          downloadUrl: `/api/v1/internships/${firstInternship.id}/staj-defteri`,
        }),
        expect.objectContaining({
          name: 'Sicil Fişi',
          type: 'SYSTEM_GENERATED',
          source: 'generated',
          downloadUrl: `/api/v1/internships/${firstInternship.id}/sicil-fisi`,
        }),
      ]),
    );
  });

  it('returns the same student-file projection through the Administrative route alias', async () => {
    const response = await get(
      `/api/v1/admin-staff/students/${student.id}/file`,
      sameDepartmentAdministrative,
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.student.id).toBe(student.id);
    expect(body.internships.map((internship: { id: string }) => internship.id)).toEqual(
      studentInternshipIds,
    );
  });

  it('denies Academic and Administrative callers from another department', async () => {
    const [academicResponse, administrativeResponse] = await Promise.all([
      get(`/api/v1/academic/students/${student.id}/file`, foreignDepartmentAcademic),
      get(`/api/v1/admin-staff/students/${student.id}/file`, foreignDepartmentAdministrative),
    ]);

    expect(academicResponse.status).toBe(403);
    expect(administrativeResponse.status).toBe(403);
  });

  it('denies a Student role on both staff file routes', async () => {
    const [academicResponse, administrativeResponse] = await Promise.all([
      get(`/api/v1/academic/students/${student.id}/file`, student),
      get(`/api/v1/admin-staff/students/${student.id}/file`, student),
    ]);

    expect(academicResponse.status).toBe(403);
    expect(administrativeResponse.status).toBe(403);
  });

  it('allows the existing ADMIN department-scope bypass on both route aliases', async () => {
    const [academicResponse, administrativeResponse] = await Promise.all([
      get(`/api/v1/academic/students/${student.id}/file`, administrator),
      get(`/api/v1/admin-staff/students/${student.id}/file`, administrator),
    ]);

    expect(academicResponse.status).toBe(200);
    expect(administrativeResponse.status).toBe(200);
  });
});
