import { describe, expect, it, vi } from 'vitest';
import { ReportRepository, parseAdminStatusFilter } from './report.repository';

function createMockQb(rawMany: unknown[] = [], rawOne: unknown = null) {
  const qb: Record<string, any> = {
    select: vi.fn().mockReturnThis(),
    addSelect: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    innerJoin: vi.fn().mockReturnThis(),
    leftJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    groupBy: vi.fn().mockReturnThis(),
    addGroupBy: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    addOrderBy: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    offset: vi.fn().mockReturnThis(),
    setParameters: vi.fn().mockReturnThis(),
    clone: vi.fn(),
    getRawMany: vi.fn().mockResolvedValue(rawMany),
    getRawOne: vi.fn().mockResolvedValue(rawOne),
  };
  qb.clone.mockReturnValue(qb);
  return qb;
}

describe('parseAdminStatusFilter', () => {
  it('accepts comma-separated workflow statuses and removes whitespace', () => {
    expect(parseAdminStatusFilter('ONGOING, ACTIVE')).toEqual(['ONGOING']);
  });

  it('returns a single status unchanged', () => {
    expect(parseAdminStatusFilter('PENDING_COMMISSION')).toEqual(['PENDING_COMMISSION']);
  });
});

describe('ReportRepository (IMAS-010)', () => {
  it('joins active employer_evaluations and final_grades without reading grading_data in getInternshipData', async () => {
    const qb = createMockQb([
      {
        studentNumber: '20260001',
        studentName: 'Ada Student',
        departmentName: 'Software Engineering',
        companyName: 'Tech Co',
        startDate: '2026-06-01',
        endDate: '2026-06-30',
        status: 'COMPLETED',
        employerGrade: '88',
        employerScore: '88.00',
        academicScore: '92.00',
        finalScore: '90.40',
        letterGrade: 'AA',
        officialOutcome: 'PASS',
      },
      {
        studentNumber: '20260002',
        studentName: 'Bora PassFail',
        departmentName: 'Software Engineering',
        companyName: 'Lab Co',
        startDate: '2026-06-01',
        endDate: '2026-06-30',
        status: 'COMPLETED',
        employerGrade: '80',
        employerScore: null,
        academicScore: null,
        finalScore: null,
        letterGrade: null,
        officialOutcome: 'PASS',
      },
    ]);
    const repo = new ReportRepository({ createQueryBuilder: () => qb } as never);

    const rows = await repo.getInternshipData({ departmentId: 'dept-1' });

    expect(qb.leftJoin).toHaveBeenCalledWith(
      'employer_evaluations',
      'ee',
      'ee.internship_id = i.id AND ee.superseded_at IS NULL',
    );
    expect(qb.leftJoin).toHaveBeenCalledWith('final_grades', 'fg', 'fg.internship_id = i.id');
    const selectedExprs = qb.addSelect.mock.calls.map(([expr]) => String(expr));
    expect(selectedExprs.some((expr) => expr.includes('grading_data'))).toBe(false);
    expect(selectedExprs.some((expr) => expr.includes('/ 5.0) * 100'))).toBe(true);
    expect(selectedExprs.some((expr) => expr.includes("ee.grades->'attendance'->>'score'"))).toBe(false);
    expect(rows[0]).toMatchObject({
      employerScore: 88,
      academicScore: 92,
      finalScore: 90.4,
      letterGrade: 'AA',
      officialOutcome: 'PASS',
    });
    expect(rows[1]).toMatchObject({
      employerScore: null,
      academicScore: null,
      finalScore: null,
      letterGrade: null,
      officialOutcome: 'PASS',
    });
  });

  it('includes PENDING_EVALUATION in getInternshipSummary pending counts', async () => {
    const qb = createMockQb([], {
      totalApplications: '10',
      pendingApplications: '4',
      completedApplications: '3',
    });
    const repo = new ReportRepository({ createQueryBuilder: () => qb } as never);

    const summary = await repo.getInternshipSummary();

    expect(qb.addSelect).toHaveBeenCalledWith(
      expect.stringContaining("'PENDING_EVALUATION'"),
      'pendingApplications',
    );
    expect(summary).toEqual({
      totalApplications: 10,
      pendingApplications: 4,
      completedApplications: 3,
    });
  });

  it('uses canonical REVISION_REQUESTED, PENDING_EVALUATION, and WITHDRAWN statuses and consolidates getAdminDashboardSummary to 5 queries when department-scoped', async () => {
    const qbs = [
      createMockQb([{ key: 'ACADEMIC_YEAR', value: '2025-2026' }]),
      createMockQb([], { id: 'term-1', name: '2025-2026 Yaz' }),
      createMockQb([
        {
          status: 'ONGOING',
          total: '4',
          activeCompanies: '3',
          staleSgk: '0',
          staleCommission: '0',
        },
        {
          status: 'APPROVED_PENDING_SGK',
          total: '2',
          activeCompanies: '0',
          staleSgk: '1',
          staleCommission: '0',
        },
        { status: 'REVISION_REQUESTED', total: '2' },
        { status: 'WITHDRAWN', total: '1' },
      ]),
      createMockQb([], { activeUsers: '12', registeredCompanies: '8' }),
      createMockQb([], { deadline: '2026-05-01' }),
    ];
    let index = 0;
    const createQueryBuilder = vi.fn(() => qbs[index++] ?? createMockQb());
    const repo = new ReportRepository({
      createQueryBuilder,
    } as never);

    const summary = await repo.getAdminDashboardSummary('dept-1');
    const statuses = summary.statusDistribution.map((item) => item.status);

    expect(createQueryBuilder).toHaveBeenCalledTimes(5);
    expect(statuses).toContain('PENDING_EVALUATION');
    expect(statuses).toContain('REVISION_REQUESTED');
    expect(statuses).toContain('WITHDRAWN');
    expect(statuses).not.toContain('REVISION');
    expect(summary.kpis).toEqual({
      totalApplications: 9,
      pendingSgk: 2,
      activeInternships: 4,
      completed: 0,
      activeCompanies: 3,
      pendingActions: 0,
      rejectedOrRevision: 2,
      activeUsers: 12,
      registeredCompanies: 8,
    });
    expect(summary.warnings).toHaveLength(2);
  });

  it('never fabricates numeric grades in getAdminReportData and avoids redundant list call in getAdminInternshipDetail', async () => {
    const reportInternshipQb = createMockQb([
      {
        studentNumber: 'S1',
        studentName: 'PassOnly',
        departmentName: 'SE',
        companyName: 'Co',
        startDate: '2026-06-01',
        endDate: '2026-06-30',
        status: 'COMPLETED',
        employerGrade: '85',
        academicGrade: 'GEÇTİ',
        employerScore: null,
        academicScore: null,
        finalScore: null,
        letterGrade: null,
        officialOutcome: 'PASS',
      },
    ]);
    const usersQb = createMockQb([]);
    const companiesQb = createMockQb([]);
    const qbs = [reportInternshipQb, usersQb, companiesQb];
    let i = 0;
    const repo = new ReportRepository({
      createQueryBuilder: () => qbs[i++] ?? createMockQb(),
    } as never);

    const report = await repo.getAdminReportData('dept-1');
    expect(report.internships[0].academicGrade).toBe('GEÇTİ');
    expect(report.internships[0].finalScore).toBeNull();

    const detailQb = createMockQb([], {
      id: 'intern-1',
      departmentId: 'dept-1',
      studentId: 'stu-1',
      companyId: 'comp-1',
      studentNumber: 'S1',
      studentName: 'Ada',
      departmentName: 'SE',
      companyName: 'Co',
      startDate: '2026-06-01',
      endDate: '2026-06-30',
      status: 'EVALUATION',
      employerGrade: '90',
      employerScore: null,
      academicScore: null,
      finalScore: null,
      letterGrade: null,
      officialOutcome: null,
    });
    const detailRepo = new ReportRepository({
      createQueryBuilder: vi.fn().mockReturnValue(detailQb),
    } as never);

    const detail = await detailRepo.getAdminInternshipDetail('intern-1');
    expect(detail).toMatchObject({ id: 'intern-1', readOnly: true, employerGrade: '90' });
    expect(detailQb.where).toHaveBeenCalledWith('i.id = :id', { id: 'intern-1' });
  });
});
