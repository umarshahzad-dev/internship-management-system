import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DailyLog } from '../../domain/entities/daily-log.entity';
import { IDailyLogRepository } from '../../application/ports/daily-log.repository.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';
import { DailyLogMapper } from '../mappers/daily-log.mapper';

@Injectable()
export class DailyLogRepository extends IDailyLogRepository {
  constructor(
    @InjectRepository(DailyLogEntity)
    private readonly dailyLogRepository: Repository<DailyLogEntity>,
    @Optional()
    @InjectRepository(InternshipStatusHistoryEntity)
    private readonly historyRepository?: Repository<InternshipStatusHistoryEntity>,
  ) {
    super();
  }

  async findById(id: string): Promise<DailyLog | null> {
    const entity = await this.dailyLogRepository.findOne({ where: { id } });
    return entity ? DailyLogMapper.toDomain(entity) : null;
  }

  async findByInternship(internshipId: string): Promise<DailyLog[]> {
    const entities = await this.dailyLogRepository.find({
      where: { internshipId },
      order: { logDate: 'ASC' },
    });
    return entities.map(DailyLogMapper.toDomain);
  }

  async create(log: DailyLog): Promise<DailyLog> {
    const entity = DailyLogMapper.toPersistence(log);
    const saved = await this.dailyLogRepository.save(entity);
    return DailyLogMapper.toDomain(saved);
  }

  async update(log: DailyLog): Promise<DailyLog> {
    const entity = DailyLogMapper.toPersistence(log);
    await this.dailyLogRepository.update(
      { id: log.id },
      {
        internshipId: entity.internshipId,
        logDate: entity.logDate,
        department: entity.department,
        content: entity.content,
        attachmentStorageKey: entity.attachmentStorageKey,
        revisionFlagged: entity.revisionFlagged,
        revisionNote: entity.revisionNote,
        revisionRequested: entity.revisionRequested,
        createdAt: entity.createdAt,
        updatedAt: entity.updatedAt,
      },
    );
    const updated = await this.dailyLogRepository.findOne({
      where: { id: log.id },
    });
    return updated ? DailyLogMapper.toDomain(updated) : log;
  }

  async delete(id: string): Promise<void> {
    await this.dailyLogRepository.delete({ id });
  }

  async isInLogbookRevision(internshipId: string): Promise<boolean> {
    if (!this.historyRepository) {
      return false;
    }
    const latest = await this.historyRepository.findOne({
      where: { internshipId },
      order: { changedAt: 'DESC' },
    });
    if (
      latest &&
      latest.toStatus === InternshipStatus.ONGOING &&
      (latest.fromStatus === InternshipStatus.PENDING_EVALUATION ||
        latest.fromStatus === InternshipStatus.EVALUATION)
    ) {
      return true;
    }

    const flagged = await this.dailyLogRepository.findOne({
      where: [
        { internshipId, revisionFlagged: true },
        { internshipId, revisionRequested: true },
      ],
    });
    return Boolean(flagged);
  }

  async isRevisionFlagged(logId: string): Promise<boolean> {
    const entity = await this.dailyLogRepository.findOne({ where: { id: logId } });
    return Boolean(entity && (entity.revisionFlagged || entity.revisionRequested));
  }
}
