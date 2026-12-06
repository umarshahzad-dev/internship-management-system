import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { AcademicOverviewQueryUseCase } from '../../application/use-cases/academic/academic-overview-query.use-case';
import { ReviewInternshipEvaluationUseCase } from '../../application/use-cases/internship/review-internship-evaluation.use-case';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { AcademicEvaluationQueryService } from './academic-evaluation-query.service';
import { AcademicEmployerLinkService } from './academic-employer-link.service';
import { AcademicManualEvaluationService } from './academic-manual-evaluation.service';
import { FinalizeEvaluationDto } from './dto/finalize-evaluation.dto';
import { ManualEvaluationDto } from './dto/manual-evaluation.dto';
import { RequestRevisionDto } from './dto/request-revision.dto';
import { getAcademicDepartmentId } from './academic-request-context';
import { safeDownloadMimeType } from '../../common/files/validate-upload';

@Controller('academic')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ACADEMIC)
export class AcademicEvaluationsController {
  constructor(
    private readonly overviewQueryUseCase: AcademicOverviewQueryUseCase,
    private readonly evaluationQueryService: AcademicEvaluationQueryService,
    private readonly evaluationReviewUseCase: ReviewInternshipEvaluationUseCase,
    private readonly employerLinkService: AcademicEmployerLinkService,
    private readonly manualEvaluationService: AcademicManualEvaluationService,
  ) {}

  @Get('evaluations')
  async listEvaluations(
    @Req() req: AuthenticatedRequest,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    return this.overviewQueryUseCase.listEvaluations(departmentId, {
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
    const departmentId = getAcademicDepartmentId(req);
    return this.evaluationQueryService.getEvaluationDetail(id, departmentId);
  }

  @Post('evaluations/:id/finalize')
  @UseGuards(CsrfGuard)
  async finalizeEvaluation(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: FinalizeEvaluationDto,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    await this.evaluationReviewUseCase.finalizeEvaluation(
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
    const departmentId = getAcademicDepartmentId(req);
    await this.evaluationReviewUseCase.requestRevisionEvaluation(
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
    const departmentId = getAcademicDepartmentId(req);
    return this.employerLinkService.resendEmployerLink(id, departmentId);
  }

  @Post('evaluations/:id/manual-evaluation')
  @UseGuards(CsrfGuard)
  async manualEvaluation(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ManualEvaluationDto,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    return this.manualEvaluationService.manualEvaluation(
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
    const departmentId = getAcademicDepartmentId(req);
    const { buffer, filename, mimeType } =
      await this.evaluationQueryService.getSicilFisiScan(id, departmentId);
    res.set({
      'Content-Type': safeDownloadMimeType(mimeType),
      'Content-Disposition': `inline; filename="${filename}"`,
      'Content-Length': buffer.length,
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(buffer);
  }
}
