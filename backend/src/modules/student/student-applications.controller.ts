import {
  Body,
  Controller,
  Delete,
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
import { SubmitInternshipUseCase } from '../../application/use-cases/internship/submit-internship.use-case';
import { WithdrawInternshipUseCase } from '../../application/use-cases/internship/withdraw-internship.use-case';
import { pdfOrImageUploadOptions } from '../../common/files/upload-options';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { UserRole } from '../../domain/value-objects/role.vo';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { RolesGuard } from '../user/guards/roles.guard';
import { CreateDraftInternshipDto, UpdateDraftInternshipDto } from './dto/student.dto';
import { StudentApplicationDocumentService } from './student-application-document.service';
import { StudentApplicationDraftService } from './student-application-draft.service';
import { StudentInternshipQueryService } from './student-internship-query.service';

@Controller('student')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.STUDENT)
export class StudentApplicationsController {
  constructor(
    private readonly applicationDocumentService: StudentApplicationDocumentService,
    private readonly applicationDraftService: StudentApplicationDraftService,
    private readonly internshipQueryService: StudentInternshipQueryService,
    private readonly submitInternshipUseCase: SubmitInternshipUseCase,
    private readonly withdrawInternshipUseCase: WithdrawInternshipUseCase,
  ) {}

  @Post('internships/draft')
  @UseGuards(CsrfGuard)
  async createDraft(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateDraftInternshipDto,
  ) {
    const internshipId = await this.applicationDraftService.createDraft(req.user!.id, dto);
    return this.internshipQueryService.getInternshipDetail(internshipId, req.user!.id);
  }

  @Patch('internships/:id/draft')
  @UseGuards(CsrfGuard)
  async updateDraft(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateDraftInternshipDto,
  ) {
    const internshipId = await this.applicationDraftService.updateDraft(id, req.user!.id, dto);
    return this.internshipQueryService.getInternshipDetail(internshipId, req.user!.id);
  }

  @Post('internships/:id/documents')
  @UseGuards(CsrfGuard)
  @UseInterceptors(FileInterceptor('file', pdfOrImageUploadOptions))
  async uploadDocument(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body('documentTypeId', new ParseUUIDPipe()) documentTypeId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.applicationDocumentService.uploadDocument(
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
    return this.applicationDocumentService.deleteDocument(id, req.user!.id, documentId);
  }

  @Post('internships/:id/submit')
  @UseGuards(CsrfGuard)
  async submitInternship(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    await this.submitInternshipUseCase.execute({
      internshipId: id,
      currentUserId: req.user!.id,
    });
    return this.internshipQueryService.getInternshipDetail(id, req.user!.id);
  }

  @Post('internships/:id/withdraw')
  @UseGuards(CsrfGuard)
  async withdrawInternship(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    await this.withdrawInternshipUseCase.execute(id, req.user!.id);
    return { success: true, status: InternshipStatus.WITHDRAWN };
  }
}
