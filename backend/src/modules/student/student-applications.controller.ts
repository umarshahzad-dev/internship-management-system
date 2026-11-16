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
import { StudentService } from './student.service';
import { StudentApplicationDocumentService } from './student-application-document.service';
import { CreateDraftInternshipDto, UpdateDraftInternshipDto } from './dto/student.dto';

@Controller('student')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.STUDENT)
export class StudentApplicationsController {
  constructor(
    private readonly studentService: StudentService,
    private readonly applicationDocumentService: StudentApplicationDocumentService,
  ) {}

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
}
