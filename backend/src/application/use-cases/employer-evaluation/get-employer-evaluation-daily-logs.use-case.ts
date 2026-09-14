import { Injectable } from '@nestjs/common';
import { IDailyLogRepository } from '../../ports/daily-log.repository.port';
import { ValidateEmployerTokenUseCase } from './validate-employer-token.use-case';

export interface EmployerDailyLogItem {
  id?: string;
  logDate: string;
  content: string;
  department?: string | null;
  attachmentUrl?: string | null;
}

@Injectable()
export class GetEmployerEvaluationDailyLogsUseCase {
  constructor(
    private readonly validateEmployerTokenUseCase: ValidateEmployerTokenUseCase,
    private readonly dailyLogRepository: IDailyLogRepository,
  ) {}

  async execute(plainToken: string): Promise<EmployerDailyLogItem[]> {
    const tokenContext = await this.validateEmployerTokenUseCase.execute({
      plainToken,
    });
    const logs = await this.dailyLogRepository.findByInternship(
      tokenContext.internshipId,
    );

    return logs.map((log) => {
      const item: EmployerDailyLogItem = {
        logDate: log.logDate.toISOString().slice(0, 10),
        content: log.content,
      };
      if (log.id) {
        item.id = log.id;
      }
      if (log.department) {
        item.department = log.department;
      }
      if (log.attachmentStorageKey) {
        item.attachmentUrl = `/employer-evaluation/daily-logs/${log.id}/attachment?token=${encodeURIComponent(plainToken)}`;
      }
      return item;
    });
  }
}
