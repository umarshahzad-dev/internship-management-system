import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DomainException } from '../../common/exceptions/domain.exception';
import { IFileStorage } from '../../application/ports/file-storage.port';
import {
  AcademicResourceRecord,
  IAcademicResourceRepository,
} from '../../application/ports/academic-resource-repository.port';

@Injectable()
export class AcademicResourcesService {
  constructor(
    private readonly resourceRepository: IAcademicResourceRepository,
    private readonly fileStorage: IFileStorage,
  ) {}

  async listResources(departmentId: string): Promise<AcademicResourceRecord[]> {
    return this.resourceRepository.findByDepartment(departmentId);
  }

  async uploadResource(
    departmentId: string,
    academicId: string,
    title: string,
    description: string | undefined,
    file: Express.Multer.File,
  ): Promise<AcademicResourceRecord> {
    if (!file) {
      throw new DomainException('VALIDATION_ERROR', 'Dosya yüklenmesi zorunludur', 400);
    }

    const cleanFilename = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const filename = `${randomUUID()}_${cleanFilename}`;
    const minioPath = await this.fileStorage.save(file.buffer, 'resources', filename);

    const resource = this.resourceRepository.create({
      departmentId,
      title: title.trim(),
      description: description?.trim() || null,
      filePath: minioPath,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      uploadedBy: academicId,
    });

    return this.resourceRepository.save(resource);
  }

  async deleteResource(id: string, departmentId: string): Promise<void> {
    const resource = await this.resourceRepository.findByIdAndDepartment(id, departmentId);
    if (!resource) {
      throw new DomainException('NOT_FOUND', 'Kaynak dosya bulunamadı', 404);
    }

    await this.fileStorage.delete(resource.filePath);
    await this.resourceRepository.deleteById(id);
  }

  async downloadResource(
    id: string,
    departmentId: string,
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    const resource = await this.resourceRepository.findByIdAndDepartment(id, departmentId);
    if (!resource) {
      throw new DomainException('NOT_FOUND', 'Kaynak dosya bulunamadı', 404);
    }

    const buffer = await this.fileStorage.get(resource.filePath);
    let filename = resource.title;
    const ext = resource.filePath.includes('.')
      ? resource.filePath.slice(resource.filePath.lastIndexOf('.'))
      : '.pdf';
    if (!filename.toLowerCase().endsWith(ext.toLowerCase())) {
      filename = `${filename}${ext}`;
    }

    return {
      buffer,
      mimeType: resource.mimeType || 'application/pdf',
      filename,
    };
  }
}
