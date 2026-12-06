import { Controller, Get, Param, ParseUUIDPipe, Req, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { DomainException } from '../../common/exceptions/domain.exception';
import { safeDownloadMimeType } from '../../common/files/validate-upload';
import { AcademicResourcesService } from './academic-resources.service';

@Controller('resources')
@UseGuards(AuthGuard, RolesGuard)
export class StudentResourceController {
  constructor(private readonly academicResourcesService: AcademicResourcesService) {}

  @Get('my-department')
  @Roles(UserRole.STUDENT)
  async getMyDepartmentResources(@Req() req: AuthenticatedRequest) {
    const departmentId = req.user?.departmentId;
    if (!departmentId) {
      throw new DomainException('FORBIDDEN', 'Öğrencinin kayıtlı olduğu bir bölüm bulunamadı');
    }
    return this.academicResourcesService.listResources(departmentId);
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
      throw new DomainException('FORBIDDEN', 'Öğrencinin kayıtlı olduğu bir bölüm bulunamadı');
    }
    const { buffer, mimeType, filename } =
      await this.academicResourcesService.downloadResource(id, departmentId);

    res.set({
      'Content-Type': safeDownloadMimeType(mimeType),
      'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
      'Content-Length': buffer.length,
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(buffer);
  }
}
