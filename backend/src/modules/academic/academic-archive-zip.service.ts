import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import archiver from 'archiver';
import { Repository } from 'typeorm';

import { IAcademicRepository } from '../../application/ports/academic.repository.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity';
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { AcademicArchiveExcelService } from './academic-archive-excel.service';
import { safeDate } from './academic-formatters';

@Injectable()
export class AcademicArchiveZipService {
  private readonly logger = new Logger('AcademicService');

  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internshipRepository: Repository<InternshipEntity>,
    @InjectRepository(ApplicationDocumentEntity)
    private readonly documentRepository: Repository<ApplicationDocumentEntity>,
    @InjectRepository(EmployerEvaluationEntity)
    private readonly evaluationRepository: Repository<EmployerEvaluationEntity>,
    private readonly academicRepository: IAcademicRepository,
    private readonly fileStorage: IFileStorage,
    private readonly academicArchiveExcelService: AcademicArchiveExcelService,
  ) {}

  async exportInternshipZip(
    id: string,
    departmentId: string,
  ): Promise<{ stream: NodeJS.ReadableStream; filename: string }> {
    const internship = await this.internshipRepository.findOne({
      where: { id },
      relations: { student: true, company: true },
    });
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records', 403);
    }

    const archive = archiver('zip', { zlib: { level: 9 } });

    // 1. Add Summary Info TXT
    const summaryText = [
      `STAJ ARŞİV DOSYASI`,
      `===================`,
      `Öğrenci: ${internship.student.firstName} ${internship.student.lastName} (${internship.student.studentNumber || '—'})`,
      `Kurum: ${internship.company.name}`,
      `Tarih: ${safeDate(internship.startDate)} - ${safeDate(internship.endDate)}`,
      `Durum: ${internship.status}`,
      `Kesinleştirilme: ${internship.academicFinalizedAt ? internship.academicFinalizedAt.toISOString() : '—'}`,
      `Komisyon Notu: ${internship.academicNote || '—'}`,
    ].join('\n');
    archive.append(summaryText, { name: 'ozet.txt' });

    // 2. Fetch Application Documents and append to zip
    const docs = await this.documentRepository.find({
      where: { internshipId: id },
      relations: { documentType: true },
    });

    for (const doc of docs) {
      try {
        if (doc.filePath) {
          const fileBuf = await this.fileStorage.get(doc.filePath);
          if (fileBuf) {
            const ext = doc.filePath.split('.').pop() || 'pdf';
            const cleanName = (doc.documentType?.name || 'belge').replace(/[^a-zA-Z0-9_-]/g, '_');
            archive.append(fileBuf, { name: `belgeler/${cleanName}.${ext}` });
          }
        }
      } catch (err) {
        this.logger.warn(`Could not add doc ${doc.id} to archive zip: ${err}`);
      }
    }

    // 3. Add Sicil Fişi Scan if exists
    const evaluation = await this.evaluationRepository.findOne({ where: { internshipId: id } });
    if (evaluation?.scannedSicilFisiPath) {
      try {
        const sicilBuf = await this.fileStorage.get(evaluation.scannedSicilFisiPath);
        if (sicilBuf) {
          archive.append(sicilBuf, { name: 'sicil_fisi.pdf' });
        }
      } catch (err) {
        this.logger.warn(`Could not add sicil fisi to archive zip: ${err}`);
      }
    }

    void archive.finalize();

    const studentSafe = `${internship.student.studentNumber || 'ogrenci'}_${internship.student.firstName}_${internship.student.lastName}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    return {
      stream: archive,
      filename: `staj-arsiv-${studentSafe}.zip`,
    };
  }

  async exportArchiveBulkZip(
    departmentId: string,
    params: { search?: string; result?: string; termId?: string },
  ): Promise<{ stream: NodeJS.ReadableStream; filename: string }> {
    const archive = archiver('zip', { zlib: { level: 6 } });

    // 1. Generate the Excel summary and add it to the root of the zip
    const { buffer: excelBuffer } = await this.academicArchiveExcelService.exportArchiveExcel(
      departmentId,
      params,
    );
    archive.append(excelBuffer, { name: 'staj-arsivi-ozet.xlsx' });

    // 2. Fetch top 50 internships to bundle documents
    const result = await this.academicRepository.findArchive(departmentId, {
      ...params,
      page: 1,
      limit: 50,
    });

    for (const item of result.items) {
      const folderName = `${item.studentNumber || 'ogrenci'}_${item.studentName}`.replace(/[^a-zA-Z0-9_-]/g, '_');
      const txt = `Öğrenci: ${item.studentName} (${item.studentNumber})\nFirma: ${item.companyName}\nStaj: ${item.startDate} - ${item.endDate}\nSonuç: ${item.result}\nNot: ${item.academicNote || ''}`;
      archive.append(txt, { name: `${folderName}/bilgi.txt` });

      try {
        const docs = await this.documentRepository.find({
          where: { internshipId: item.id },
          relations: { documentType: true },
        });
        for (const doc of docs) {
          if (doc.filePath) {
            const buf = await this.fileStorage.get(doc.filePath);
            if (buf) {
              const cleanName = (doc.documentType?.name || 'belge').replace(/[^a-zA-Z0-9_-]/g, '_');
              archive.append(buf, { name: `${folderName}/${cleanName}.pdf` });
            }
          }
        }
      } catch {
        // Continue if any document fails
      }
    }

    void archive.finalize();
    const dateStr = safeDate(new Date()).replace(/-/g, '');
    return {
      stream: archive,
      filename: `toplu-staj-arsivi-${dateStr}.zip`,
    };
  }
}
