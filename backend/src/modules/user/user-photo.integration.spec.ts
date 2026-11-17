import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from 'pg';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

interface LoginResult {
  id: string;
  cookies: string;
  csrfToken: string;
}

describe('profile photo access through the isolated API', () => {
  let dbClient: Client;
  let photoOwner: LoginResult;
  let originalPhotoPath: string | null = null;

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
      cookies: cookies.map((cookie) => cookie.split(';')[0]).join('; '),
      csrfToken: body.csrfToken,
    };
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
    photoOwner = await login('academic.se@example.com');
    const user = await dbClient.query(
      'SELECT profile_photo_path FROM users WHERE id = $1',
      [photoOwner.id],
    );
    expect(user.rows).toHaveLength(1);
    originalPhotoPath = user.rows[0].profile_photo_path;
  });

  afterAll(async () => {
    if (dbClient && photoOwner) {
      await dbClient.query(
        'UPDATE users SET profile_photo_path = $2 WHERE id = $1',
        [photoOwner.id, originalPhotoPath],
      );
      await dbClient.end();
    }
  });

  it.skipIf(process.env.PROFILE_PHOTO_FIXTURE !== 'true')(
    'serves an uploaded profile photo to another authenticated user',
    async () => {
      const requester = await login('student.se2@example.com');
      const imageBytes = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
        0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
        0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
        0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
        0x89, 0x00, 0x00, 0x00, 0x0b, 0x49, 0x44, 0x41,
        0x54, 0x78, 0x9c, 0x63, 0x60, 0x00, 0x02, 0x00,
        0x00, 0x05, 0x00, 0x01, 0xa5, 0xf6, 0x45, 0x40,
        0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44,
        0xae, 0x42, 0x60, 0x82,
      ]);
      const form = new FormData();
      form.append('file', new Blob([imageBytes], { type: 'image/png' }), 'audit-profile.png');

      const upload = await fetch(`${BASE_URL}/api/v1/users/me/photo`, {
        method: 'POST',
        headers: { Cookie: photoOwner.cookies, 'X-CSRF-Token': photoOwner.csrfToken },
        body: form,
      });
      expect(upload.status).toBe(201);
      const uploadResult = await upload.json();
      expect(uploadResult.profilePhotoPath).toMatch(/profile-photos[\\/]\S+\.png$/);

      const persisted = await dbClient.query(
        'SELECT profile_photo_path FROM users WHERE id = $1',
        [photoOwner.id],
      );
      expect(persisted.rows[0].profile_photo_path).toBe(uploadResult.profilePhotoPath);

      const ownPhoto = await fetch(`${BASE_URL}/api/v1/users/me/photo`, {
        headers: { Cookie: photoOwner.cookies },
      });
      expect(ownPhoto.status).toBe(200);
      expect(ownPhoto.headers.get('content-type')).toContain('image/png');
      expect(Buffer.from(await ownPhoto.arrayBuffer())).toEqual(imageBytes);

      const otherUsersPhoto = await fetch(
        `${BASE_URL}/api/v1/users/${photoOwner.id}/photo`,
        { headers: { Cookie: requester.cookies } },
      );
      expect(otherUsersPhoto.status).toBe(200);
      expect(otherUsersPhoto.headers.get('content-type')).toContain('image/png');
      expect(otherUsersPhoto.headers.get('cache-control')).toBe('public, max-age=3600');
      expect(Buffer.from(await otherUsersPhoto.arrayBuffer())).toEqual(imageBytes);

      const unauthenticated = await fetch(`${BASE_URL}/api/v1/users/${photoOwner.id}/photo`);
      expect(unauthenticated.status).toBe(401);
    },
  );
});
