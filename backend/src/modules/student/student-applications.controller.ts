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
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { StudentApplicationDocumentService } from './student-application-document.service';
import { StudentApplicationDraftService } from './student-application-draft.service';
import { StudentInternshipQueryService } from './student-internship-query.service';
import { StudentInternshipSubmissionService } from './student-internship-submission.service';
import { StudentInternshipWithdrawalService } from './student-internship-withdrawal.service';
import { CreateDraftInternshipDto, UpdateDraftInternshipDto } from './dto/student.dto';

@Controller('student')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.STUDENT)
export class StudentApplicationsController {
  constructor(
    private readonly applicationDocumentService: StudentApplicationDocumentService,
    private readonly applicationDraftService: StudentApplicationDraftService,
    private readonly internshipQueryService: StudentInternshipQueryService,
    private readonly internshipSubmissionService: StudentInternshipSubmissionService,
    private readonly internshipWithdrawalService: StudentInternshipWithdrawalService,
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
  @UseInterceptors(FileInterceptor('file'))
  async uploadDocument(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body('documentTypeId') documentTypeId: string,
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
    await this.internshipSubmissionService.submitInternship(id, req.user!.id);
    return this.internshipQueryService.getInternshipDetail(id, req.user!.id);
  }

  @Post('internships/:id/withdraw')
  @UseGuards(CsrfGuard)
  async withdrawInternship(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.internshipWithdrawalService.withdrawInternship(id, req.user!.id);
  }
}
