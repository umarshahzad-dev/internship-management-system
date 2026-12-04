import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AcademicOverviewQueryUseCase } from '../../application/use-cases/academic/academic-overview-query.use-case';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { AcademicStudentHistoryService } from './academic-student-history.service';
import { AcademicProfileService } from './academic-profile.service';
import { getAcademicDepartmentId } from './academic-request-context';
import { UpdateAcademicProfileDto } from './dto/update-academic-profile.dto';

@Controller('academic')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ACADEMIC)
export class AcademicController {
  constructor(
    private readonly overviewQueryUseCase: AcademicOverviewQueryUseCase,
    private readonly studentHistoryService: AcademicStudentHistoryService,
    private readonly profileService: AcademicProfileService,
  ) {}

  private getDepartmentId(req: AuthenticatedRequest): string {
    return getAcademicDepartmentId(req);
  }

  @Get('dashboard')
  async getDashboard(@Req() req: AuthenticatedRequest) {
    const departmentId = this.getDepartmentId(req);
    return this.overviewQueryUseCase.getDashboard(departmentId);
  }

  @Get('students')
  async listStudents(
    @Req() req: AuthenticatedRequest,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const departmentId = this.getDepartmentId(req);
    return this.overviewQueryUseCase.listStudents(departmentId, {
      search,
      status,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get('students/:id/history')
  async getStudentHistory(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) studentId: string,
  ) {
    const departmentId = this.getDepartmentId(req);
    return this.studentHistoryService.getStudentHistory(studentId, departmentId);
  }

  @Get('companies')
  async listCompanies(
    @Req() req: AuthenticatedRequest,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const departmentId = this.getDepartmentId(req);
    return this.overviewQueryUseCase.listCompanies(departmentId, {
      search,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get('profile')
  async getProfile(@Req() req: AuthenticatedRequest) {
    return this.profileService.getProfile(req.user!.id);
  }

  @Patch('profile')
  @UseGuards(CsrfGuard)
  async updateProfile(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateAcademicProfileDto,
  ) {
    return this.profileService.updateProfile(req.user!.id, dto);
  }
}
