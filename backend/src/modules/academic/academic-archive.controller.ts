import { Controller, Get, Param, ParseUUIDPipe, Query, Req, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { AcademicService } from './academic.service';
import { AcademicArchiveExcelService } from './academic-archive-excel.service';
import { AcademicArchiveZipService } from './academic-archive-zip.service';
import { getAcademicDepartmentId } from './academic-request-context';

@Controller('academic')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ACADEMIC)
export class AcademicArchiveController {
  constructor(
    private readonly academicService: AcademicService,
    private readonly archiveExcelService: AcademicArchiveExcelService,
    private readonly archiveZipService: AcademicArchiveZipService,
  ) {}

  @Get('archive')
  async listArchive(
    @Req() req: AuthenticatedRequest,
    @Query('search') search?: string,
    @Query('result') result?: string,
    @Query('termId') termId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    return this.academicService.getArchive(departmentId, {
      search,
      result,
      termId,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get('archive/export-excel')
  async exportArchiveExcel(
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
    @Query('search') search?: string,
    @Query('result') result?: string,
    @Query('termId') termId?: string,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    const { buffer, filename } = await this.archiveExcelService.exportArchiveExcel(
      departmentId,
      { search, result, termId },
    );

    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  @Get('archive/export-bulk-zip')
  async exportArchiveBulkZip(
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
    @Query('search') search?: string,
    @Query('result') result?: string,
    @Query('termId') termId?: string,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    const { stream, filename } = await this.archiveZipService.exportArchiveBulkZip(
      departmentId,
      { search, result, termId },
    );

    res.set({
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
    });
    stream.pipe(res);
  }

  @Get('archive/:id/export-zip')
  async exportInternshipZip(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    const { stream, filename } = await this.archiveZipService.exportInternshipZip(
      id,
      departmentId,
    );

    res.set({
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
    });
    stream.pipe(res);
  }
}
