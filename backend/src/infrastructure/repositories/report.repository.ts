import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  IReportRepository,
  InternshipReportFilter,
  InternshipReportRow,
  InternshipSummary,
  AdminDashboardSummary,
  HistoricalTerm,
  AdminInternshipRow,
  AdminReportData,
  AdminCompanyFilters,
  AdminCompanyRow,
} from '../../application/ports/report.repository.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

const EMPLOYER_SCORE_EXPR =
  "coalesce(fg.employer_score, (SELECT ROUND((AVG((elem.value->>'score')::numeric) / 5.0) * 100, 2) FROM jsonb_each(coalesce(ee.grades, '{}'::jsonb)) elem WHERE jsonb_typeof(elem.value) = 'object' AND (elem.value->>'score') ~ '^[0-9]+(\\.[0-9]+)?$'))";

const EMPLOYER_GRADE_EXPR =
  `coalesce((${EMPLOYER_SCORE_EXPR})::text, 'N/A')`;

const ACADEMIC_GRADE_EXPR =
  "CASE WHEN fg.id IS NOT NULL THEN concat(fg.final_score::text, ' (', fg.letter_grade, ')') WHEN i.status = 'COMPLETED' THEN 'GEÇTİ' WHEN i.status = 'REJECTED' AND i.academic_finalized_at IS NOT NULL THEN 'KALDI' ELSE 'N/A' END";

const OFFICIAL_OUTCOME_EXPR =
  "CASE WHEN i.status = 'COMPLETED' THEN 'PASS' WHEN i.status = 'REJECTED' AND i.academic_finalized_at IS NOT NULL THEN 'FAIL' ELSE NULL END";

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Öğrenci Başvuru Taslağı',
  PENDING_EMPLOYER: 'Firma Kabul Belgesi İncelemesi',
  PENDING_COMMISSION: 'Bölüm Ön Kontrol / Komisyon Onayı Bekleyen',
  APPROVED_PENDING_SGK: 'SGK Giriş Onayı Bekleyen',
  ONGOING: 'Aktif Devam Eden Staj',
  PENDING_EVALUATION: 'İşveren Değerlendirmesi Bekleyen',
  EVALUATION: 'Staj Defteri Değerlendirme',
  GRADED: 'Notlandırıldı',
  COMPLETED: 'Arşivlendi / Tamamlandı',
  REVISION_REQUESTED: 'Revizyon Bekleyen',
  REJECTED: 'Reddedildi',
  WITHDRAWN: 'Geri Çekildi',
};

const DASHBOARD_STATUSES = [
  'DRAFT',
  'PENDING_EMPLOYER',
  'PENDING_COMMISSION',
  'APPROVED_PENDING_SGK',
  'ONGOING',
  'PENDING_EVALUATION',
  'EVALUATION',
  'GRADED',
  'COMPLETED',
  'REVISION_REQUESTED',
  'REJECTED',
  'WITHDRAWN',
];

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function mapReportMetrics<T extends InternshipReportRow>(row: T): T {
  return {
    ...row,
    employerScore: toNullableNumber(row.employerScore),
    academicScore: toNullableNumber(row.academicScore),
    finalScore: toNullableNumber(row.finalScore),
    letterGrade: row.letterGrade ?? null,
    officialOutcome: row.officialOutcome ?? null,
  };
}

export function parseAdminStatusFilter(value?: string): string[] {
  return [
    ...new Set(
      (value ?? '')
        .split(',')
        .map((status) => status.trim())
        .filter(Boolean)
        .map((status) => (status === 'ACTIVE' ? 'ONGOING' : status)),
    ),
  ];
}

function deriveTermRange(academicYear?: string, semester?: string): { start: string; end: string } | null {
  const match = academicYear?.match(/^(\d{4})-(\d{4})$/);
  if (!match) return null;
  const startYear = Number(match[1]);
  const endYear = Number(match[2]);
  const normalized = (semester ?? '').toLocaleUpperCase('tr-TR');
  if (normalized.includes('BAHAR') || normalized.includes('SPRING')) {
    return { start: `${endYear}-02-01`, end: `${endYear}-08-31` };
  }
  if (normalized.includes('GÜZ') || normalized.includes('GUZ') || normalized.includes('FALL')) {
    return { start: `${startYear}-09-01`, end: `${endYear}-01-31` };
  }
  return { start: `${startYear}-06-01`, end: `${startYear}-08-31` };
}

