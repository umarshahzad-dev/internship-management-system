import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import * as path from 'path';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { CreateDailyLogUseCase } from '../../application/use-cases/daily-log/create-daily-log.use-case';
import { ListDailyLogsUseCase } from '../../application/use-cases/daily-log/list-daily-logs.use-case';
import { UpdateDailyLogUseCase } from '../../application/use-cases/daily-log/update-daily-log.use-case';
import { GenerateStajDefteriUseCase } from '../../application/use-cases/daily-log/generate-staj-defteri.use-case';
import { CreateDailyLogDto } from './dto/create-daily-log.dto';
import { UpdateDailyLogDto } from './dto/update-daily-log.dto';
import { UserRole } from '../../domain/value-objects/role.vo';
import { DomainException } from '../../common/exceptions/domain.exception';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { IDailyLogRepository } from '../../application/ports/daily-log.repository.port';

@Controller()
@UseGuards(AuthGuard)
export class DailyLogController {
  constructor(
    private readonly createDailyLogUseCase: CreateDailyLogUseCase,
    private readonly listDailyLogsUseCase: ListDailyLogsUseCase,
    private readonly updateDailyLogUseCase: UpdateDailyLogUseCase,
    private readonly generateStajDefteriUseCase: GenerateStajDefteriUseCase,
    private readonly dailyLogRepository: IDailyLogRepository,
    private readonly fileStorage: IFileStorage,
  ) {}

  @Post('internships/:id/daily-logs')
  @Roles(UserRole.STUDENT)
  @UseGuards(RolesGuard, CsrfGuard)
  async create(
    @Param('id', new ParseUUIDPipe()) internshipId: string,
    @Body() dto: CreateDailyLogDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.createDailyLogUseCase.execute({
      internshipId,
      logDate: new Date(dto.logDate),
      content: dto.content,
      currentUserId: req.user!.id,
    });
  }

  @Get('internships/:id/daily-logs')
  @Roles(UserRole.STUDENT, UserRole.ACADEMIC)
  @UseGuards(RolesGuard)
  async list(
    @Param('id', new ParseUUIDPipe()) internshipId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.listDailyLogsUseCase.execute({
      internshipId,
      currentUserId: req.user!.id,
      currentUserRole: req.user!.role,
      currentUserDepartmentId: req.user!.departmentId,
    });
  }

  @Patch('daily-logs/:id')
  @Roles(UserRole.STUDENT)
  @UseGuards(RolesGuard, CsrfGuard)
  async update(
    @Param('id', new ParseUUIDPipe()) logId: string,
    @Body() dto: UpdateDailyLogDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.updateDailyLogUseCase.execute({
      logId,
      logDate: dto.logDate ? new Date(dto.logDate) : undefined,
      content: dto.content,
      currentUserId: req.user!.id,
    });
  }

  @Get('daily-logs/:id/attachment')
  @Roles(UserRole.STUDENT, UserRole.ACADEMIC, UserRole.ADMINISTRATIVE, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async downloadAttachment(
    @Param('id', new ParseUUIDPipe()) logId: string,
    @Res() res: Response,
  ) {
    const log = await this.dailyLogRepository.findById(logId);
    if (!log || !log.attachmentStorageKey) {
      throw new DomainException('NOT_FOUND', 'Ek dosya bulunamadı', 404);
    }
    const buffer = await this.fileStorage.get(log.attachmentStorageKey);
    const ext = path.extname(log.attachmentStorageKey).toLowerCase();
    const mimeTypes: Record<string, string> = {
      '.pdf': 'application/pdf',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    };
    const contentType = mimeTypes[ext] || 'application/octet-stream';
    const filename = `gunluk_ek_${log.logDate.toISOString().slice(0, 10)}${ext || '.pdf'}`;
    res.set({
      'Content-Type': contentType,
      'Content-Disposition': `inline; filename="${encodeURIComponent(filename)}"`,
      'Content-Length': buffer.length.toString(),
    });
    res.send(buffer);
  }

  @Get('internships/:id/staj-defteri')
  @Roles(UserRole.STUDENT, UserRole.ACADEMIC)
  @UseGuards(RolesGuard)
  async generateDefter(
    @Param('id', new ParseUUIDPipe()) internshipId: string,
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
  ) {
    const pdfBuffer = await this.generateStajDefteriUseCase.execute(
      internshipId,
      req.user!.id,
      req.user!.role,
    );
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="staj_defteri.pdf"',
      'Content-Length': pdfBuffer.length,
    });
    res.end(pdfBuffer);
  }
}
