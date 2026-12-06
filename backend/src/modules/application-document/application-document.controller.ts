import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
import { UploadApplicationDocumentUseCase } from '../../application/use-cases/application-document/upload-application-document.use-case';
import { ListApplicationDocumentsUseCase } from '../../application/use-cases/application-document/list-application-documents.use-case';
import { AcceptApplicationDocumentUseCase } from '../../application/use-cases/application-document/accept-application-document.use-case';
import { RejectApplicationDocumentUseCase } from '../../application/use-cases/application-document/reject-application-document.use-case';
import { RejectApplicationDocumentDto } from './dto/reject-application-document.dto';
import { UserRole } from '../../domain/value-objects/role.vo';
import { DomainException } from '../../common/exceptions/domain.exception';

@Controller()
@UseGuards(AuthGuard)
export class ApplicationDocumentController {
  constructor(
    private readonly uploadApplicationDocumentUseCase: UploadApplicationDocumentUseCase,
    private readonly listApplicationDocumentsUseCase: ListApplicationDocumentsUseCase,
    private readonly acceptApplicationDocumentUseCase: AcceptApplicationDocumentUseCase,
    private readonly rejectApplicationDocumentUseCase: RejectApplicationDocumentUseCase,
  ) {}

  @Post('internships/:id/documents')
  @Roles(UserRole.STUDENT)
  @UseGuards(RolesGuard, CsrfGuard)
  @UseInterceptors(FileInterceptor('file', pdfOrImageUploadOptions))
  async upload(
    @Param('id', new ParseUUIDPipe()) internshipId: string,
    @Body('documentTypeId', new ParseUUIDPipe()) documentTypeId: string,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!file) {
      throw new DomainException('VALIDATION_ERROR', 'File is required');
    }
    if (!documentTypeId) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'documentTypeId is required',
      );
    }

    return this.uploadApplicationDocumentUseCase.execute({
      userId: req.user!.id,
      internshipId,
      documentTypeId,
      file: {
        originalname: file.originalname,
        mimetype: file.mimetype,
        buffer: file.buffer,
      },
    });
  }

  @Get('internships/:id/documents')
  @Roles(UserRole.STUDENT, UserRole.ACADEMIC)
  @UseGuards(RolesGuard)
  async list(
    @Param('id', new ParseUUIDPipe()) internshipId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.listApplicationDocumentsUseCase.execute({
      internshipId,
      currentUserId: req.user!.id,
      currentUserRole: req.user!.role,
      currentUserDepartmentId: req.user!.departmentId,
    });
  }

  @Post('application-documents/:documentId/accept')
  @Roles(UserRole.ACADEMIC)
  @UseGuards(RolesGuard, CsrfGuard)
  async accept(
    @Param('documentId', new ParseUUIDPipe()) documentId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const departmentId = req.user!.departmentId;
    if (!departmentId) {
      throw new DomainException(
        'FORBIDDEN',
        'Academic must have a department',
      );
    }

    await this.acceptApplicationDocumentUseCase.execute({
      documentId,
      academicId: req.user!.id,
      academicDepartmentId: departmentId,
    });
    return { message: 'Document accepted' };
  }

  @Post('application-documents/:documentId/reject')
  @Roles(UserRole.ACADEMIC)
  @UseGuards(RolesGuard, CsrfGuard)
  async reject(
    @Param('documentId', new ParseUUIDPipe()) documentId: string,
    @Body() dto: RejectApplicationDocumentDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const departmentId = req.user!.departmentId;
    if (!departmentId) {
      throw new DomainException(
        'FORBIDDEN',
        'Academic must have a department',
      );
    }

    await this.rejectApplicationDocumentUseCase.execute({
      documentId,
      academicId: req.user!.id,
      academicDepartmentId: departmentId,
      reason: dto.reason,
    });
    return { message: 'Document rejected' };
  }
}
