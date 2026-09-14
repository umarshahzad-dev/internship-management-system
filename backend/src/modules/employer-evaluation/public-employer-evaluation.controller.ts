import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import * as path from 'path';
import { Throttle } from '@nestjs/throttler';
import { ValidateEmployerTokenUseCase } from '../../application/use-cases/employer-evaluation/validate-employer-token.use-case';
import { SubmitDigitalEvaluationUseCase } from '../../application/use-cases/employer-evaluation/submit-digital-evaluation.use-case';
import { SubmitDigitalEvaluationDto } from './dto/submit-digital-evaluation.dto';
import { DomainException } from '../../common/exceptions/domain.exception';
import { GetEmployerEvaluationDailyLogsUseCase } from '../../application/use-cases/employer-evaluation/get-employer-evaluation-daily-logs.use-case';
import { Public } from '../../common/decorators/public.decorator';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { IDailyLogRepository } from '../../application/ports/daily-log.repository.port';

@Public()
@Controller('employer-evaluation')
export class PublicEmployerEvaluationController {
  constructor(
    private readonly validateEmployerTokenUseCase: ValidateEmployerTokenUseCase,
    private readonly submitDigitalEvaluationUseCase: SubmitDigitalEvaluationUseCase,
    private readonly getEmployerEvaluationDailyLogsUseCase: GetEmployerEvaluationDailyLogsUseCase,
    private readonly dailyLogRepository: IDailyLogRepository,
    private readonly fileStorage: IFileStorage,
  ) {}

  @Get('validate')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async validate(@Query('token') token: string) {
    if (!token) {
      throw new DomainException('VALIDATION_ERROR', 'Token is required', 400);
    }
    return this.validateEmployerTokenUseCase.execute({ plainToken: token });
  }

  @Get('daily-logs')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async dailyLogs(@Query('token') token: string) {
    if (!token) {
      throw new DomainException('VALIDATION_ERROR', 'Token is required', 400);
    }
    return this.getEmployerEvaluationDailyLogsUseCase.execute(token);
  }

  @Get('daily-logs/:id/attachment')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async downloadAttachment(
    @Param('id', new ParseUUIDPipe()) logId: string,
    @Query('token') token: string,
    @Res() res: Response,
  ) {
    if (!token) {
      throw new DomainException('VALIDATION_ERROR', 'Token is required', 400);
    }
    const tokenContext = await this.validateEmployerTokenUseCase.execute({
      plainToken: token,
    });
    const log = await this.dailyLogRepository.findById(logId);
    if (!log || log.internshipId !== tokenContext.internshipId || !log.attachmentStorageKey) {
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

  @Post('submit')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async submit(@Body() dto: SubmitDigitalEvaluationDto) {
    return this.submitDigitalEvaluationUseCase.execute({
      plainToken: dto.token,
      employerName: dto.employerName,
      grades: dto.grades,
      comments: dto.comments ?? null,
    });
  }
}
