import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { AcademicService } from './academic.service';
import { AcademicApplicationQueryService } from './academic-application-query.service';
import { AcademicApplicationReviewService } from './academic-application-review.service';
import { RejectApplicationDto } from './dto/reject-application.dto';
import { RequestRevisionDto } from './dto/request-revision.dto';
import { getAcademicDepartmentId } from './academic-request-context';

@Controller('academic')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ACADEMIC)
export class AcademicApplicationsController {
  constructor(
    private readonly academicService: AcademicService,
    private readonly academicApplicationQueryService: AcademicApplicationQueryService,
    private readonly academicApplicationReviewService: AcademicApplicationReviewService,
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
    return this.academicService.listApplications(departmentId, {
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
    await this.academicApplicationReviewService.approveApplication(id, departmentId, req.user!.id);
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
    await this.academicApplicationReviewService.rejectApplication(
      id,
      departmentId,
      req.user!.id,
      dto.reason,
    );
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
    await this.academicApplicationReviewService.requestRevisionApplication(
      id,
      departmentId,
      req.user!.id,
      dto.reason,
    );
    return { success: true, message: 'Düzeltme talebi öğrenciye iletildi' };
  }
}