@Injectable()
export class ReportRepository implements IReportRepository {
  constructor(private readonly dataSource: DataSource) {}

  private createAdminInternshipBaseQuery() {
    return this.dataSource
      .createQueryBuilder()
      .select('i.id', 'id')
      .addSelect('i.department_id', 'departmentId')
      .addSelect('i.student_id', 'studentId')
      .addSelect('i.company_id', 'companyId')
      .addSelect('u.student_number', 'studentNumber')
      .addSelect("concat(u.first_name, ' ', u.last_name)", 'studentName')
      .addSelect('d.name', 'departmentName')
      .addSelect('c.name', 'companyName')
      .addSelect("to_char(i.start_date, 'YYYY-MM-DD')", 'startDate')
      .addSelect("to_char(i.end_date, 'YYYY-MM-DD')", 'endDate')
      .addSelect('i.status', 'status')
      .addSelect(EMPLOYER_GRADE_EXPR, 'employerGrade')
      .addSelect(EMPLOYER_SCORE_EXPR, 'employerScore')
      .addSelect('fg.academic_score', 'academicScore')
      .addSelect('fg.final_score', 'finalScore')
      .addSelect('fg.letter_grade', 'letterGrade')
      .addSelect(OFFICIAL_OUTCOME_EXPR, 'officialOutcome')
      .from('internships', 'i')
      .innerJoin('users', 'u', 'u.id = i.student_id')
      .innerJoin('departments', 'd', 'd.id = i.department_id')
      .innerJoin('companies', 'c', 'c.id = i.company_id')
      .leftJoin('employer_evaluations', 'ee', 'ee.internship_id = i.id AND ee.superseded_at IS NULL')
      .leftJoin('final_grades', 'fg', 'fg.internship_id = i.id');
  }

  async getInternshipData(filters: InternshipReportFilter): Promise<InternshipReportRow[]> {
    const query = this.dataSource
      .createQueryBuilder()
      .select('u.student_number', 'studentNumber')
      .addSelect("concat(u.first_name, ' ', u.last_name)", 'studentName')
      .addSelect('d.name', 'departmentName')
      .addSelect('c.name', 'companyName')
      .addSelect("to_char(i.start_date, 'YYYY-MM-DD')", 'startDate')
      .addSelect("to_char(i.end_date, 'YYYY-MM-DD')", 'endDate')
      .addSelect('i.status', 'status')
      .addSelect(EMPLOYER_GRADE_EXPR, 'employerGrade')
      .addSelect(EMPLOYER_SCORE_EXPR, 'employerScore')
      .addSelect('fg.academic_score', 'academicScore')
      .addSelect('fg.final_score', 'finalScore')
      .addSelect('fg.letter_grade', 'letterGrade')
      .addSelect(OFFICIAL_OUTCOME_EXPR, 'officialOutcome')
      .from('internships', 'i')
      .innerJoin('users', 'u', 'u.id = i.student_id')
      .innerJoin('departments', 'd', 'd.id = i.department_id')
      .innerJoin('companies', 'c', 'c.id = i.company_id')
      .leftJoin('employer_evaluations', 'ee', 'ee.internship_id = i.id AND ee.superseded_at IS NULL')
      .leftJoin('final_grades', 'fg', 'fg.internship_id = i.id');

    if (filters.status) {
      query.andWhere('i.status = :status', { status: filters.status });
    }
    if (filters.departmentId) {
      query.andWhere('i.department_id = :departmentId', {
        departmentId: filters.departmentId,
      });
    }

    // Large exports should move to a background job; cap synchronous responses for now.
    if (filters.limit) {
      query.limit(Math.min(Math.max(filters.limit, 1), 10000));
    }

    const rows = await query.getRawMany<InternshipReportRow>();
    return rows.map((row) => mapReportMetrics(row));
  }

  async getInternshipSummary(): Promise<InternshipSummary> {
    const result = await this.dataSource
      .createQueryBuilder()
      .select('COUNT(*)', 'totalApplications')
      .addSelect(
        "COUNT(*) FILTER (WHERE i.status IN ('PENDING_EMPLOYER', 'PENDING_COMMISSION', 'APPROVED_PENDING_SGK', 'PENDING_EVALUATION', 'EVALUATION'))",
        'pendingApplications',
      )
      .addSelect(
        "COUNT(*) FILTER (WHERE i.status IN ('GRADED', 'COMPLETED'))",
        'completedApplications',
      )
      .from('internships', 'i')
      .getRawOne<{ totalApplications: string; pendingApplications: string; completedApplications: string }>();
    return {
      totalApplications: Number(result?.totalApplications ?? 0),
      pendingApplications: Number(result?.pendingApplications ?? 0),
      completedApplications: Number(result?.completedApplications ?? 0),
    };
  }

