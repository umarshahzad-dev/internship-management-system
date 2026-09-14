import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseUUIDPipe,
} from '@nestjs/common';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { StudentService } from './student.service';
import {
  CreateDraftInternshipDto,
  UpdateDraftInternshipDto,
  CreateDailyLogDto,
  UpdateDailyLogDto,
  UpdateStudentProfileDto,
  PaginationQueryDto,
} from './dto/student.dto';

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

  // -------------------------------------------------------------
  // 4.1.3 APPLICATION WIZARD
  // -------------------------------------------------------------
  @Post('internships/draft')
  @UseGuards(CsrfGuard)
  async createDraft(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateDraftInternshipDto,
  ) {
    return this.studentService.createDraft(req.user!.id, dto);
  }

  @Patch('internships/:id/draft')
  @UseGuards(CsrfGuard)
  async updateDraft(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateDraftInternshipDto,
  ) {
    return this.studentService.updateDraft(id, req.user!.id, dto);
  }

  @Post('internships/:id/documents')
  @UseGuards(CsrfGuard)
  @UseInterceptors(FileInterceptor('file'))
  async uploadDocument(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body('documentTypeId') documentTypeId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.studentService.uploadDocument(
      id,
      req.user!.id,
      documentTypeId,
      file,
    );
  }

  @Delete('internships/:id/documents/:documentId')
  @UseGuards(CsrfGuard)
  async deleteDocument(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('documentId', new ParseUUIDPipe()) documentId: string,
  ) {
    return this.studentService.deleteDocument(id, req.user!.id, documentId);
  }

  @Post('internships/:id/submit')
  @UseGuards(CsrfGuard)
  async submitInternship(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.studentService.submitInternship(id, req.user!.id);
  }

  @Post('internships/:id/withdraw')
  @UseGuards(CsrfGuard)
  async withdrawInternship(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.studentService.withdrawInternship(id, req.user!.id);
  }

  // -------------------------------------------------------------
  // 4.1.4 DAILY LOGS
  // -------------------------------------------------------------
  @Get('internships/:id/daily-logs')
  async getDailyLogs(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.studentService.getDailyLogs(id, req.user!.id);
  }

  @Post('internships/:id/daily-logs')
  @UseGuards(CsrfGuard)
  @UseInterceptors(FileInterceptor('file'))
  async createDailyLog(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateDailyLogDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.studentService.createDailyLog(id, req.user!.id, dto, file);
  }

  @Patch('daily-logs/:id')
  @UseGuards(CsrfGuard)
  @UseInterceptors(FileInterceptor('file'))
  async updateDailyLog(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateDailyLogDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.studentService.updateDailyLog(id, req.user!.id, dto, file);
  }

  @Delete('daily-logs/:id')
  @UseGuards(CsrfGuard)
  async deleteDailyLog(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.studentService.deleteDailyLog(id, req.user!.id);
  }

  @Post('internships/:id/submit-logbook')
  @UseGuards(CsrfGuard)
  async submitLogbook(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.studentService.submitLogbook(id, req.user!.id);
  }

  @Post('internships/:id/resend-employer-link')
  @UseGuards(CsrfGuard)
  async resendEmployerLink(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.studentService.resendEmployerLink(id, req.user!.id);
  }

  // -------------------------------------------------------------
  // 4.1.5 STUDENT-VISIBLE PDFS
  // -------------------------------------------------------------
  @Get('internships/:id/documents/basvuru-formu')
  async getBasvuruFormu(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Res() res: Response,
  ) {
    const pdf = await this.studentService.getBasvuruFormuPdf(id, req.user!.id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="basvuru-formu.pdf"');
    res.send(pdf);
  }

  @Get('internships/:id/documents/staj-defteri')
  async getStajDefteri(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Res() res: Response,
  ) {
    const pdf = await this.studentService.getStajDefteriPdf(id, req.user!.id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="staj-defteri.pdf"');
    res.send(pdf);
  }

  @Get('internships/:id/documents/sicil-fisi')
  async getSicilFisi(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Res() res: Response,
  ) {
    const pdf = await this.studentService.getSicilFisiPdf(id, req.user!.id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="sicil-fisi.pdf"');
    res.send(pdf);
  }

  @Get('internships/:id/documents/zorunlu-staj-belgesi')
  async getZorunluStajBelgesi(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Res() res: Response,
  ) {
    const pdf = await this.studentService.getZorunluStajBelgesiPdf(
      id,
      req.user!.id,
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'inline; filename="zorunlu-staj-belgesi.pdf"',
    );
    res.send(pdf);
  }

  @Get('documents/zorunlu-staj-belgesi')
  async getPreApplicationZorunluStajBelgesi(
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
  ) {
    const pdf = await this.studentService.getPreApplicationZorunluStajBelgesiPdf(
      req.user!.id,
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'inline; filename="zorunlu-staj-belgesi.pdf"',
    );
    res.send(pdf);
  }

  // -------------------------------------------------------------
  // 4.1.6 ANNOUNCEMENTS, CALENDAR, RESOURCES, COMPANIES
  // -------------------------------------------------------------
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

  // -------------------------------------------------------------
  // 4.1.7 PROFILE
  // -------------------------------------------------------------
  @Get('profile')
  async getProfile(@Req() req: AuthenticatedRequest) {
    return this.studentService.getProfile(req.user!.id);
  }

  @Patch('profile')
  @UseGuards(CsrfGuard)
  async updateProfile(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateStudentProfileDto,
  ) {
    return this.studentService.updateProfile(req.user!.id, dto);
  }

  // -------------------------------------------------------------
  // IN-APP NOTIFICATIONS
  // -------------------------------------------------------------
  @Get('notifications')
  async getNotifications(@Req() req: AuthenticatedRequest) {
    return this.studentService.getNotifications(req.user!.id);
  }

  @Post('notifications/:id/read')
  @UseGuards(CsrfGuard)
  async markNotificationRead(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.studentService.markNotificationRead(id, req.user!.id);
  }
}
