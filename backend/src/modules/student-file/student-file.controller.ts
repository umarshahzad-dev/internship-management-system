import { Controller, Get, Param, ParseUUIDPipe, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { GetStudentFileUseCase } from '../../application/use-cases/student-file/get-student-file.use-case';

@Controller()
@UseGuards(AuthGuard, RolesGuard)
export class StudentFileController {
  constructor(private readonly getStudentFile: GetStudentFileUseCase) {}

  @Get('admin-staff/students/:id/file')
  @Roles(UserRole.ADMINISTRATIVE, UserRole.ADMIN)
  getForAdministrative(@Param('id', new ParseUUIDPipe()) id: string, @Req() req: AuthenticatedRequest) {
    return this.getStudentFile.execute(
      id,
      req.user!.role as UserRole,
      req.user!.departmentId,
      req.user!.id,
    );
  }

  @Get('academic/students/:id/file')
  @Roles(UserRole.ACADEMIC, UserRole.ADMIN)
  getForAcademic(@Param('id', new ParseUUIDPipe()) id: string, @Req() req: AuthenticatedRequest) {
    return this.getStudentFile.execute(
      id,
      req.user!.role as UserRole,
      req.user!.departmentId,
      req.user!.id,
    );
  }
}
