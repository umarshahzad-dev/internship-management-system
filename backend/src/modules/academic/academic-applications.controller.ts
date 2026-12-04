import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AcademicOverviewQueryUseCase } from '../../application/use-cases/academic/academic-overview-query.use-case';
import { ApproveInternshipUseCase } from '../../application/use-cases/internship/approve-internship.use-case';
import { RejectInternshipUseCase } from '../../application/use-cases/internship/reject-internship.use-case';
import { RequestRevisionInternshipUseCase } from '../../application/use-cases/internship/request-revision-internship.use-case';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { AcademicApplicationQueryService } from './academic-application-query.service';
import { RejectApplicationDto } from './dto/reject-application.dto';
import { RequestRevisionDto } from './dto/request-revision.dto';
import { getAcademicDepartmentId } from './academic-request-context';

@Controller('academic')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ACADEMIC)
export class AcademicApplicationsController {
  constructor(
    private readonly overviewQueryUseCase: AcademicOverviewQueryUseCase,
    private readonly academicApplicationQueryService: AcademicApplicationQueryService,
    private readonly approveInternshipUseCase: ApproveInternshipUseCase,
    private readonly rejectInternshipUseCase: RejectInternshipUseCase,
    private readonly requestRevisionInternshipUseCase: RequestRevisionInternshipUseCase,
  ) {}

  @Get('applications')
  async listApplications(
    @Req() req: AuthenticatedRequest,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    return this.overviewQueryUseCase.listApplications(departmentId, {
      status,
      search,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get('applications/:id')
  async getApplicationDetail(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    return this.academicApplicationQueryService.getApplicationDetail(id, departmentId);
  }

  @Post('applications/:id/approve')
  @UseGuards(CsrfGuard)
  async approveApplication(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    await this.approveInternshipUseCase.execute(id, req.user!.id, departmentId);
    return { success: true, message: 'Başvuru başarıyla onaylandı' };
  }

  @Post('applications/:id/reject')
  @UseGuards(CsrfGuard)
  async rejectApplication(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectApplicationDto,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    await this.rejectInternshipUseCase.execute({
      internshipId: id,
      academicId: req.user!.id,
      academicDepartmentId: departmentId,
      reason: dto.reason,
    });
    return { success: true, message: 'Başvuru reddedildi' };
  }

  @Post('applications/:id/request-revision')
  @UseGuards(CsrfGuard)
  async requestRevisionApplication(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RequestRevisionDto,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    await this.requestRevisionInternshipUseCase.execute({
      internshipId: id,
      academicId: req.user!.id,
      academicDepartmentId: departmentId,
      reason: dto.reason,
    });
    return { success: true, message: 'Düzeltme talebi öğrenciye iletildi' };
  }
}
