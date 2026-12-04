import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from 'pg';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

interface LoginResult {
  id: string;
  role: string;
  departmentId: string | null;
  cookies: string;
  csrfToken: string;
}

interface ScoringSnapshot {
  status: string;
  grades: number;
  history: number;
}

describe('Academic scoring route over the isolated API', () => {
  let dbClient: Client;
  let scoringAcademic: LoginResult;
  let foreignAcademic: LoginResult;
  let student: LoginResult;
  let internshipId: string;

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
      csrfToken: body.csrfToken,
    };
  }

  async function enterScore(caller: LoginResult, logQuality = 80, reportQuality = 80) {
    return fetch(`${BASE_URL}/api/v1/internships/${internshipId}/academic-score`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: caller.cookies,
        'x-csrf-token': caller.csrfToken,
      },
      body: JSON.stringify({ logQuality, reportQuality }),
    });
  }

  async function getGrade(caller: LoginResult, id: string) {
    return fetch(`${BASE_URL}/api/v1/internships/${id}/grade`, {
      headers: { Cookie: caller.cookies },
    });
  }

  async function readSnapshot(): Promise<ScoringSnapshot> {
    const [internship, grades, history] = await Promise.all([
      dbClient.query('SELECT status FROM internships WHERE id = $1', [internshipId]),
      dbClient.query('SELECT COUNT(*)::int AS count FROM final_grades WHERE internship_id = $1', [internshipId]),
      dbClient.query(
        'SELECT COUNT(*)::int AS count FROM internship_status_history WHERE internship_id = $1',
        [internshipId],
      ),
    ]);

    expect(internship.rows).toHaveLength(1);
    return {
      status: internship.rows[0].status,
      grades: grades.rows[0].count,
      history: history.rows[0].count,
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

    [scoringAcademic, foreignAcademic, student] = await Promise.all([
      login('academic.se@example.com'),
      login('academic@example.com'),
      login('student.se2@example.com'),
    ]);

    expect(scoringAcademic.role).toBe('ACADEMIC');
    expect(foreignAcademic.role).toBe('ACADEMIC');
    expect(student.role).toBe('STUDENT');
    expect(scoringAcademic.departmentId).toBe(student.departmentId);
    expect(foreignAcademic.departmentId).not.toBe(student.departmentId);

    const internship = await dbClient.query(
      `SELECT id, status FROM internships
       WHERE student_id = $1 AND department_id = $2
       ORDER BY created_at LIMIT 1`,
      [student.id, student.departmentId],
    );
    expect(internship.rows).toHaveLength(1);
    expect(internship.rows[0].status).toBe('PENDING_EVALUATION');
    internshipId = internship.rows[0].id;
  });

  afterAll(async () => {
    if (dbClient) await dbClient.end();
  });

  it('rejects PENDING_EVALUATION at the existing EVALUATION-only gate without writes', async () => {
    const before = await readSnapshot();
    const response = await enterScore(scoringAcademic);

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: 'INVALID_STATE_TRANSITION',
        message: 'Only EVALUATION internships can be graded',
      },
    });
    await expect(readSnapshot()).resolves.toEqual(before);
  });

  it('denies a foreign-department Academic before the state gate and preserves rows', async () => {
    const before = await readSnapshot();
    const response = await enterScore(foreignAcademic);

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'FORBIDDEN', message: 'Academic cannot score other departments' },
    });
    await expect(readSnapshot()).resolves.toEqual(before);
  });

  it('denies a Student role and preserves the scoring records', async () => {
    const before = await readSnapshot();
    const response = await enterScore(student);

    expect(response.status).toBe(403);
    await expect(readSnapshot()).resolves.toEqual(before);
  });

  it('rejects out-of-range scores at the request boundary without writes', async () => {
    const before = await readSnapshot();
    const response = await enterScore(scoringAcademic, 101, 80);

    expect(response.status).toBe(400);
    await expect(readSnapshot()).resolves.toEqual(before);
  });

  it('persists the existing EVALUATION to GRADED scoring transition', async () => {
    const original = await readSnapshot();
    expect(original.status).toBe('PENDING_EVALUATION');
    expect(original.grades).toBe(0);

    let evaluationId: string | undefined;
    try {
      await dbClient.query('UPDATE internships SET status = $2 WHERE id = $1', [internshipId, 'EVALUATION']);
      const evaluation = await dbClient.query(
        `INSERT INTO employer_evaluations
           (internship_id, method, employer_name, entered_by, grades, comments, scanned_sicil_fisi_path)
         VALUES ($1, 'DIGITAL', 'Isolated scoring fixture', NULL, $2::jsonb, NULL, NULL)
         RETURNING id`,
        [
          internshipId,
          JSON.stringify({
            attendance: { letter: 'B', score: 4 },
            effort: { letter: 'B', score: 4 },
            timeliness: { letter: 'B', score: 4 },
            conduct: { letter: 'B', score: 4 },
            teamwork: { letter: 'B', score: 4 },
            ethics: { letter: 'B', score: 4 },
            self_improvement: { letter: 'B', score: 4 },
          }),
        ],
      );
      evaluationId = evaluation.rows[0].id;

      const response = await enterScore(scoringAcademic);
      expect(response.status).toBe(201);
      const body = await response.json();
      expect(body).toMatchObject({ internshipId, employerScore: 80, letterGrade: expect.any(String) });

      const [after, persistedGrade, transition] = await Promise.all([
        readSnapshot(),
        dbClient.query(
          `SELECT employer_score, academic_score, final_score, letter_grade
           FROM final_grades WHERE internship_id = $1`,
          [internshipId],
        ),
        dbClient.query(
          `SELECT from_status, to_status, changed_by
           FROM internship_status_history
           WHERE internship_id = $1 AND changed_by = $2
           ORDER BY changed_at DESC LIMIT 1`,
          [internshipId, scoringAcademic.id],
        ),
      ]);

      expect(after).toEqual({ status: 'GRADED', grades: original.grades + 1, history: original.history + 1 });
      expect(persistedGrade.rows).toHaveLength(1);
      expect(Number(persistedGrade.rows[0].employer_score)).toBe(body.employerScore);
      expect(Number(persistedGrade.rows[0].academic_score)).toBe(body.academicScore);
      expect(Number(persistedGrade.rows[0].final_score)).toBe(body.finalScore);
      expect(persistedGrade.rows[0].letter_grade).toBe(body.letterGrade);
      expect(transition.rows).toEqual([
        { from_status: 'EVALUATION', to_status: 'GRADED', changed_by: scoringAcademic.id },
      ]);
    } finally {
      await dbClient.query('DELETE FROM final_grades WHERE internship_id = $1', [internshipId]);
      await dbClient.query(
        `DELETE FROM internship_status_history
         WHERE internship_id = $1 AND from_status = 'EVALUATION' AND to_status = 'GRADED' AND changed_by = $2`,
        [internshipId, scoringAcademic.id],
      );
      if (evaluationId) await dbClient.query('DELETE FROM employer_evaluations WHERE id = $1', [evaluationId]);
      await dbClient.query('UPDATE internships SET status = $2 WHERE id = $1', [internshipId, original.status]);
    }
  });

  it('rolls back final_grades and status updates atomically when status-history insertion fails', async () => {
    const original = await readSnapshot();
    expect(original.status).toBe('PENDING_EVALUATION');
    expect(original.grades).toBe(0);

    let evaluationId: string | undefined;
    await dbClient.query(`
      CREATE OR REPLACE FUNCTION fail_scoring_history_insert()
      RETURNS trigger AS $$
      BEGIN
        RAISE EXCEPTION 'synthetic scoring history persistence failure';
      END;
      $$ LANGUAGE plpgsql;
    `);

    try {
      await dbClient.query(`
        CREATE TRIGGER fail_scoring_history_insert
        BEFORE INSERT ON internship_status_history
        FOR EACH ROW EXECUTE FUNCTION fail_scoring_history_insert();
      `);
      await dbClient.query('UPDATE internships SET status = $2 WHERE id = $1', [internshipId, 'EVALUATION']);
      const evaluation = await dbClient.query(
        `INSERT INTO employer_evaluations
           (internship_id, method, employer_name, entered_by, grades, comments, scanned_sicil_fisi_path)
         VALUES ($1, 'DIGITAL', 'Isolated scoring failure fixture', NULL, $2::jsonb, NULL, NULL)
         RETURNING id`,
        [
          internshipId,
          JSON.stringify({
            attendance: { letter: 'B', score: 4 },
            effort: { letter: 'B', score: 4 },
            timeliness: { letter: 'B', score: 4 },
            conduct: { letter: 'B', score: 4 },
            teamwork: { letter: 'B', score: 4 },
            ethics: { letter: 'B', score: 4 },
            self_improvement: { letter: 'B', score: 4 },
          }),
        ],
      );
      evaluationId = evaluation.rows[0].id;

      const response = await enterScore(scoringAcademic);
      expect(response.status, await response.clone().text()).toBe(500);
      await expect(readSnapshot()).resolves.toEqual({
        status: 'EVALUATION',
        grades: original.grades,
        history: original.history,
      });
    } finally {
      await dbClient.query('DROP TRIGGER IF EXISTS fail_scoring_history_insert ON internship_status_history');
      await dbClient.query('DROP FUNCTION IF EXISTS fail_scoring_history_insert()');
      await dbClient.query('DELETE FROM final_grades WHERE internship_id = $1', [internshipId]);
      await dbClient.query(
        `DELETE FROM internship_status_history
         WHERE internship_id = $1 AND from_status = 'EVALUATION' AND to_status = 'GRADED' AND changed_by = $2`,
        [internshipId, scoringAcademic.id],
      );
      if (evaluationId) await dbClient.query('DELETE FROM employer_evaluations WHERE id = $1', [evaluationId]);
      await dbClient.query('UPDATE internships SET status = $2 WHERE id = $1', [internshipId, original.status]);
    }
  });

  it('returns persisted grades only to the owner and same-department Academic', async () => {
    const completed = await dbClient.query(
      `SELECT internship.id, student.email, grade.employer_score, grade.academic_score,
              grade.final_score, grade.letter_grade, grade.calculated_at
       FROM internships internship
       JOIN users student ON student.id = internship.student_id
       JOIN final_grades grade ON grade.internship_id = internship.id
       WHERE internship.department_id = $1 AND internship.status = 'COMPLETED'
       ORDER BY internship.created_at LIMIT 1`,
      [scoringAcademic.departmentId],
    );
    expect(completed.rows).toHaveLength(1);

    const owner = await login(completed.rows[0].email);
    const admin = await login('admin@example.com');
    expect(owner.role).toBe('STUDENT');
    expect(admin.role).toBe('ADMIN');

    const [ownerResponse, academicResponse, foreignResponse, otherStudentResponse, adminResponse] = await Promise.all([
      getGrade(owner, completed.rows[0].id),
      getGrade(scoringAcademic, completed.rows[0].id),
      getGrade(foreignAcademic, completed.rows[0].id),
      getGrade(student, completed.rows[0].id),
      getGrade(admin, completed.rows[0].id),
    ]);

    expect(ownerResponse.status).toBe(200);
    expect(await ownerResponse.json()).toMatchObject({
      internshipId: completed.rows[0].id,
      employerScore: Number(completed.rows[0].employer_score),
      academicScore: Number(completed.rows[0].academic_score),
      finalScore: Number(completed.rows[0].final_score),
      letterGrade: completed.rows[0].letter_grade,
      calculatedAt: new Date(completed.rows[0].calculated_at).toISOString(),
    });
    expect(academicResponse.status).toBe(200);
    await academicResponse.body?.cancel();
    expect(foreignResponse.status).toBe(403);
    expect(otherStudentResponse.status).toBe(403);
    expect(adminResponse.status).toBe(403);
  });
});
