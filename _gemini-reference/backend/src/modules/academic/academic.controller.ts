import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { DomainException } from '../../common/exceptions/domain.exception';
import { AcademicService } from './academic.service';
import { RejectApplicationDto } from './dto/reject-application.dto';
import { RequestRevisionDto } from './dto/request-revision.dto';
import { FinalizeEvaluationDto } from './dto/finalize-evaluation.dto';
import { ManualEvaluationDto } from './dto/manual-evaluation.dto';
import { CreateAcademicDocumentTypeDto } from './dto/create-document-type.dto';
import { UpdateAcademicDocumentTypeDto } from './dto/update-document-type.dto';

@Controller('academic')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ACADEMIC)
export class AcademicController {
  constructor(private readonly academicService: AcademicService) {}

  private getDepartmentId(req: AuthenticatedRequest): string {
    // R1: Derive departmentId server-side from req.user.departmentId
    // R3: ADMIN can override via X-Department-Id header (if admin role allowed)
    if (req.user?.role === UserRole.ADMIN) {
      const dept = req.headers['x-department-id'];
      if (!dept) {
        throw new DomainException(
          'VALIDATION_ERROR',
          'X-Department-Id header is required for admin',
          400,
        );
      }
      return dept as string;
    }
    if (!req.user?.departmentId) {
      throw new DomainException('FORBIDDEN', 'User has no department', 403);
    }
    return req.user.departmentId;
  }

  // ==========================================
  // 2.2.1 DASHBOARD
  // ==========================================
  @Get('dashboard')
  async getDashboard(@Req() req: AuthenticatedRequest) {
    const departmentId = this.getDepartmentId(req);
    return this.academicService.getDashboard(departmentId);
  }

