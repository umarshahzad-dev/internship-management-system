import { describe, expect, it, vi } from 'vitest';
import { parsePaginationParams } from '../../common/pagination/paginate';
import { ListCompaniesUseCase } from './company/list-companies.use-case';
import { ListSgkRecordsUseCase } from './sgk/list-sgk-records.use-case';
import { ListInternshipsUseCase } from './internship/list-internships.use-case';
import { ListUsersUseCase } from './user/list-users.use-case';
import { ListAnnouncementsForAdminUseCase } from './announcement/list-announcements-for-admin.use-case';
import { ListDepartmentsUseCase } from './department/list-departments.use-case';
import { ListDocumentTypesUseCase } from './document-type/list-document-types.use-case';
import { ListCalendarsUseCase } from './calendar/list-calendars.use-case';
import { ListHolidaysUseCase } from './holiday/list-holidays.use-case';
import { ManageSystemConfigUseCase } from './system-config/manage-system-config.use-case';
import { StudentDashboardService } from '../../modules/student/student-dashboard.service';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../domain/enums/sgk-status.enum';
import { SgkTracking } from '../../domain/entities/sgk-tracking.entity';
import { UserRole } from '../../domain/value-objects/role.vo';

describe('F-09 Backend Performance & DB Pagination', () => {
  it('normalizes pagination bounds consistently via parsePaginationParams', () => {
    expect(parsePaginationParams()).toEqual({ page: 1, pageSize: 20, skip: 0, take: 20 });
    expect(parsePaginationParams('3', '15')).toEqual({ page: 3, pageSize: 15, skip: 30, take: 15 });
    expect(parsePaginationParams('invalid', '0')).toEqual({ page: 1, pageSize: 20, skip: 0, take: 20 });
    expect(parsePaginationParams('-2', '-5')).toEqual({ page: 1, pageSize: 1, skip: 0, take: 1 });
    expect(parsePaginationParams('2', '500')).toEqual({ page: 2, pageSize: 100, skip: 100, take: 100 });
  });

  it('delegates ListCompaniesUseCase.executePaginated to DB findPage + getFacets without calling findAll', async () => {
    const findAll = vi.fn();
    const findPage = vi.fn().mockResolvedValue({
      items: [
        {
          id: 'comp-1',
          name: 'Alpha Tech',
          taxNumber: '1234567890',
          sgkNumber: 'SGK-1',
          iban: 'TR00',
          city: 'Konya',
          industry: 'Software',
          isVerified: true,
          isActive: true,
        },
      ],
      total: 45,
    });
    const getFacets = vi.fn().mockResolvedValue({
      cities: ['Ankara', 'Konya'],
      industries: ['Defense', 'Software'],
    });

    const useCase = new ListCompaniesUseCase({
      findAll,
      findPage,
      getFacets,
    } as never);

    const res = await useCase.executePaginated({
      currentUserRole: 'STUDENT',
      city: 'Konya',
      page: '2',
      pageSize: '10',
    });

    expect(findAll).not.toHaveBeenCalled();
    expect(findPage).toHaveBeenCalledWith({
      city: 'Konya',
      isActive: true,
      skip: 10,
      take: 10,
    });
    expect(getFacets).toHaveBeenCalledWith({ isActive: true });
    expect(res).toEqual({
      items: [
        {
          id: 'comp-1',
          name: 'Alpha Tech',
          city: 'Konya',
          industry: 'Software',
          isVerified: true,
          isActive: true,
        },
      ],
      total: 45,
      page: 2,
      pageSize: 10,
      facets: {
        cities: ['Ankara', 'Konya'],
        industries: ['Defense', 'Software'],
      },
    });
  });

  it('delegates SGK, Internship, User, Announcement, Department, DocumentType, Calendar, Holiday, and SystemConfig pagination to DB findPage methods', async () => {
    const sgkFindAll = vi.fn();
    const sgkFindPage = vi.fn().mockResolvedValue({
      items: [
        {
          record: new SgkTracking(
            'sgk-1',
            'intern-1',
            SgkStatus.PENDING,
            null,
            new Date('2026-06-01T00:00:00Z'),
            new Date('2026-06-01T00:00:00Z'),
          ),
          studentId: 'stu-1',
          studentName: 'Ada Student',
          studentNumber: '20260001',
          tcKimlik: null,
          companyName: 'Tech',
          startDate: '2026-06-01',
          endDate: '2026-06-30',
          internshipStatus: 'APPROVED_PENDING_SGK',
        },
      ],
      total: 120,
    });
    const sgkRes = await new ListSgkRecordsUseCase({
      findAllByDepartment: sgkFindAll,
      findAllByDepartmentWithProjection: sgkFindAll,
      findPageByDepartmentWithProjection: sgkFindPage,
    } as never).executePaginated('dept-1', { status: 'PENDING', search: 'Ada', page: '3', pageSize: '20' });
    expect(sgkFindAll).not.toHaveBeenCalled();
    expect(sgkFindPage).toHaveBeenCalledWith('dept-1', {
      status: 'PENDING',
      search: 'Ada',
      skip: 40,
      take: 20,
    });
    expect(sgkRes).toMatchObject({ total: 120, page: 3, pageSize: 20 });

    const internFindAll = vi.fn();
    const internFindPage = vi.fn().mockResolvedValue({ items: [], total: 80 });
    await new ListInternshipsUseCase({
      findAllWithProjection: internFindAll,
      findPageWithProjection: internFindPage,
    } as never).executePaginated({
      role: 'ACADEMIC',
      userId: 'acad-1',
      departmentId: 'dept-1',
      page: '2',
      pageSize: '25',
    });
    expect(internFindAll).not.toHaveBeenCalled();
    expect(internFindPage).toHaveBeenCalledWith({
      departmentId: 'dept-1',
      skip: 25,
      take: 25,
    });

    const userFindAll = vi.fn();
    const userFindPage = vi.fn().mockResolvedValue({ items: [], total: 350 });
    const userRes = await new ListUsersUseCase({
      findAll: userFindAll,
      findPage: userFindPage,
    } as never).execute({ search: 'ada', role: 'STUDENT', page: 4, pageSize: 20 });
    expect(userFindAll).not.toHaveBeenCalled();
    expect(userFindPage).toHaveBeenCalledWith({
      search: 'ada',
      role: 'STUDENT',
      departmentId: undefined,
      sortBy: undefined,
      sortDir: undefined,
      skip: 60,
      take: 20,
    });
    expect(userRes).toEqual({ items: [], total: 350, page: 4, pageSize: 20 });

    const annFindAll = vi.fn();
    const annFindPage = vi.fn().mockResolvedValue({ items: [], total: 15 });
    await new ListAnnouncementsForAdminUseCase({
      findAll: annFindAll,
      findPageForAdmin: annFindPage,
    } as never).execute(UserRole.ACADEMIC, 'dept-1', { page: '2', pageSize: '5' });
    expect(annFindAll).not.toHaveBeenCalled();
    expect(annFindPage).toHaveBeenCalledWith({
      role: UserRole.ACADEMIC,
      departmentId: 'dept-1',
      search: undefined,
      sortBy: undefined,
      sortDir: undefined,
      skip: 5,
      take: 5,
    });

    const deptFindAll = vi.fn();
    const deptFindPage = vi.fn().mockResolvedValue({ items: [], total: 9 });
    await new ListDepartmentsUseCase({
      findAll: deptFindAll,
      findPage: deptFindPage,
    } as never).execute({ page: '1', pageSize: '10' });
    expect(deptFindAll).not.toHaveBeenCalled();
    expect(deptFindPage).toHaveBeenCalledOnce();

    const dtFindAll = vi.fn();
    const dtFindPage = vi.fn().mockResolvedValue({ items: [], total: 7 });
    await new ListDocumentTypesUseCase({
      findAll: dtFindAll,
      findByDepartment: dtFindAll,
      findPage: dtFindPage,
    } as never).executePaginated('dept-1', '1', '10');
    expect(dtFindAll).not.toHaveBeenCalled();
    expect(dtFindPage).toHaveBeenCalledWith({ departmentId: 'dept-1', skip: 0, take: 10 });

    const calFindAll = vi.fn();
    const calFindPage = vi.fn().mockResolvedValue({ items: [], total: 4 });
    await new ListCalendarsUseCase({
      findByDepartment: calFindAll,
      findPage: calFindPage,
    } as never).executePaginated({ year: '2026', page: '1', pageSize: '10' });
    expect(calFindAll).not.toHaveBeenCalled();
    expect(calFindPage).toHaveBeenCalledWith({
      search: undefined,
      year: '2026',
      sortDir: undefined,
      skip: 0,
      take: 10,
    });

    const holFindAll = vi.fn();
    const holFindPage = vi.fn().mockResolvedValue({ items: [], total: 14 });
    await new ListHolidaysUseCase({
      findAll: holFindAll,
      findByDepartment: holFindAll,
      findPage: holFindPage,
    } as never).executePaginated('dept-1', { year: '2026', page: '2', pageSize: '5' });
    expect(holFindAll).not.toHaveBeenCalled();
    expect(holFindPage).toHaveBeenCalledWith({
      departmentId: 'dept-1',
      search: undefined,
      year: '2026',
      sortDir: undefined,
      skip: 5,
      take: 5,
    });

    const cfgFindAll = vi.fn();
    const cfgFindPage = vi.fn().mockResolvedValue({ items: [], total: 11 });
    await new ManageSystemConfigUseCase(
      { findAll: cfgFindAll, findPage: cfgFindPage } as never,
      { invalidate: vi.fn() } as never,
    ).listAdminConfigsPaginated('ADMIN', { search: 'ACADEMIC', page: '1', pageSize: '5' });
    expect(cfgFindAll).not.toHaveBeenCalled();
    expect(cfgFindPage).toHaveBeenCalledWith({
      includePrivate: true,
      search: 'ACADEMIC',
      sortBy: undefined,
      sortDir: undefined,
      skip: 0,
      take: 5,
    });
  });

  it('queries department holidays once per StudentDashboardService.getDashboard call', async () => {
    const findWorkingHolidays = vi.fn();
    const findCalendarHolidays = vi.fn().mockResolvedValue([
      { id: 'h-1', name: 'Cumhuriyet Bayramı', holidayDate: new Date('2026-10-29T00:00:00Z') },
    ]);
    const dashboardRepository = {
      findStudent: vi.fn().mockResolvedValue({ id: 'stu-1', departmentId: 'dept-1' }),
      findActiveInternship: vi.fn().mockResolvedValue({
        id: 'intern-1',
        status: InternshipStatus.ONGOING,
        startDate: new Date('2026-07-01T00:00:00Z'),
        endDate: new Date('2026-08-15T00:00:00Z'),
        company: { name: 'Tech Co', isVerified: true },
        academicNote: null,
      }),
      findWorkingHolidays,
      findCalendarHolidays,
      countDailyLogs: vi.fn().mockResolvedValue(5),
      findEvaluation: vi.fn().mockResolvedValue(null),
      findLatestRevision: vi.fn().mockResolvedValue(null),
      findLatestStatusTransition: vi.fn().mockResolvedValue(null),
      findLatestEvaluationToken: vi.fn().mockResolvedValue(null),
      findHistory: vi.fn().mockResolvedValue([]),
      findActiveAnnouncements: vi.fn().mockResolvedValue([]),
      findCalendarTerms: vi.fn().mockResolvedValue([]),
    };
    const service = new StudentDashboardService(
      dashboardRepository as never,
      { calculate: vi.fn().mockReturnValue({ workingDays: [], workingDaysCount: 30 }) } as never,
      { now: () => new Date('2026-07-15T10:00:00Z') } as never,
    );

    await service.getDashboard('stu-1');

    expect(findCalendarHolidays).toHaveBeenCalledTimes(1);
    expect(findWorkingHolidays).not.toHaveBeenCalled();
  });
});
