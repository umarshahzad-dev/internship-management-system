import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Client } from 'pg';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';
const UNVERIFIED_COMPANY_TAX_NUMBER = '4200000005';

describe('Company authorization integration', () => {
  let dbClient: Client;
  let adminCookies = '';
  let adminCsrfToken = '';
  let studentCookies = '';
  let companyId = '';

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
      body: JSON.stringify({ email: 'admin@example.com', password: 'Test1234' }),
    });
    expect(login.status).toBe(200);
    const loginBody = await login.json();
    adminCsrfToken = loginBody.csrfToken;
    adminCookies = (login.headers.getSetCookie?.() || [])
      .map((cookie) => cookie.split(';')[0])
      .join('; ');

    const studentLogin = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@example.com', password: 'Test1234' }),
    });
    expect(studentLogin.status).toBe(200);
    studentCookies = (studentLogin.headers.getSetCookie?.() || [])
      .map((cookie) => cookie.split(';')[0])
      .join('; ');

    const company = await dbClient.query(
      'SELECT id, is_verified FROM companies WHERE tax_number = $1',
      [UNVERIFIED_COMPANY_TAX_NUMBER],
    );
    expect(company.rows[0]?.is_verified).toBe(false);
    companyId = company.rows[0].id;
  });

  beforeEach(async () => {
    await dbClient.query('UPDATE companies SET is_verified = false WHERE id = $1', [companyId]);
  });

  afterAll(async () => {
    if (dbClient) {
      if (companyId) {
        await dbClient.query(
          'UPDATE companies SET is_verified = false WHERE id = $1',
          [companyId],
        );
      }
      await dbClient.end();
    }
  });

  it('rejects an Admin company verification POST without a CSRF header', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/companies/${companyId}/verify`, {
      method: 'POST',
      headers: { Cookie: adminCookies },
    });

    expect(response.status).toBe(403);
    const result = await dbClient.query(
      'SELECT is_verified FROM companies WHERE id = $1',
      [companyId],
    );
    expect(result.rows[0]?.is_verified).toBe(false);
    expect(adminCsrfToken).toBeTruthy();
  });

  it('rejects a Student attempting to verify a company despite Admin role metadata', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/companies/${companyId}/verify`, {
      method: 'POST',
      headers: { Cookie: studentCookies },
    });

    expect(response.status).toBe(403);
    const result = await dbClient.query(
      'SELECT is_verified FROM companies WHERE id = $1',
      [companyId],
    );
    expect(result.rows[0]?.is_verified).toBe(false);
  });

  it('accepts a text/csv import for Admin with CSRF token', async () => {
    const taxNumber = '1000000018';
    await dbClient.query('DELETE FROM companies WHERE tax_number = $1', [taxNumber]);
    const body = new FormData();
    body.append(
      'file',
      new Blob([`name,taxnumber\nCSV Fixture,${taxNumber}`], { type: 'text/csv' }),
      'companies.csv',
    );

    const response = await fetch(`${BASE_URL}/api/v1/companies/import`, {
      method: 'POST',
      headers: {
        Cookie: adminCookies,
        'X-CSRF-Token': adminCsrfToken,
      },
      body,
    });

    expect(response.status).toBe(201);
    const result = await dbClient.query(
      'SELECT count(*)::int AS count FROM companies WHERE tax_number = $1',
      [taxNumber],
    );
    expect(result.rows[0]?.count).toBe(1);
    await dbClient.query('DELETE FROM companies WHERE tax_number = $1', [taxNumber]);
  });
});