  // ==========================================
  // 2.2.2 APPLICATIONS (REVIEW QUEUE)
  // ==========================================
  @Get('applications')
  async listApplications(
    @Req() req: AuthenticatedRequest,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const departmentId = this.getDepartmentId(req);
    return this.academicService.listApplications(departmentId, {
      status,
      search,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get('applications/:id')
  async getApplicationDetail(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const departmentId = this.getDepartmentId(req);
    return this.academicService.getApplicationDetail(id, departmentId);
  }

  @Post('applications/:id/approve')
  @UseGuards(CsrfGuard)
  async approveApplication(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const departmentId = this.getDepartmentId(req);
    await this.academicService.approveApplication(id, departmentId, req.user!.id);
    return { success: true, message: 'Başvuru başarıyla onaylandı' };
  }

  @Post('applications/:id/reject')
  @UseGuards(CsrfGuard)
  async rejectApplication(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectApplicationDto,
  ) {
    const departmentId = this.getDepartmentId(req);
    await this.academicService.rejectApplication(
      id,
      departmentId,
      req.user!.id,
      dto.reason,
    );
    return { success: true, message: 'Başvuru reddedildi' };
  }

  @Post('applications/:id/request-revision')
  @UseGuards(CsrfGuard)
  async requestRevisionApplication(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RequestRevisionDto,
  ) {
    const departmentId = this.getDepartmentId(req);
    await this.academicService.requestRevisionApplication(
      id,
      departmentId,
      req.user!.id,
      dto.reason,
    );
    return { success: true, message: 'Düzeltme talebi öğrenciye iletildi' };
  }

  // ==========================================
  // 2.2.3 EVALUATIONS (LOGBOOK GRADING)
  // ==========================================
  @Get('evaluations')
  async listEvaluations(
    @Req() req: AuthenticatedRequest,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const departmentId = this.getDepartmentId(req);
    return this.academicService.listEvaluations(departmentId, {
      status,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get('evaluations/:id')
  async getEvaluationDetail(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const departmentId = this.getDepartmentId(req);
    return this.academicService.getEvaluationDetail(id, departmentId);
  }

  @Post('evaluations/:id/finalize')
  @UseGuards(CsrfGuard)
  async finalizeEvaluation(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: FinalizeEvaluationDto,
  ) {
    const departmentId = this.getDepartmentId(req);
    await this.academicService.finalizeEvaluation(
      id,
      departmentId,
      req.user!.id,
      dto,
    );
    return { success: true, message: 'Değerlendirme başarıyla sonuçlandırıldı' };
  }

  @Post('evaluations/:id/request-revision')
  @UseGuards(CsrfGuard)
  async requestRevisionEvaluation(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RequestRevisionDto,
  ) {
    const departmentId = this.getDepartmentId(req);
    await this.academicService.requestRevisionEvaluation(
      id,
      departmentId,
      req.user!.id,
      dto.reason,
    );
    return { success: true, message: 'Günlük kayıtlar düzeltmeye açıldı' };
  }

  @Post('evaluations/:id/resend-employer-link')
  @UseGuards(CsrfGuard)
  async resendEmployerLink(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const departmentId = this.getDepartmentId(req);
    return this.academicService.resendEmployerLink(id, departmentId);
  }

  @Post('evaluations/:id/manual-evaluation')
  @UseGuards(CsrfGuard)
  async manualEvaluation(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ManualEvaluationDto,
  ) {
    const departmentId = this.getDepartmentId(req);
    return this.academicService.manualEvaluation(
      id,
      departmentId,
      req.user!.id,
      dto,
    );
  }

  @Get('evaluations/:id/sicil-fisi-scan')
  async getSicilFisiScan(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const departmentId = this.getDepartmentId(req);
    const { buffer, filename } = await this.academicService.getSicilFisiScan(
      id,
      departmentId,
    );
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${filename}"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  // ==========================================
  // 2.2.4 DOCUMENT TYPES (BELGE TÜRLERİ) CRUD
  // ==========================================
  @Get('document-types')
  async listDocumentTypes(@Req() req: AuthenticatedRequest) {
    const departmentId = this.getDepartmentId(req);
    return this.academicService.listDocumentTypes(departmentId);
  }

  @Post('document-types')
  @UseGuards(CsrfGuard)
  async createDocumentType(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateAcademicDocumentTypeDto,
  ) {
    const departmentId = this.getDepartmentId(req);
    return this.academicService.createDocumentType(departmentId, dto);
  }

  @Patch('document-types/:id')
  @UseGuards(CsrfGuard)
  async updateDocumentType(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAcademicDocumentTypeDto,
  ) {
    const departmentId = this.getDepartmentId(req);
    return this.academicService.updateDocumentType(id, departmentId, dto);
  }

  @Delete('document-types/:id')
  @UseGuards(CsrfGuard)
  async deleteDocumentType(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const departmentId = this.getDepartmentId(req);
    await this.academicService.deleteDocumentType(id, departmentId);
    return { success: true, message: 'Belge türü silindi' };
  }

  // ==========================================
  // 2.2.5 RESOURCES (YARDIMCI DOKÜMANLAR)
  // ==========================================
  @Get('resources')
  async listResources(@Req() req: AuthenticatedRequest) {
    const departmentId = this.getDepartmentId(req);
    return this.academicService.listResources(departmentId);
  }

  @Post('resources')
  @UseGuards(CsrfGuard)
  @UseInterceptors(FileInterceptor('file'))
  async uploadResource(
    @Req() req: AuthenticatedRequest,
    @Body('title') title: string,
    @Body('description') description: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const departmentId = this.getDepartmentId(req);
    if (!title || title.trim().length < 2) {
      throw new DomainException('VALIDATION_ERROR', 'Başlık en az 2 karakter olmalıdır', 400);
    }
    return this.academicService.uploadResource(
      departmentId,
      req.user!.id,
      title,
      description,
      file,
    );
  }

  @Delete('resources/:id')
  @UseGuards(CsrfGuard)
  async deleteResource(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const departmentId = this.getDepartmentId(req);
    await this.academicService.deleteResource(id, departmentId);
    return { success: true, message: 'Kaynak başarıyla silindi' };
  }

  @Get('resources/:id/download')
  async downloadResource(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const departmentId = this.getDepartmentId(req);
    const { buffer, mimeType, filename } =
      await this.academicService.downloadResource(id, departmentId);

    res.set({
      'Content-Type': mimeType,
      'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  // ==========================================
  // 2.2.6 STUDENTS ROSTER & HISTORY
  // ==========================================
  @Get('students')
  async listStudents(
    @Req() req: AuthenticatedRequest,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const departmentId = this.getDepartmentId(req);
    return this.academicService.listStudents(departmentId, {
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
    return this.academicService.getStudentHistory(studentId, departmentId);
  }

  // ==========================================
  // 2.2.8 COMPANIES
  // ==========================================
  @Get('companies')
  async listCompanies(
    @Req() req: AuthenticatedRequest,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const departmentId = this.getDepartmentId(req);
    return this.academicService.listCompanies(departmentId, {
      search,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  // ==========================================
  // 2.2.9 PROFILE
  // ==========================================
  @Get('profile')
  async getProfile(@Req() req: AuthenticatedRequest) {
    return this.academicService.getProfile(req.user!.id);
  }

  @Patch('profile')
  @UseGuards(CsrfGuard)
  async updateProfile(
    @Req() req: AuthenticatedRequest,
    @Body() dto: { phone?: string; address?: string },
  ) {
    return this.academicService.updateProfile(req.user!.id, dto);
  }

  // ==========================================
  // 2.2.10 ARCHIVE & EXPORTS
  // ==========================================
  @Get('archive')
  async listArchive(
    @Req() req: AuthenticatedRequest,
    @Query('search') search?: string,
    @Query('result') result?: string,
    @Query('termId') termId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const departmentId = this.getDepartmentId(req);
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
    const departmentId = this.getDepartmentId(req);
    const { buffer, filename } = await this.academicService.exportArchiveExcel(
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
    const departmentId = this.getDepartmentId(req);
    const { stream, filename } = await this.academicService.exportArchiveBulkZip(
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
    const departmentId = this.getDepartmentId(req);
    const { stream, filename } = await this.academicService.exportInternshipZip(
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
