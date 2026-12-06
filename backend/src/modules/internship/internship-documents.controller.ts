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
import { GenerateApplicationFormUseCase } from '../../application/use-cases/internship/generate-application-form.use-case';
import { GenerateZorunluStajBelgesiUseCase } from '../../application/use-cases/internship/generate-zorunlu-staj-belgesi.use-case';
import { GenerateSicilFisiUseCase } from '../../application/use-cases/internship/generate-sicil-fisi.use-case';
import { DownloadApplicationDocumentUseCase } from '../../application/use-cases/application-document/download-application-document.use-case';
import { UserRole } from '../../domain/value-objects/role.vo';
import { DomainException } from '../../common/exceptions/domain.exception';
import { safeDownloadMimeType } from '../../common/files/validate-upload';

@Controller('internships')
@UseGuards(AuthGuard)
export class InternshipDocumentsController {
  constructor(
    private readonly generateApplicationFormUseCase: GenerateApplicationFormUseCase,
    private readonly generateZorunluStajBelgesiUseCase: GenerateZorunluStajBelgesiUseCase,
    private readonly generateSicilFisiUseCase: GenerateSicilFisiUseCase,
    private readonly downloadApplicationDocumentUseCase: DownloadApplicationDocumentUseCase,
  ) {}

  private getDepartmentId(req: AuthenticatedRequest): string {
    if (req.user?.role === UserRole.ADMIN) {
      const dept = req.headers['x-department-id'];
      if (!dept) {
        throw new DomainException(
          'VALIDATION_ERROR',
          'X-Department-Id header is required for admin',
        );
      }
      return dept as string;
    }
    if (!req.user?.departmentId) {
      throw new DomainException('FORBIDDEN', 'User has no department');
    }
    return req.user.departmentId;
  }

  @Get('documents/zorunlu-staj-belgesi')
  @Roles(UserRole.STUDENT, UserRole.ACADEMIC, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async getZorunluStajBelgesi(
    @Req() req: AuthenticatedRequest,
    @Query('studentId') studentId: string | undefined,
    @Res() res: Response,
  ) {
    const targetStudentId = req.user!.role === UserRole.STUDENT ? req.user!.id : studentId;
    if (!targetStudentId) {
      throw new DomainException('VALIDATION_ERROR', 'studentId query is required for staff access');
    }
    const pdfBuffer = await this.generateZorunluStajBelgesiUseCase.execute(
      targetStudentId,
      { role: req.user!.role, departmentId: req.user!.departmentId },
    );
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="zorunlu_staj_belgesi.pdf"',
      'Content-Length': pdfBuffer.length.toString(),
    });
    res.end(pdfBuffer);
  }

  @Get(':id/documents/:documentId/download')
  @Roles(UserRole.ACADEMIC, UserRole.ADMINISTRATIVE, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async downloadDocument(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('documentId', new ParseUUIDPipe()) documentId: string,
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
  ) {
    const result = await this.downloadApplicationDocumentUseCase.execute({
      internshipId: id,
      documentId,
      userRole: req.user!.role,
      userDepartmentId: req.user!.departmentId,
      userId: req.user!.id,
    });

    res.set({
      'Content-Type': safeDownloadMimeType(result.mimeType),
      'Content-Disposition': `attachment; filename="${encodeURIComponent(result.filename)}"`,
      'Content-Length': result.buffer.length.toString(),
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(result.buffer);
  }

  @Get(':id/sicil-fisi')
  @Roles(UserRole.ACADEMIC, UserRole.STUDENT)
  @UseGuards(RolesGuard)
  async getSicilFisi(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
  ) {
    const departmentIdOrUserId =
      req.user!.role === UserRole.STUDENT
        ? req.user!.id
        : this.getDepartmentId(req);
    const pdfBuffer = await this.generateSicilFisiUseCase.execute(
      id,
      departmentIdOrUserId,
      req.user!.role,
    );
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="sicil_fisi.pdf"',
      'Content-Length': pdfBuffer.length.toString(),
    });
    res.end(pdfBuffer);
  }

  @Get(':id/application-form')
  @Roles(
    UserRole.STUDENT,
    UserRole.ACADEMIC,
    UserRole.ADMINISTRATIVE,
  )
  @UseGuards(RolesGuard)
  async getApplicationForm(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
  ) {
    const pdfBuffer = await this.generateApplicationFormUseCase.execute(
      id,
      req.user!.id,
      req.user!.role,
      req.user!.departmentId,
    );
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="basvuru_formu.pdf"',
      'Content-Length': pdfBuffer.length.toString(),
    });
    res.end(pdfBuffer);
  }
}
