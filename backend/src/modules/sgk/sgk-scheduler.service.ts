import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ActivateDueInternshipsUseCase } from '../../application/use-cases/sgk/activate-due-internships.use-case';

import { INSTITUTIONAL_TIMEZONE } from '../../domain/policies/internship-date-range';

@Injectable()
export class SgkSchedulerService {
  private readonly logger = new Logger(SgkSchedulerService.name);

  constructor(
    private readonly activateDueInternshipsUseCase: ActivateDueInternshipsUseCase,
  ) {}

  @Cron(CronExpression.EVERY_HOUR, { timeZone: INSTITUTIONAL_TIMEZONE })
  async activateDueInternships(): Promise<void> {
    try {
      const activatedIds = await this.activateDueInternshipsUseCase.execute();
      if (activatedIds.length > 0) {
        this.logger.log(
          `Auto-started ${activatedIds.length} due internship(s): ${activatedIds.join(', ')}`,
        );
      }
    } catch (error) {
      this.logger.error(
        'Failed to activate due internships on schedule',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
