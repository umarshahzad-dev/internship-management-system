import { DailyLog } from '../../domain/entities/daily-log.entity';
import { DailyLogEntity } from '../database/entities/daily-log.entity';

export class DailyLogMapper {
  static toDomain(entity: DailyLogEntity): DailyLog {
    return new DailyLog(
      entity.id,
      entity.internshipId,
      new Date(entity.logDate),
      entity.content,
      entity.createdAt,
      entity.updatedAt,
      entity.revisionRequested ?? false,
      entity.department ?? null,
      entity.attachmentStorageKey ?? null,
      entity.revisionFlagged ?? false,
      entity.revisionNote ?? null,
    );
  }

  static toPersistence(domain: DailyLog): DailyLogEntity {
    const entity = new DailyLogEntity();
    entity.id = domain.id;
    entity.internshipId = domain.internshipId;
    entity.logDate = domain.logDate;
    entity.content = domain.content;
    entity.department = domain.department;
    entity.attachmentStorageKey = domain.attachmentStorageKey;
    entity.revisionFlagged = domain.revisionFlagged;
    entity.revisionNote = domain.revisionNote;
    entity.revisionRequested = domain.revisionRequested ?? false;
    entity.createdAt = domain.createdAt;
    entity.updatedAt = domain.updatedAt;
    return entity;
  }
}
