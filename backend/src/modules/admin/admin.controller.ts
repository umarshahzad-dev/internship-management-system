import { Controller, Get, NotFoundException, Param, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { GetAdminDashboardSummaryUseCase } from '../../application/use-cases/admin/get-admin-dashboard-summary.use-case';
import { AdminReportQueriesUseCase } from '../../application/use-cases/admin/admin-report-queries.use-case';
import { ListAdminCompaniesUseCase } from '../../application/use-cases/company/list-admin-companies.use-case';

@Controller('admin')
@UseGuards(AuthGuard, RolesGuard)
export class AdminController {
  constructor(
    private readonly summary: GetAdminDashboardSummaryUseCase,
    private readonly reportQueries: AdminReportQueriesUseCase,
    private readonly companies: ListAdminCompaniesUseCase,
  ) {}

  @Get('dashboard-summary')
  @Roles(UserRole.ADMIN)
  dashboardSummary(@Req() req: AuthenticatedRequest, @Query('departmentId') departmentId?: string) {
    return this.summary.execute(req.user!.role, departmentId);
  }

  @Get('internships')
  @Roles(UserRole.ADMIN)
  adminInternships(@Query('status') status?: string, @Query('departmentId') departmentId?: string, @Query('termId') termId?: string, @Query('term') term?: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.reportQueries.internships({ status, departmentId, termId, term, page: Number(page) || 1, pageSize: Number(pageSize) || 20 });
  }

  @Get('internships/:id')
  @Roles(UserRole.ADMIN)
  async adminInternshipDetail(@Param('id') id: string) {
    const item = await this.reportQueries.internshipDetail(id);
    if (!item) throw new NotFoundException('Internship not found');
    return item;
  }

  @Get('companies')
  @Roles(UserRole.ADMIN)
  adminCompanies(
    @Req() req: AuthenticatedRequest,
    @Query('termActive') termActive?: string,
    @Query('search') search?: string,
    @Query('city') city?: string,
    @Query('industry') industry?: string,
    @Query('isVerified') isVerified?: string,
    @Query('isActive') isActive?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.companies.execute(req.user!.role, {
      termActive: termActive === 'true',
      search,
      city,
      industry,
      isVerified: isVerified !== undefined ? isVerified === 'true' : undefined,
      isActive: isActive !== undefined ? isActive === 'true' : undefined,
      page: Number(page) || 1,
      pageSize: Number(pageSize) || 20,
    });
  }
}