  async getAdminDashboardSummary(departmentId?: string): Promise<AdminDashboardSummary> {
    const configRows = await this.dataSource
      .createQueryBuilder()
      .select('key')
      .addSelect('value')
      .from('system_configs', 'c')
      .where('key IN (:...keys)', { keys: ['ACADEMIC_YEAR', 'ACTIVE_SEMESTER'] })
      .getRawMany<{ key: string; value: string }>();
    const config = Object.fromEntries(configRows.map((row) => [row.key, row.value]));
    const termRange = deriveTermRange(config.ACADEMIC_YEAR, config.ACTIVE_SEMESTER);
    const termName = [config.ACADEMIC_YEAR, config.ACTIVE_SEMESTER].filter(Boolean).join(' ');

    const scoped = (query: ReturnType<DataSource['createQueryBuilder']>) => {
      if (departmentId) {
        query.andWhere('i.department_id = :dashboardDepartmentId', { dashboardDepartmentId: departmentId });
      }
      if (termRange) {
        query.andWhere('i.start_date BETWEEN :dashboardTermStart AND :dashboardTermEnd', {
          dashboardTermStart: termRange.start,
          dashboardTermEnd: termRange.end,
        });
      }
      return query;
    };

    const [term, statusRows, referenceCounts, deadline, departmentDistribution] = await Promise.all([
      this.dataSource
        .createQueryBuilder()
        .select('id')
        .addSelect('term_name', 'name')
        .from('academic_calendars', 'cal')
        .where('term_name ILIKE :term', { term: `%${config.ACADEMIC_YEAR ?? ''}%` })
        .orderBy('application_end', 'DESC')
        .limit(1)
        .getRawOne<{ id: string; name: string }>(),
      scoped(
        this.dataSource
          .createQueryBuilder()
          .select('i.status', 'status')
          .addSelect('COUNT(*)', 'total')
          .addSelect(
            "COUNT(DISTINCT i.company_id) FILTER (WHERE i.status = 'ONGOING')",
            'activeCompanies',
          )
          .addSelect(
            "COUNT(*) FILTER (WHERE i.status = 'APPROVED_PENDING_SGK' AND i.updated_at < NOW() - INTERVAL '3 days')",
            'staleSgk',
          )
          .addSelect(
            "COUNT(*) FILTER (WHERE i.status = 'PENDING_COMMISSION' AND i.updated_at < NOW() - INTERVAL '7 days')",
            'staleCommission',
          )
          .from('internships', 'i'),
      )
        .groupBy('i.status')
        .getRawMany<{
          status: string;
          total: string;
          activeCompanies?: string;
          staleSgk?: string;
          staleCommission?: string;
        }>(),
      this.dataSource
        .createQueryBuilder()
        .select('COUNT(*) FILTER (WHERE u.is_active = true)', 'activeUsers')
        .addSelect('(SELECT COUNT(*) FROM companies c)', 'registeredCompanies')
        .from('users', 'u')
        .getRawOne<{ activeUsers: string; registeredCompanies: string }>(),
      this.dataSource
        .createQueryBuilder()
        .select('MIN(application_end)::text', 'deadline')
        .from('academic_calendars', 'cal')
        .where("application_end BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '5 days'")
        .getRawOne<{ deadline: string | null }>(),
      departmentId
        ? Promise.resolve([])
        : this.dataSource
            .createQueryBuilder()
            .select('d.id', 'departmentId')
            .addSelect('d.name', 'name')
            .addSelect('COUNT(i.id)', 'total')
            .addSelect("COUNT(i.id) FILTER (WHERE i.status = 'ONGOING')", 'active')
            .addSelect("COUNT(i.id) FILTER (WHERE i.status IN ('GRADED','COMPLETED'))", 'completed')
            .from('departments', 'd')
            .leftJoin(
              'internships',
              'i',
              `i.department_id = d.id${termRange ? ' AND i.start_date BETWEEN :departmentTermStart AND :departmentTermEnd' : ''}`,
              termRange ? { departmentTermStart: termRange.start, departmentTermEnd: termRange.end } : {},
            )
            .groupBy('d.id')
            .addGroupBy('d.name')
            .orderBy('d.name', 'ASC')
            .getRawMany<{ departmentId: string; name: string; total: string; active: string; completed: string }>()
            .then((rows) =>
              rows.map((row) => ({
                departmentId: row.departmentId,
                name: row.name,
                total: Number(row.total),
                active: Number(row.active),
                completed: Number(row.completed),
              })),
            ),
    ]);

    const counts = Object.fromEntries(statusRows.map((row) => [row.status, Number(row.total)]));
    const totalApplications = statusRows.reduce((sum, row) => sum + Number(row.total ?? 0), 0);
    const pendingSgkCount = counts[InternshipStatus.APPROVED_PENDING_SGK] ?? 0;
    // The persisted workflow enum uses ONGOING; ACTIVE is a frontend alias only.
    const activeInternshipsCount = counts[InternshipStatus.ONGOING] ?? 0;
    const completedCount = (counts[InternshipStatus.GRADED] ?? 0) + (counts[InternshipStatus.COMPLETED] ?? 0);
    const pendingActionsCount =
      (counts[InternshipStatus.PENDING_EMPLOYER] ?? 0) + (counts[InternshipStatus.PENDING_COMMISSION] ?? 0);
    const rejectedOrRevisionCount =
      (counts[InternshipStatus.REJECTED] ?? 0) +
      (counts[InternshipStatus.REVISION] ?? 0) +
      (counts[InternshipStatus.REVISION_REQUESTED] ?? 0);
    const activeCompaniesCount = statusRows.reduce(
      (sum, row) => sum + Number(row.activeCompanies ?? 0),
      0,
    );
    const staleSgkCount = statusRows.reduce((sum, row) => sum + Number(row.staleSgk ?? 0), 0);
    const staleCommissionCount = statusRows.reduce(
      (sum, row) => sum + Number(row.staleCommission ?? 0),
      0,
    );

    const statusDistribution = DASHBOARD_STATUSES.map((status) => ({
      status,
      label: STATUS_LABELS[status] ?? status,
      count: counts[status] ?? 0,
    }));
    const warnings: string[] = [];
    if (staleSgkCount > 0) {
      warnings.push(`SGK girişi için bekleyen ${staleSgkCount} başvuru var. (3+ gündür işlem bekliyor)`);
    }
    if (staleCommissionCount > 0) {
      warnings.push(`Komisyon onayı bekleyen ${staleCommissionCount} başvuru 7 günden eski.`);
    }
    if (deadline?.deadline) {
      warnings.push(`Akademik takvim başvuru son tarihi ${deadline.deadline} tarihine yaklaşıyor.`);
    }
    const activeCount = activeInternshipsCount + completedCount;
    return {
      term: termName ? { id: term?.id ?? 'active-term', name: termName } : null,
      kpis: {
        totalApplications,
        pendingSgk: pendingSgkCount,
        activeInternships: activeInternshipsCount,
        completed: completedCount,
        activeCompanies: activeCompaniesCount,
        pendingActions: pendingActionsCount,
        rejectedOrRevision: rejectedOrRevisionCount,
        activeUsers: Number(referenceCounts?.activeUsers ?? 0),
        registeredCompanies: Number(referenceCounts?.registeredCompanies ?? 0),
      },
      statusDistribution,
      departmentDistribution,
      departmentDistributionTotals: {
        total: departmentDistribution.reduce((sum, item) => sum + item.total, 0),
        active: departmentDistribution.reduce((sum, item) => sum + item.active, 0),
        completed: departmentDistribution.reduce((sum, item) => sum + item.completed, 0),
      },
      warnings,
      activePipelinePercentage: totalApplications ? Number(((activeCount / totalApplications) * 100).toFixed(1)) : 0,
      totalFiles: totalApplications,
      lastSyncAt: new Date().toISOString(),
    };
  }

