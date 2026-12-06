import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IAcademicApplicationQueryRepository } from '../../application/ports/academic-application-query-repository.port';
import { ApplicationDocumentEntity } from '../database/entities/application-document.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../database/entities/internship-status-history.entity';

@Injectable()
export class TypeOrmAcademicApplicationQueryRepository implements IAcademicApplicationQueryRepository {
  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(ApplicationDocumentEntity)
    private readonly documents: Repository<ApplicationDocumentEntity>,
    @InjectRepository(InternshipStatusHistoryEntity)
    private readonly history: Repository<InternshipStatusHistoryEntity>,
  ) {}

  findInternshipWithDetails(id: string) {
    return this.internships.findOne({
      where: { id },
      relations: { student: true, company: true, department: true },
    });
  }

  findDocuments(internshipId: string) {
    return this.documents.find({
      where: { internshipId },
      relations: { documentType: true },
      order: { uploadedAt: 'DESC' },
    });
  }

  findStatusHistory(internshipId: string) {
    return this.history.find({
      where: { internshipId },
      order: { changedAt: 'ASC' },
    });
  }
}
