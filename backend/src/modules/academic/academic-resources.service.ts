import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as path from 'path';
import { DomainException } from '../../common/exceptions/domain.exception';
import { assertExtensionMatchesMimeType, assertMimeType } from '../../common/files/validate-upload';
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
      throw new DomainException('VALIDATION_ERROR', 'Dosya yüklenmesi zorunludur');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new DomainException('VALIDATION_ERROR', 'Dosya boyutu en fazla 5 MB olabilir');
    }

    const allowedResourceMimeTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    assertMimeType(file, allowedResourceMimeTypes);

    const ext = path.extname(file.originalname).slice(1).toLowerCase();
    if (!['pdf', 'jpg', 'jpeg', 'png', 'docx'].includes(ext)) {
      throw new DomainException(
        'FILE_TYPE_NOT_ALLOWED',
        `File type .${ext} is not allowed`,
      );
    }
    assertExtensionMatchesMimeType(file.originalname, file.mimetype);

    const safeBase = path.basename(file.originalname, path.extname(file.originalname))
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 100) || 'resource';
    const filename = `${randomUUID()}_${safeBase}.${ext}`;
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

    try {
      return await this.resourceRepository.save(resource);
    } catch (error) {
      await this.fileStorage.delete(minioPath).catch(() => undefined);
      throw error;
    }
  }

  async deleteResource(id: string, departmentId: string): Promise<void> {
    const resource = await this.resourceRepository.findByIdAndDepartment(id, departmentId);
    if (!resource) {
      throw new DomainException('NOT_FOUND', 'Kaynak dosya bulunamadı');
    }

    await this.resourceRepository.deleteById(id);
    await this.fileStorage.delete(resource.filePath);
  }

  async downloadResource(
    id: string,
    departmentId: string,
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    const resource = await this.resourceRepository.findByIdAndDepartment(id, departmentId);
    if (!resource) {
      throw new DomainException('NOT_FOUND', 'Kaynak dosya bulunamadı');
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
