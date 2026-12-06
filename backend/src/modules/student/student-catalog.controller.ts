import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { safeDownloadMimeType } from '../../common/files/validate-upload';
import { StudentAnnouncementsService } from './student-announcements.service';
import { StudentCalendarService } from './student-calendar.service';
import { StudentResourcesService } from './student-resources.service';
import { StudentCompanyDirectoryService } from './student-company-directory.service';
import { PaginationQueryDto } from './dto/student.dto';

@Controller('student')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.STUDENT)
export class StudentCatalogController {
  constructor(
    private readonly studentAnnouncementsService: StudentAnnouncementsService,
    private readonly studentCalendarService: StudentCalendarService,
    private readonly studentResourcesService: StudentResourcesService,
    private readonly studentCompanyDirectoryService: StudentCompanyDirectoryService,
  ) {}

  @Get('announcements')
  async getAnnouncements(@Req() req: AuthenticatedRequest) {
    return this.studentAnnouncementsService.getAnnouncements(req.user!.id);
  }

  @Get('calendar')
  async getCalendar(@Req() req: AuthenticatedRequest) {
    return this.studentCalendarService.getCalendar(req.user!.id);
  }

  @Get('resources')
  async getResources(@Req() req: AuthenticatedRequest) {
    return this.studentResourcesService.getResources(req.user!.id);
  }

  @Get('resources/:id/download')
  async downloadResource(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
  ) {
    const { buffer, mimeType, filename } =
      await this.studentResourcesService.downloadResource(id, req.user!.id);
    res.setHeader('Content-Type', safeDownloadMimeType(mimeType));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(filename)}"`,
    );
    res.send(buffer);
  }

  @Get('companies')
  async getCompanies(@Query() query: PaginationQueryDto) {
    return this.studentCompanyDirectoryService.getCompanies(query);
  }

  @Get('companies/:id')
  async getCompanyDetail(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.studentCompanyDirectoryService.getCompanyDetail(id);
  }
}
