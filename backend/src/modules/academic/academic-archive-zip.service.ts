import { Injectable, Optional } from '@nestjs/common';

import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { IZipArchiveFactory } from '../../application/ports/zip-archive-factory.port';
import { IAcademicArchiveZipQueryRepository } from '../../application/ports/academic-archive-zip-query-repository.port';
import { IAcademicRepository } from '../../application/ports/academic.repository.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { AcademicArchiveExcelService } from './academic-archive-excel.service';
import { safeDate } from './academic-formatters';

@Injectable()
export class AcademicArchiveZipService {
  constructor(
    private readonly archiveQueryRepository: IAcademicArchiveZipQueryRepository,
    private readonly academicRepository: IAcademicRepository,
    private readonly fileStorage: IFileStorage,
    private readonly academicArchiveExcelService: AcademicArchiveExcelService,
    private readonly zipArchiveFactory: IZipArchiveFactory,
    @Optional() private readonly logger?: IApplicationLogger,
  ) {}

  async exportInternshipZip(
    id: string,
    departmentId: string,
  ): Promise<{ stream: NodeJS.ReadableStream; filename: string }> {
    const internship = await this.archiveQueryRepository.findInternshipWithStudentAndCompany(id);
    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Staj bulunamadı');
    }
    if (internship.departmentId !== departmentId) {
      throw new DomainException('FORBIDDEN', 'Access denied to other department records');
    }

    const archive = this.zipArchiveFactory.create(9);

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
    archive.append(summaryText, 'ozet.txt');

    const docs = await this.archiveQueryRepository.findDocuments(id);

    for (const doc of docs) {
      try {
        if (doc.filePath) {
          const fileBuf = await this.fileStorage.get(doc.filePath);
          if (fileBuf) {
            const ext = doc.filePath.split('.').pop() || 'pdf';
            const cleanName = (doc.documentType?.name || 'belge').replace(/[^a-zA-Z0-9_-]/g, '_');
            archive.append(fileBuf, `belgeler/${cleanName}.${ext}`);
          }
        }
      } catch (err) {
        this.logger?.warn(
          AcademicArchiveZipService.name,
          `Could not add document ${doc.id} to archive zip`,
          { documentId: doc.id, error: err instanceof Error ? err.message : String(err) },
        );
      }
    }

    const evaluation = await this.archiveQueryRepository.findEvaluation(id);
    if (evaluation?.scannedSicilFisiPath) {
      try {
        const sicilBuf = await this.fileStorage.get(evaluation.scannedSicilFisiPath);
        if (sicilBuf) {
          archive.append(sicilBuf, 'sicil_fisi.pdf');
        }
      } catch (err) {
        this.logger?.warn(
          AcademicArchiveZipService.name,
          'Could not add sicil fisi scan to archive zip',
          { internshipId: id, error: err instanceof Error ? err.message : String(err) },
        );
      }
    }

    archive.finalize();

    const studentSafe = `${internship.student.studentNumber || 'ogrenci'}_${internship.student.firstName}_${internship.student.lastName}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    return {
      stream: archive.stream,
      filename: `staj-arsiv-${studentSafe}.zip`,
    };
  }

  async exportArchiveBulkZip(
    departmentId: string,
    params: { search?: string; result?: string; termId?: string },
  ): Promise<{ stream: NodeJS.ReadableStream; filename: string }> {
    const archive = this.zipArchiveFactory.create(6);

    const { buffer: excelBuffer } = await this.academicArchiveExcelService.exportArchiveExcel(
      departmentId,
      params,
    );
    archive.append(excelBuffer, 'staj-arsivi-ozet.xlsx');

    const result = await this.academicRepository.findArchive(departmentId, {
      ...params,
      page: 1,
      limit: 50,
    });

    for (const item of result.items) {
      const folderName = `${item.studentNumber || 'ogrenci'}_${item.studentName}`.replace(/[^a-zA-Z0-9_-]/g, '_');
      const txt = `Öğrenci: ${item.studentName} (${item.studentNumber})\nFirma: ${item.companyName}\nStaj: ${item.startDate} - ${item.endDate}\nSonuç: ${item.result}\nNot: ${item.academicNote || ''}`;
      archive.append(txt, `${folderName}/bilgi.txt`);

      try {
        const docs = await this.archiveQueryRepository.findDocuments(item.id);
        for (const doc of docs) {
          if (doc.filePath) {
            const buf = await this.fileStorage.get(doc.filePath);
            if (buf) {
              const cleanName = (doc.documentType?.name || 'belge').replace(/[^a-zA-Z0-9_-]/g, '_');
              archive.append(buf, `${folderName}/${cleanName}.pdf`);
            }
          }
        }
      } catch (err) {
        this.logger?.warn(
          AcademicArchiveZipService.name,
          `Could not bundle archive documents for internship ${item.id}`,
          { internshipId: item.id, error: err instanceof Error ? err.message : String(err) },
        );
      }
    }

    archive.finalize();
    const dateStr = safeDate(new Date()).replace(/-/g, '');
    return {
      stream: archive.stream,
      filename: `toplu-staj-arsivi-${dateStr}.zip`,
    };
  }
}
