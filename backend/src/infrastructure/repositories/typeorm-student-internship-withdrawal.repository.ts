import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { DataSource, Repository } from 'typeorm';
import { IStudentInternshipWithdrawalRepository, StudentInternshipWithdrawalHistory, StudentInternshipWithdrawalRecord } from '../../application/ports/student-internship-withdrawal-repository.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';

@Injectable()
export class TypeOrmStudentInternshipWithdrawalRepository implements IStudentInternshipWithdrawalRepository {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
  ) {}

  findInternship(id: string) {
    return this.internships.findOne({ where: { id } });
  }

  async saveWithdrawal(
    internship: StudentInternshipWithdrawalRecord,
    history: StudentInternshipWithdrawalHistory,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      internship.status = InternshipStatus.CANCELLED;
      internship.locked = true;
      await manager.save(InternshipEntity, internship as InternshipEntity);

      const historyEntity = manager.create(InternshipStatusHistoryEntity, {
        id: randomUUID(),
        ...history,
      });
      await manager.save(InternshipStatusHistoryEntity, historyEntity);
    });
  }
}
