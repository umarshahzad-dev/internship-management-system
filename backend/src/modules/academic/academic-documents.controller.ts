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
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { documentUploadOptions } from '../../common/files/upload-options';
import { safeDownloadMimeType } from '../../common/files/validate-upload';
import { Response } from 'express';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { DomainException } from '../../common/exceptions/domain.exception';
import { AcademicDocumentTypesService } from './academic-document-types.service';
import { AcademicResourcesService } from './academic-resources.service';
import { CreateAcademicDocumentTypeDto } from './dto/create-document-type.dto';
import { UpdateAcademicDocumentTypeDto } from './dto/update-document-type.dto';
import { UploadAcademicResourceDto } from './dto/upload-resource.dto';
import { getAcademicDepartmentId } from './academic-request-context';

@Controller('academic')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ACADEMIC)
export class AcademicDocumentsController {
  constructor(
    private readonly academicDocumentTypesService: AcademicDocumentTypesService,
    private readonly academicResourcesService: AcademicResourcesService,
  ) {}

  @Get('document-types')
  async listDocumentTypes(@Req() req: AuthenticatedRequest) {
    const departmentId = getAcademicDepartmentId(req);
    return this.academicDocumentTypesService.listDocumentTypes(departmentId);
  }

  @Post('document-types')
  @UseGuards(CsrfGuard)
  async createDocumentType(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateAcademicDocumentTypeDto,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    return this.academicDocumentTypesService.createDocumentType(departmentId, dto);
  }

  @Patch('document-types/:id')
  @UseGuards(CsrfGuard)
  async updateDocumentType(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAcademicDocumentTypeDto,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    return this.academicDocumentTypesService.updateDocumentType(id, departmentId, dto);
  }

  @Delete('document-types/:id')
  @UseGuards(CsrfGuard)
  async deleteDocumentType(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    await this.academicDocumentTypesService.deleteDocumentType(id, departmentId);
    return { success: true, message: 'Belge türü silindi' };
  }

  @Get('resources')
  async listResources(@Req() req: AuthenticatedRequest) {
    const departmentId = getAcademicDepartmentId(req);
    return this.academicResourcesService.listResources(departmentId);
  }

  @Post('resources')
  @UseGuards(CsrfGuard)
  @UseInterceptors(FileInterceptor('file', documentUploadOptions))
  async uploadResource(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UploadAcademicResourceDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    if (!dto.title || dto.title.trim().length < 2) {
      throw new DomainException('VALIDATION_ERROR', 'Başlık en az 2 karakter olmalıdır');
    }
    return this.academicResourcesService.uploadResource(
      departmentId,
      req.user!.id,
      dto.title,
      dto.description ?? '',
      file,
    );
  }

  @Delete('resources/:id')
  @UseGuards(CsrfGuard)
  async deleteResource(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    await this.academicResourcesService.deleteResource(id, departmentId);
    return { success: true, message: 'Kaynak başarıyla silindi' };
  }

  @Get('resources/:id/download')
  async downloadResource(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const departmentId = getAcademicDepartmentId(req);
    const { buffer, mimeType, filename } =
      await this.academicResourcesService.downloadResource(id, departmentId);

    res.set({
      'Content-Type': safeDownloadMimeType(mimeType),
      'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
      'Content-Length': buffer.length,
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(buffer);
  }
}
