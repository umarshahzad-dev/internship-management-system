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
import { StudentService } from './student.service';
import { PaginationQueryDto } from './dto/student.dto';

@Controller('student')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.STUDENT)
export class StudentCatalogController {
  constructor(private readonly studentService: StudentService) {}

  @Get('announcements')
  async getAnnouncements(@Req() req: AuthenticatedRequest) {
    return this.studentService.getAnnouncements(req.user!.id);
  }

  @Get('calendar')
  async getCalendar(@Req() req: AuthenticatedRequest) {
    return this.studentService.getCalendar(req.user!.id);
  }

  @Get('resources')
  async getResources(@Req() req: AuthenticatedRequest) {
    return this.studentService.getResources(req.user!.id);
  }

  @Get('resources/:id/download')
  async downloadResource(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
  ) {
    const { buffer, mimeType, filename } =
      await this.studentService.downloadResource(id, req.user!.id);
    res.setHeader('Content-Type', mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(filename)}"`,
    );
    res.send(buffer);
  }

  @Get('companies')
  async getCompanies(@Query() query: PaginationQueryDto) {
    return this.studentService.getCompanies(query);
  }

  @Get('companies/:id')
  async getCompanyDetail(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.studentService.getCompanyDetail(id);
  }
}
