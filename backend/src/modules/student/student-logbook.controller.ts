import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { pdfOrImageUploadOptions } from '../../common/files/upload-options';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { StudentLogbookQueryService } from './student-logbook-query.service';
import { StudentDailyLogMaintenanceService } from './student-daily-log-maintenance.service';
import { StudentLogbookSubmissionService } from './student-logbook-submission.service';
import { StudentEmployerLinkService } from './student-employer-link.service';
import { CreateDailyLogDto, UpdateDailyLogDto } from './dto/student.dto';

@Controller('student')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.STUDENT)
export class StudentLogbookController {
  constructor(
    private readonly studentLogbookQueryService: StudentLogbookQueryService,
    private readonly studentDailyLogMaintenanceService: StudentDailyLogMaintenanceService,
    private readonly studentLogbookSubmissionService: StudentLogbookSubmissionService,
    private readonly studentEmployerLinkService: StudentEmployerLinkService,
  ) {}

  @Get('internships/:id/daily-logs')
  async getDailyLogs(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.studentLogbookQueryService.getDailyLogs(id, req.user!.id);
  }

  @Post('internships/:id/daily-logs')
  @UseGuards(CsrfGuard)
  @UseInterceptors(FileInterceptor('file', pdfOrImageUploadOptions))
  async createDailyLog(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateDailyLogDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.studentDailyLogMaintenanceService.createDailyLog(id, req.user!.id, dto, file);
  }

  @Patch('daily-logs/:id')
  @UseGuards(CsrfGuard)
  @UseInterceptors(FileInterceptor('file', pdfOrImageUploadOptions))
  async updateDailyLog(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateDailyLogDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.studentDailyLogMaintenanceService.updateDailyLog(id, req.user!.id, dto, file);
  }

  @Delete('daily-logs/:id')
  @UseGuards(CsrfGuard)
  async deleteDailyLog(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.studentDailyLogMaintenanceService.deleteDailyLog(id, req.user!.id);
  }

  @Post('internships/:id/submit-logbook')
  @UseGuards(CsrfGuard)
  async submitLogbook(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.studentLogbookSubmissionService.submitLogbook(id, req.user!.id);
  }

  @Post('internships/:id/resend-employer-link')
  @UseGuards(CsrfGuard)
  async resendEmployerLink(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.studentEmployerLinkService.resendEmployerLink(id, req.user!.id);
  }
}
