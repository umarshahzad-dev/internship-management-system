import { Inject, Injectable } from '@nestjs/common';
import {
  AcademicDocumentTypeRecord,
  IAcademicDocumentTypeRepository,
} from '../../application/ports/academic-document-type-repository.port';
import { DocumentSource } from '../../domain/enums/document-source.enum';
import { DomainException } from '../../common/exceptions/domain.exception';
import { CreateAcademicDocumentTypeDto } from './dto/create-document-type.dto';
import { UpdateAcademicDocumentTypeDto } from './dto/update-document-type.dto';

@Injectable()
export class AcademicDocumentTypesService {
  constructor(
    @Inject(IAcademicDocumentTypeRepository)
    private readonly documentTypeRepository: IAcademicDocumentTypeRepository,
  ) {}

  async listDocumentTypes(departmentId: string): Promise<AcademicDocumentTypeRecord[]> {
    return this.documentTypeRepository.findByDepartment(departmentId);
  }

  async createDocumentType(
    departmentId: string,
    dto: CreateAcademicDocumentTypeDto,
  ): Promise<AcademicDocumentTypeRecord> {
    const docType = this.documentTypeRepository.create({
      departmentId,
      name: dto.name.trim(),
      description: dto.description?.trim() || null,
      source: dto.source as DocumentSource,
      allowedFileTypes: dto.allowedFormats,
      maxFileSize: dto.maxSizeMb,
      isRequired: dto.isRequired,
      displayOrder: dto.displayOrder,
    });
    return this.documentTypeRepository.save(docType);
  }

  async updateDocumentType(
    id: string,
    departmentId: string,
    dto: UpdateAcademicDocumentTypeDto,
  ): Promise<AcademicDocumentTypeRecord> {
    const docType = await this.documentTypeRepository.findByIdAndDepartment(id, departmentId);
    if (!docType) {
      throw new DomainException('NOT_FOUND', 'Belge türü bulunamadı', 404);
    }

    if (dto.name !== undefined) docType.name = dto.name.trim();
    if (dto.description !== undefined) docType.description = dto.description?.trim() || null;
    if (dto.source !== undefined) docType.source = dto.source as DocumentSource;
    if (dto.allowedFormats !== undefined) docType.allowedFileTypes = dto.allowedFormats;
    if (dto.maxSizeMb !== undefined) docType.maxFileSize = dto.maxSizeMb;
    if (dto.isRequired !== undefined) docType.isRequired = dto.isRequired;
    if (dto.displayOrder !== undefined) docType.displayOrder = dto.displayOrder;

    return this.documentTypeRepository.save(docType);
  }

  async deleteDocumentType(id: string, departmentId: string): Promise<void> {
    const docType = await this.documentTypeRepository.findByIdAndDepartment(id, departmentId);
    if (!docType) {
      throw new DomainException('NOT_FOUND', 'Belge türü bulunamadı', 404);
    }
    await this.documentTypeRepository.deleteById(id);
  }
}
