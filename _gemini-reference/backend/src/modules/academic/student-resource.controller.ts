import { Controller, Get, Param, ParseUUIDPipe, Req, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { DomainException } from '../../common/exceptions/domain.exception';
import { AcademicService } from './academic.service';

@Controller('resources')
@UseGuards(AuthGuard, RolesGuard)
export class StudentResourceController {
  constructor(private readonly academicService: AcademicService) {}

  @Get('my-department')
  @Roles(UserRole.STUDENT)
  async getMyDepartmentResources(@Req() req: AuthenticatedRequest) {
    const departmentId = req.user?.departmentId;
    if (!departmentId) {
      throw new DomainException('FORBIDDEN', 'Öğrencinin kayıtlı olduğu bir bölüm bulunamadı', 403);
    }
    return this.academicService.listResources(departmentId);
  }

  @Get(':id/download')
  @Roles(UserRole.STUDENT)
  async downloadResource(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const departmentId = req.user?.departmentId;
    if (!departmentId) {
      throw new DomainException('FORBIDDEN', 'Öğrencinin kayıtlı olduğu bir bölüm bulunamadı', 403);
    }
    const { buffer, mimeType, filename } =
      await this.academicService.downloadResource(id, departmentId);

    res.set({
      'Content-Type': mimeType,
      'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }
}