  async getHistoricalTerms(): Promise<HistoricalTerm[]> {
    const rows = await this.dataSource
      .createQueryBuilder()
      .select('MIN(cal.id::text)', 'id')
      .addSelect('cal.term_name', 'name')
      .addSelect('COUNT(i.id)', 'totalApplications')
      .addSelect('MAX(cal.application_end)', 'archivedAt')
      .from('academic_calendars', 'cal')
      .leftJoin('internships', 'i', 'i.start_date >= cal.internship_start AND i.start_date <= cal.internship_end')
      .where('cal.application_end < CURRENT_DATE')
      .groupBy('cal.term_name')
      .orderBy('MAX(cal.application_end)', 'DESC')
      .getRawMany<{ id: string; name: string; totalApplications: string; archivedAt: string }>();
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      totalApplications: Number(row.totalApplications),
      archivedAt: new Date(row.archivedAt).toISOString(),
    }));
  }

  async getAdminReportData(departmentId?: string, termId?: string): Promise<AdminReportData> {
    const internshipQuery = this.dataSource
      .createQueryBuilder()
      .select('u.student_number', 'studentNumber')
      .addSelect("concat(u.first_name, ' ', u.last_name)", 'studentName')
      .addSelect('d.name', 'departmentName')
      .addSelect('c.name', 'companyName')
      .addSelect("to_char(i.start_date, 'YYYY-MM-DD')", 'startDate')
      .addSelect("to_char(i.end_date, 'YYYY-MM-DD')", 'endDate')
      .addSelect('i.status', 'status')
      .addSelect(EMPLOYER_GRADE_EXPR, 'employerGrade')
      .addSelect(ACADEMIC_GRADE_EXPR, 'academicGrade')
      .addSelect('fg.employer_score', 'employerScore')
      .addSelect('fg.academic_score', 'academicScore')
      .addSelect('fg.final_score', 'finalScore')
      .addSelect('fg.letter_grade', 'letterGrade')
      .addSelect(OFFICIAL_OUTCOME_EXPR, 'officialOutcome')
      .from('internships', 'i')
      .innerJoin('users', 'u', 'u.id = i.student_id')
      .innerJoin('departments', 'd', 'd.id = i.department_id')
      .innerJoin('companies', 'c', 'c.id = i.company_id')
      .leftJoin('employer_evaluations', 'ee', 'ee.internship_id = i.id AND ee.superseded_at IS NULL')
      .leftJoin('final_grades', 'fg', 'fg.internship_id = i.id');
    if (departmentId) {
      internshipQuery.andWhere('i.department_id = :reportDepartmentId', { reportDepartmentId: departmentId });
    }
    if (termId) {
      internshipQuery.innerJoin('academic_calendars', 'term', 'term.id = :termId AND i.start_date BETWEEN term.internship_start AND term.internship_end', { termId });
    }
    const [internships, users, companies] = await Promise.all([
      internshipQuery.orderBy('i.created_at', 'DESC').getRawMany<InternshipReportRow & { academicGrade: string }>(),
      this.dataSource
        .createQueryBuilder()
        .select("concat(u.first_name, ' ', u.last_name)", 'fullName')
        .addSelect('u.email', 'email')
        .addSelect('u.role', 'role')
        .addSelect("coalesce(d.name, '-')", 'departmentName')
        .addSelect('u.is_active', 'isActive')
        .from('users', 'u')
        .leftJoin('departments', 'd', 'd.id = u.department_id')
        .orderBy('u.last_name', 'ASC')
        .getRawMany(),
      this.dataSource
        .createQueryBuilder()
        .select('name')
        .addSelect('tax_number', 'taxNumber')
        .addSelect('sgk_number', 'sgkNumber')
        .addSelect('industry')
        .addSelect('city')
        .from('companies', 'c')
        .orderBy('name', 'ASC')
        .getRawMany(),
    ]);
    return {
      internships: internships.map((row) => mapReportMetrics(row)),
      users,
      companies,
    };
  }

  async getAdminInternships(filters: { status?: string; departmentId?: string; termId?: string; term?: string; page?: number; pageSize?: number }): Promise<{ items: AdminInternshipRow[]; total: number; page: number; pageSize: number }> {
    const query = this.createAdminInternshipBaseQuery();
    const statuses = parseAdminStatusFilter(filters.status);
    if (statuses.length > 0) query.andWhere('i.status IN (:...statuses)', { statuses });
    if (filters.departmentId) query.andWhere('i.department_id = :adminDepartmentId', { adminDepartmentId: filters.departmentId });
    if (filters.termId) query.innerJoin('academic_calendars', 'term', 'term.id = :adminTermId AND i.start_date BETWEEN term.internship_start AND term.internship_end', { adminTermId: filters.termId });
    if (filters.term === 'current') {
      const configRows = await this.dataSource.createQueryBuilder().select('key').addSelect('value').from('system_configs', 'c').where('key IN (:...keys)', { keys: ['ACADEMIC_YEAR', 'ACTIVE_SEMESTER'] }).getRawMany<{ key: string; value: string }>();
      const config = Object.fromEntries(configRows.map((row) => [row.key, row.value]));
      const range = deriveTermRange(config.ACADEMIC_YEAR, config.ACTIVE_SEMESTER);
      if (range) query.andWhere('i.start_date BETWEEN :adminTermStart AND :adminTermEnd', { adminTermStart: range.start, adminTermEnd: range.end });
    }
    const totalRow = await query.clone().select('COUNT(*)', 'total').getRawOne<{ total: string }>();
    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 20));
    const items = await query.orderBy('i.created_at', 'DESC').addOrderBy('i.id', 'DESC').offset((page - 1) * pageSize).limit(pageSize).getRawMany<AdminInternshipRow>();
    return {
      items: items.map((item) => ({ ...mapReportMetrics(item), readOnly: true })),
      total: Number(totalRow?.total ?? 0),
      page,
      pageSize,
    };
  }

  async getAdminInternshipDetail(id: string): Promise<AdminInternshipRow | null> {
    const row = await this.createAdminInternshipBaseQuery()
      .where('i.id = :id', { id })
      .getRawOne<AdminInternshipRow>();
    return row ? { ...mapReportMetrics(row), readOnly: true } : null;
  }

  async getAdminCompanies(filters: AdminCompanyFilters): Promise<{ items: AdminCompanyRow[]; total: number; page: number; pageSize: number }> {
    const configRows = await this.dataSource.createQueryBuilder().select('key').addSelect('value').from('system_configs', 'c').where('key IN (:...keys)', { keys: ['ACADEMIC_YEAR', 'ACTIVE_SEMESTER'] }).getRawMany<{ key: string; value: string }>();
    const config = Object.fromEntries(configRows.map((row) => [row.key, row.value]));
    const termRange = deriveTermRange(config.ACADEMIC_YEAR, config.ACTIVE_SEMESTER);
    const activeFilter = termRange ? `i.status = 'ONGOING' AND i.start_date BETWEEN :companyTermStart AND :companyTermEnd` : `i.status = 'ONGOING'`;
    const activeCount = `(SELECT COUNT(*) FROM internships i WHERE i.company_id = c.id AND ${activeFilter})`;
    const query = this.dataSource
      .createQueryBuilder()
      .select('c.id', 'id')
      .addSelect('c.name', 'name')
      .addSelect('c.tax_number', 'taxNumber')
      .addSelect('c.sgk_number', 'sgkNumber')
      .addSelect('c.iban', 'iban')
      .addSelect('c.city', 'city')
      .addSelect('c.industry', 'industry')
      .addSelect('c.is_verified', 'isVerified')
      .addSelect('c.is_active', 'isActive')
      .addSelect(activeCount, 'activeInternships')
      .from('companies', 'c');
    const params = termRange ? { companyTermStart: termRange.start, companyTermEnd: termRange.end } : {};
    if (filters.search) query.andWhere('(c.name ILIKE :companySearch OR c.tax_number ILIKE :companySearch)', { companySearch: `%${filters.search}%` });
    if (filters.city) query.andWhere('c.city ILIKE :companyCity', { companyCity: `%${filters.city}%` });
    if (filters.industry) query.andWhere('c.industry ILIKE :companyIndustry', { companyIndustry: `%${filters.industry}%` });
    if (filters.isVerified !== undefined) query.andWhere('c.is_verified = :companyVerified', { companyVerified: filters.isVerified });
    if (filters.isActive !== undefined) query.andWhere('c.is_active = :companyActive', { companyActive: filters.isActive });
    if (filters.termActive) query.andWhere(`EXISTS (SELECT 1 FROM internships i WHERE i.company_id = c.id AND ${activeFilter})`);
    query.setParameters(params);
    const totalRow = await query.clone().select('COUNT(*)', 'total').getRawOne<{ total: string }>();
    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 20));
    const items = await query.orderBy('c.name', 'ASC').addOrderBy('c.id', 'ASC').offset((page - 1) * pageSize).limit(pageSize).getRawMany<AdminCompanyRow>();
    return {
      items: items.map((item) => ({
        ...item,
        isVerified: item.isVerified === true || String(item.isVerified) === 'true',
        isActive: item.isActive === true || String(item.isActive) === 'true',
        activeInternships: Number(item.activeInternships ?? 0),
      })),
      total: Number(totalRow?.total ?? 0),
      page,
      pageSize,
    };
  }
}
