import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { ValidateEmployerTokenUseCase } from '../../application/use-cases/employer-evaluation/validate-employer-token.use-case';
import { SubmitDigitalEvaluationUseCase } from '../../application/use-cases/employer-evaluation/submit-digital-evaluation.use-case';
import { SubmitDigitalEvaluationDto } from './dto/submit-digital-evaluation.dto';
import { DomainException } from '../../common/exceptions/domain.exception';
import { GetEmployerEvaluationDailyLogsUseCase } from '../../application/use-cases/employer-evaluation/get-employer-evaluation-daily-logs.use-case';
import { DownloadEmployerEvaluationDailyLogAttachmentUseCase } from '../../application/use-cases/employer-evaluation/download-employer-evaluation-daily-log-attachment.use-case';
import { Public } from '../../common/decorators/public.decorator';
import { buildDailyLogAttachmentHeaders } from '../../common/http/daily-log-attachment-response';

@Public()
@Controller('employer-evaluation')
export class PublicEmployerEvaluationController {
  constructor(
    private readonly validateEmployerTokenUseCase: ValidateEmployerTokenUseCase,
    private readonly submitDigitalEvaluationUseCase: SubmitDigitalEvaluationUseCase,
    private readonly getEmployerEvaluationDailyLogsUseCase: GetEmployerEvaluationDailyLogsUseCase,
    private readonly downloadEmployerEvaluationDailyLogAttachmentUseCase: DownloadEmployerEvaluationDailyLogAttachmentUseCase,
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
    const { storageKey, logDate, buffer } =
      await this.downloadEmployerEvaluationDailyLogAttachmentUseCase.execute({
        logId,
        plainToken: token,
      });
    res.set(buildDailyLogAttachmentHeaders(storageKey, logDate, buffer.length));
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
