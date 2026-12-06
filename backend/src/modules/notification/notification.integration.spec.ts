import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from 'pg';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

describe('Notification inbox integration', () => {
  let dbClient: Client;
  let cookies = '';
  let csrfToken = '';
  let userId = '';
  const email = 'student.se3@example.com';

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
      body: JSON.stringify({ email, password: 'Test1234' }),
    });
    expect(login.status).toBe(200);

    const loginBody = await login.json();
    userId = loginBody.user.id;
    csrfToken = loginBody.csrfToken;
    cookies = (login.headers.getSetCookie?.() ?? [])
      .map((cookie) => cookie.split(';')[0])
      .join('; ');
  });

  afterAll(async () => {
    await dbClient?.end();
  });

  it('returns the recipient inbox projection and unread count', async () => {
    const response = await fetch(`${BASE_URL}/api/v1/notifications`, {
      headers: { Cookie: cookies },
    });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body.notifications)).toBe(true);
    expect(body.notifications.length).toBeGreaterThan(0);
    expect(body.unreadCount).toBe(
      body.notifications.filter((notification: { readAt: string | null }) => !notification.readAt)
        .length,
    );
    expect(body.notifications[0]).toMatchObject({
      id: expect.any(String),
      title: expect.any(String),
      subject: expect.any(String),
      body: expect.any(String),
      createdAt: expect.any(String),
    });
  });

  it('marks one notification and then all recipient notifications read', async () => {
    const ownNotification = await dbClient.query(
      `SELECT id FROM notification_outbox
       WHERE recipient_user_id = $1 OR recipient_email = $2
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId, email],
    );
    expect(ownNotification.rows).toHaveLength(1);

    const markOne = await fetch(
      `${BASE_URL}/api/v1/notifications/${ownNotification.rows[0].id}/read`,
      {
        method: 'POST',
        headers: { Cookie: cookies, 'x-csrf-token': csrfToken },
      },
    );
    expect(markOne.status).toBe(201);
    expect(await markOne.json()).toEqual({ success: true });

    const readOne = await dbClient.query(
      'SELECT read_at FROM notification_outbox WHERE id = $1',
      [ownNotification.rows[0].id],
    );
    expect(readOne.rows[0]?.read_at).not.toBeNull();

    const markAll = await fetch(`${BASE_URL}/api/v1/notifications/read-all`, {
      method: 'POST',
      headers: { Cookie: cookies, 'x-csrf-token': csrfToken },
    });
    expect(markAll.status).toBe(201);
    expect(await markAll.json()).toEqual({ success: true });

    const unreadOwnNotifications = await dbClient.query(
      `SELECT count(*)::int AS count FROM notification_outbox
       WHERE (recipient_user_id = $1 OR recipient_email = $2) AND read_at IS NULL`,
      [userId, email],
    );
    expect(unreadOwnNotifications.rows[0].count).toBe(0);

    const otherRecipientNotification = await dbClient.query(
      `SELECT read_at FROM notification_outbox
       WHERE recipient_email = $1
         AND subject = 'Staj Değerlendirme Sonucunuz Açıklandı'`,
      ['student.c3@example.com'],
    );
    expect(otherRecipientNotification.rows[0]?.read_at).toBeNull();
  });
});
