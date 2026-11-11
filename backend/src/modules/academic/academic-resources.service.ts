import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { DomainException } from '../../common/exceptions/domain.exception';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { AcademicResourceEntity } from '../../infrastructure/database/entities/academic-resource.entity';

@Injectable()
export class AcademicResourcesService {
  constructor(
    @InjectRepository(AcademicResourceEntity)
    private readonly resourceRepository: Repository<AcademicResourceEntity>,
    private readonly fileStorage: IFileStorage,
  ) {}

  async listResources(departmentId: string): Promise<AcademicResourceEntity[]> {
    return this.resourceRepository.find({
      where: { departmentId },
      order: { createdAt: 'DESC' },
    });
  }

  async uploadResource(
    departmentId: string,
    academicId: string,
    title: string,
    description: string | undefined,
    file: Express.Multer.File,
  ): Promise<AcademicResourceEntity> {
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
    const resource = await this.resourceRepository.findOne({
      where: { id, departmentId },
    });
    if (!resource) {
      throw new DomainException('NOT_FOUND', 'Kaynak dosya bulunamadı', 404);
    }

    await this.fileStorage.delete(resource.filePath);
    await this.resourceRepository.delete({ id });
  }

  async downloadResource(
    id: string,
    departmentId: string,
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    const resource = await this.resourceRepository.findOne({
      where: { id, departmentId },
    });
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
