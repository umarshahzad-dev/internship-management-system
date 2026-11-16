import {
  Controller,
  Get,
  Param,
  Query,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { StudentService } from './student.service';

@Controller('student')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.STUDENT)
export class StudentController {
  constructor(private readonly studentService: StudentService) {}

  // -------------------------------------------------------------
  // 4.1.1 DASHBOARD
  // -------------------------------------------------------------
  @Get('dashboard')
  async getDashboard(@Req() req: AuthenticatedRequest) {
    return this.studentService.getDashboard(req.user!.id);
  }

  // -------------------------------------------------------------
  // 4.1.2 INTERNSHIPS
  // -------------------------------------------------------------
  @Get('internships')
  async listInternships(
    @Req() req: AuthenticatedRequest,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.studentService.listInternships(
      req.user!.id,
      Number(page) || 1,
      Number(limit) || 20,
    );
  }

  @Get('internships/:id')
  async getInternshipDetail(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.studentService.getInternshipDetail(id, req.user!.id);
  }

}
