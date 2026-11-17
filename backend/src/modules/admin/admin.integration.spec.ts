import { beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'crypto';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

describe('Admin report controller integration', () => {
  let adminCookies = '';
  let adminCsrfToken = '';

  beforeAll(async () => {
    const login = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.com', password: 'Test1234' }),
    });
    expect(login.status).toBe(200);
    const loginBody = await login.json();
    adminCsrfToken = loginBody.csrfToken;
    adminCookies = (login.headers.getSetCookie?.() || [])
      .map((cookie) => cookie.split(';')[0])
      .join('; ');
  });

  it('preserves historical-term and workbook download routes', async () => {
    const headers = { Cookie: adminCookies };
    const termsResponse = await fetch(`${BASE_URL}/api/v1/admin/historical-terms`, {
      headers,
    });
    expect(termsResponse.status).toBe(200);
    const terms = await termsResponse.json();
    expect(Array.isArray(terms)).toBe(true);

    const currentResponse = await fetch(
      `${BASE_URL}/api/v1/admin/reports/current-term`,
      { headers },
    );
    expect(currentResponse.status).toBe(200);
    expect(currentResponse.headers.get('content-type')).toContain(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    expect(currentResponse.headers.get('content-disposition')).toMatch(
      /^attachment; filename="KTUN_IMAS_Rapor_/,
    );
    expect(Array.from(new Uint8Array(await currentResponse.arrayBuffer())).slice(0, 2))
      .toEqual([0x50, 0x4b]);

    if (terms.length > 0) {
      const historicalResponse = await fetch(
        `${BASE_URL}/api/v1/admin/reports/historical/${terms[0].id}`,
        { headers },
      );
      expect(historicalResponse.status).toBe(200);
      expect(historicalResponse.headers.get('content-type')).toContain(
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      expect(historicalResponse.headers.get('content-disposition')).toMatch(
        /^attachment; filename="KTUN_IMAS_Rapor_Arsiv_/,
      );
      expect(Array.from(new Uint8Array(await historicalResponse.arrayBuffer())).slice(0, 2))
        .toEqual([0x50, 0x4b]);
    }
  });

  it('preserves admin internship list and detail query responses', async () => {
    const headers = { Cookie: adminCookies };
    const listResponse = await fetch(
      `${BASE_URL}/api/v1/admin/internships?page=1&pageSize=1`,
      { headers },
    );
    expect(listResponse.status).toBe(200);
    const listing = await listResponse.json();
    expect(listing).toMatchObject({ page: 1, pageSize: 1 });
    expect(Array.isArray(listing.items)).toBe(true);
    expect(typeof listing.total).toBe('number');

    if (listing.items.length > 0) {
      const listed = listing.items[0];
      const detailResponse = await fetch(
        `${BASE_URL}/api/v1/admin/internships/${listed.id}`,
        { headers },
      );
      expect(detailResponse.status).toBe(200);
      expect(await detailResponse.json()).toEqual(listed);
    }

    const missingResponse = await fetch(
      `${BASE_URL}/api/v1/admin/internships/00000000-0000-4000-8000-000000000001`,
      { headers },
    );
    expect(missingResponse.status).toBe(404);
  });

  it('deletes an empty department through the existing guarded API and persistence adapter', async () => {
    const { Client } = await import('pg');
    const client = new Client({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'imas',
    });
    await client.connect();

    let departmentId = '';
    const name = `Behavior-preserved delete ${randomUUID()}`;
    try {
      const createResponse = await fetch(`${BASE_URL}/api/v1/departments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookies,
          'x-csrf-token': adminCsrfToken,
        },
        body: JSON.stringify({
          name,
          facultyName: 'Synthetic Faculty',
          minInternshipDays: 25,
          maxInternshipDays: 65,
        }),
      });
      expect(createResponse.status, await createResponse.clone().text()).toBe(201);
      const created = await createResponse.json();
      departmentId = created.id;
      expect(created).toMatchObject({
        name,
        facultyName: 'Synthetic Faculty',
        minInternshipDays: 25,
        maxInternshipDays: 65,
      });

      const persistedBeforeDelete = await client.query(
        'SELECT id, name, faculty_name FROM departments WHERE id = $1',
        [departmentId],
      );
      expect(persistedBeforeDelete.rows).toMatchObject([{
        id: departmentId,
        name,
        faculty_name: 'Synthetic Faculty',
      }]);

      const deleteResponse = await fetch(`${BASE_URL}/api/v1/departments/${departmentId}`, {
        method: 'DELETE',
        headers: {
          Cookie: adminCookies,
          'x-csrf-token': adminCsrfToken,
        },
      });
      expect(deleteResponse.status, await deleteResponse.clone().text()).toBe(200);
      await expect(deleteResponse.json()).resolves.toEqual({
        success: true,
        message: 'Bölüm başarıyla silindi.',
      });

      const persistedAfterDelete = await client.query(
        'SELECT COUNT(*)::int AS count FROM departments WHERE id = $1',
        [departmentId],
      );
      expect(persistedAfterDelete.rows[0].count).toBe(0);
    } finally {
      if (departmentId) {
        await client.query('DELETE FROM departments WHERE id = $1', [departmentId]);
      }
      await client.end();
    }
  });

  it('preserves a department when its existing user dependency blocks deletion', async () => {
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
      const department = await client.query(
        `SELECT d.id, COUNT(u.id)::int AS user_count
         FROM departments d
         INNER JOIN users u ON u.department_id = d.id
         GROUP BY d.id
         ORDER BY user_count DESC
         LIMIT 1`,
      );
      expect(department.rows).toHaveLength(1);

      const { id, user_count: userCount } = department.rows[0];
      const deleteResponse = await fetch(`${BASE_URL}/api/v1/departments/${id}`, {
        method: 'DELETE',
        headers: {
          Cookie: adminCookies,
          'x-csrf-token': adminCsrfToken,
        },
      });
      expect(deleteResponse.status, await deleteResponse.clone().text()).toBe(409);

      const persistedAfterDelete = await client.query(
        `SELECT d.id, COUNT(u.id)::int AS user_count
         FROM departments d
         LEFT JOIN users u ON u.department_id = d.id
         WHERE d.id = $1
         GROUP BY d.id`,
        [id],
      );
      expect(persistedAfterDelete.rows).toEqual([{ id, user_count: userCount }]);
    } finally {
      await client.end();
    }
  });

  it('preserves a department when an internship exists without department users', async () => {
    const { Client } = await import('pg');
    const client = new Client({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'imas',
    });
    await client.connect();

    let departmentId = '';
    try {
      const createResponse = await fetch(`${BASE_URL}/api/v1/departments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminCookies,
          'x-csrf-token': adminCsrfToken,
        },
        body: JSON.stringify({
          name: `Behavior-preserved internship guard ${randomUUID()}`,
          facultyName: 'Synthetic Faculty',
          minInternshipDays: 25,
          maxInternshipDays: 65,
        }),
      });
      expect(createResponse.status, await createResponse.clone().text()).toBe(201);
      departmentId = (await createResponse.json()).id;

      const fixture = await client.query(
        `SELECT
           (SELECT id FROM users WHERE role = 'STUDENT' ORDER BY id LIMIT 1) AS student_id,
           (SELECT id FROM companies ORDER BY id LIMIT 1) AS company_id`,
      );
      expect(fixture.rows).toHaveLength(1);
      expect(fixture.rows[0].student_id).toBeTruthy();
      expect(fixture.rows[0].company_id).toBeTruthy();

      const insertedInternship = await client.query(
        `INSERT INTO internships (department_id, student_id, company_id, start_date, end_date)
         VALUES ($1, $2, $3, '2026-06-01', '2026-06-02')
         RETURNING id`,
        [departmentId, fixture.rows[0].student_id, fixture.rows[0].company_id],
      );
      expect(insertedInternship.rows).toHaveLength(1);

      const deleteResponse = await fetch(`${BASE_URL}/api/v1/departments/${departmentId}`, {
        method: 'DELETE',
        headers: {
          Cookie: adminCookies,
          'x-csrf-token': adminCsrfToken,
        },
      });
      expect(deleteResponse.status, await deleteResponse.clone().text()).toBe(409);

      const persisted = await client.query(
        `SELECT
           (SELECT COUNT(*)::int FROM users WHERE department_id = $1) AS user_count,
           (SELECT COUNT(*)::int FROM internships WHERE department_id = $1) AS internship_count,
           (SELECT COUNT(*)::int FROM departments WHERE id = $1) AS department_count`,
        [departmentId],
      );
      expect(persisted.rows).toEqual([{
        user_count: 0,
        internship_count: 1,
        department_count: 1,
      }]);
    } finally {
      if (departmentId) {
        await client.query('DELETE FROM internships WHERE department_id = $1', [departmentId]);
        await client.query('DELETE FROM departments WHERE id = $1', [departmentId]);
      }
      await client.end();
    }
  });
});
