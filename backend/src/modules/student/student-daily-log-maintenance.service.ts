import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import * as path from 'path';
import { Repository } from 'typeorm';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { assertMimeType } from '../../common/files/validate-upload';
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { CreateDailyLogDto, UpdateDailyLogDto } from './dto/student.dto';

@Injectable()
export class StudentDailyLogMaintenanceService {
  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internshipRepo: Repository<InternshipEntity>,
    @InjectRepository(DailyLogEntity)
    private readonly dailyLogRepo: Repository<DailyLogEntity>,
    private readonly fileStorage: IFileStorage,
  ) {}

  async createDailyLog(
    internshipId: string,
    studentId: string,
    dto: CreateDailyLogDto,
    file?: Express.Multer.File,
  ) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
    });
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      internship.status !== InternshipStatus.ONGOING &&
      internship.status !== InternshipStatus.REVISION_REQUESTED
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Günlük kayıtlar yalnızca staj devam ederken veya revizyonda girilebilir',
        409,
      );
    }

    const logDate = new Date(dto.date);
    logDate.setUTCHours(0, 0, 0, 0);

    const s = new Date(internship.startDate);
    s.setUTCHours(0, 0, 0, 0);
    const e = new Date(internship.endDate);
    e.setUTCHours(0, 0, 0, 0);

    if (logDate < s || logDate > e) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Kayıt tarihi staj tarih aralığında olmalıdır',
        400,
      );
    }

    // Reject weekend dates
    const dayOfWeek = logDate.getUTCDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Hafta sonu günlerine staj günlüğü girilemez',
        400,
      );
    }

    const existing = await this.dailyLogRepo.findOne({
      where: { internshipId, logDate },
    });
    if (existing) {
      throw new DomainException('CONFLICT', 'Bu tarih için zaten kayıt girilmiş', 409);
    }

    let attachmentStorageKey: string | null = null;
    if (file) {
      assertMimeType(file, ['application/pdf', 'image/jpeg', 'image/png']);
      const ext = path.extname(file.originalname).slice(1).toLowerCase();
      const filename = `${randomUUID()}.${ext}`;
      attachmentStorageKey = await this.fileStorage.save(
        file.buffer,
        'daily-logs',
        filename,
      );
    }

    const log = this.dailyLogRepo.create({
      internshipId,
      logDate,
      department: dto.department || null,
      content: dto.content,
      attachmentStorageKey,
      revisionFlagged: false,
      revisionRequested: false,
    });

    const saved = await this.dailyLogRepo.save(log);
    return {
      id: saved.id,
      internshipId: saved.internshipId,
      date: new Date(saved.logDate).toISOString().slice(0, 10),
      department: saved.department,
      content: saved.content,
      attachmentStorageKey: saved.attachmentStorageKey,
    };
  }

  async updateDailyLog(
    logId: string,
    studentId: string,
    dto: UpdateDailyLogDto,
    file?: Express.Multer.File,
  ) {
    const log = await this.dailyLogRepo.findOne({
      where: { id: logId },
      relations: { internship: true },
    });
    if (!log) throw new DomainException('NOT_FOUND', 'Kayıt bulunamadı', 404);
    if (log.internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (
      log.internship.status !== InternshipStatus.ONGOING &&
      !log.revisionFlagged &&
      !log.revisionRequested
    ) {
      throw new DomainException(
        'INVALID_STATE',
        'Bu kayıt şu anki aşamada düzenlenemez',
        409,
      );
    }

    if (dto.content) log.content = dto.content;
    if (dto.department !== undefined) log.department = dto.department;

    if (file) {
      assertMimeType(file, ['application/pdf', 'image/jpeg', 'image/png']);
      const ext = path.extname(file.originalname).slice(1).toLowerCase();
      const filename = `${randomUUID()}.${ext}`;
      log.attachmentStorageKey = await this.fileStorage.save(
        file.buffer,
        'daily-logs',
        filename,
      );
    }

    // If it was revision flagged, editing un-flags it
    if (log.revisionFlagged || log.revisionRequested) {
      log.revisionFlagged = false;
      log.revisionRequested = false;
    }

    const saved = await this.dailyLogRepo.save(log);
    return {
      id: saved.id,
      date: new Date(saved.logDate).toISOString().slice(0, 10),
      department: saved.department,
      content: saved.content,
      attachmentStorageKey: saved.attachmentStorageKey,
    };
  }

  async deleteDailyLog(logId: string, studentId: string) {
    const log = await this.dailyLogRepo.findOne({
      where: { id: logId },
      relations: { internship: true },
    });
    if (!log) throw new DomainException('NOT_FOUND', 'Kayıt bulunamadı', 404);
    if (log.internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }

    if (log.internship.status !== InternshipStatus.ONGOING) {
      throw new DomainException(
        'INVALID_STATE',
        'Yalnızca aktif staj esnasında kayıt silinebilir',
        409,
      );
    }

    if (log.attachmentStorageKey) {
      try {
        await this.fileStorage.delete(log.attachmentStorageKey);
      } catch {
        // ignore storage deletion failure
      }
    }

    await this.dailyLogRepo.delete({ id: log.id });
    return { success: true };
  }
}
