import { Injectable } from '@nestjs/common';
import { CreateDailyLogUseCase } from '../../application/use-cases/daily-log/create-daily-log.use-case';
import { DeleteDailyLogUseCase } from '../../application/use-cases/daily-log/delete-daily-log.use-case';
import { UpdateDailyLogUseCase } from '../../application/use-cases/daily-log/update-daily-log.use-case';
import { CreateDailyLogDto, UpdateDailyLogDto } from './dto/student.dto';

@Injectable()
export class StudentDailyLogMaintenanceService {
  constructor(
    private readonly createDailyLogUseCase: CreateDailyLogUseCase,
    private readonly updateDailyLogUseCase: UpdateDailyLogUseCase,
    private readonly deleteDailyLogUseCase: DeleteDailyLogUseCase,
  ) {}

  async createDailyLog(
    internshipId: string,
    studentId: string,
    dto: CreateDailyLogDto,
    file?: Express.Multer.File,
  ) {
    const saved = await this.createDailyLogUseCase.execute({
      internshipId,
      currentUserId: studentId,
      logDate: new Date(dto.date),
      content: dto.content,
      department: dto.department || null,
      attachment: file ?? null,
      rejectWeekends: true,
    });

    return {
      id: saved.id,
      internshipId: saved.internshipId,
      date: saved.logDate,
      department: saved.department ?? null,
      content: saved.content,
      attachmentStorageKey: saved.attachmentStorageKey ?? null,
    };
  }

  async updateDailyLog(
    logId: string,
    studentId: string,
    dto: UpdateDailyLogDto,
    file?: Express.Multer.File,
  ) {
    const saved = await this.updateDailyLogUseCase.execute({
      logId,
      currentUserId: studentId,
      content: dto.content,
      department: dto.department,
      attachment: file ?? null,
      clearRevisionFlagsOnEdit: true,
    });

    return {
      id: saved.id,
      date: saved.logDate,
      department: saved.department ?? null,
      content: saved.content,
      attachmentStorageKey: saved.attachmentStorageKey ?? null,
    };
  }

  async deleteDailyLog(logId: string, studentId: string) {
    await this.deleteDailyLogUseCase.execute({
      logId,
      currentUserId: studentId,
    });
    return { success: true };
  }
}
