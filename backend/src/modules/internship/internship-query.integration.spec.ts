import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from 'pg';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

interface LoginResult {
  id: string;
  role: string;
  departmentId: string;
  cookies: string;
}

describe('Internship query routes over the isolated API', () => {
  let dbClient: Client;
  let student: LoginResult;
  let sameDepartmentStudent: LoginResult;
  let academic: LoginResult;
  let otherDepartmentAcademic: LoginResult;
  let studentInternshipId: string;

  async function login(email: string): Promise<LoginResult> {
    const response = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'Test1234' }),
    });
    expect(response.status).toBe(200);
    const body = await response.json();
    const rawCookies = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
    return {
      id: body.user.id,
      role: body.user.role,
      departmentId: body.user.departmentId,
      cookies: rawCookies.map((cookie) => cookie.split(';')[0]).join('; '),
    };
  }

  async function get(path: string, user: LoginResult) {
    return fetch(`${BASE_URL}${path}`, { headers: { Cookie: user.cookies } });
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

    [student, sameDepartmentStudent, academic, otherDepartmentAcademic] = await Promise.all([
      login('student.c1@example.com'),
      login('student.c2@example.com'),
      login('academic@example.com'),
      login('academic.se@example.com'),
    ]);
    expect(student.role).toBe('STUDENT');
    expect(sameDepartmentStudent.role).toBe('STUDENT');
    expect(academic.role).toBe('ACADEMIC');
    expect(otherDepartmentAcademic.role).toBe('ACADEMIC');
    expect(student.departmentId).toBe(academic.departmentId);
    expect(student.departmentId).not.toBe(otherDepartmentAcademic.departmentId);

    const rows = await dbClient.query(
      `SELECT id FROM internships WHERE student_id = $1 ORDER BY created_at ASC LIMIT 1`,
      [student.id],
    );
    expect(rows.rows).toHaveLength(1);
    studentInternshipId = rows.rows[0].id;
  });

  afterAll(async () => {
    if (dbClient) await dbClient.end();
  });

  it('lists and paginates only the authenticated student internships', async () => {
    const response = await get('/api/v1/internships?page=1&pageSize=1', student);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.page).toBe(1);
    expect(body.pageSize).toBe(1);
    expect(body.total).toBeGreaterThanOrEqual(1);
    expect(body.items).toHaveLength(1);
    expect(body.items[0].studentId).toBe(student.id);
  });

  it('returns detail and status history to the owning student', async () => {
    const detail = await get(`/api/v1/internships/${studentInternshipId}`, student);
    expect(detail.status).toBe(200);
    const detailBody = await detail.json();
    expect(detailBody.id).toBe(studentInternshipId);
    expect(detailBody.studentId).toBe(student.id);

    const history = await get(`/api/v1/internships/${studentInternshipId}/history`, student);
    expect(history.status).toBe(200);
    expect(Array.isArray(await history.json())).toBe(true);
  });

  it('denies another student access to internship detail and history', async () => {
    const detail = await get(`/api/v1/internships/${studentInternshipId}`, sameDepartmentStudent);
    expect(detail.status).toBe(403);

    const history = await get(`/api/v1/internships/${studentInternshipId}/history`, sameDepartmentStudent);
    expect(history.status).toBe(403);
  });

  it('lists only the authenticated academic department and denies foreign-department detail/history', async () => {
    const list = await get('/api/v1/internships?page=1&pageSize=100', academic);
    expect(list.status).toBe(200);
    const body = await list.json();
    expect(body.items.length).toBeGreaterThan(0);
    expect(body.items.every((item: { departmentId: string }) => item.departmentId === academic.departmentId)).toBe(true);

    const ownDetail = await get(`/api/v1/internships/${studentInternshipId}`, academic);
    expect(ownDetail.status).toBe(200);
    const foreignDetail = await get(`/api/v1/internships/${studentInternshipId}`, otherDepartmentAcademic);
    expect(foreignDetail.status).toBe(403);

    const foreignHistory = await get(`/api/v1/internships/${studentInternshipId}/history`, otherDepartmentAcademic);
    expect(foreignHistory.status).toBe(403);
  });
});
