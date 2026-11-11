import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AcademicResourceEntity } from '../../infrastructure/database/entities/academic-resource.entity';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';
import { DomainException } from '../../common/exceptions/domain.exception';
import { IFileStorage } from '../../application/ports/file-storage.port';

@Injectable()
export class StudentResourcesService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
    @InjectRepository(AcademicResourceEntity)
    private readonly resourceRepo: Repository<AcademicResourceEntity>,
    private readonly fileStorage: IFileStorage,
  ) {}

  async getResources(studentId: string) {
    const student = await this.userRepo.findOne({ where: { id: studentId } });
    if (!student?.departmentId) return [];

    const resources = await this.resourceRepo.find({
      where: { departmentId: student.departmentId },
      order: { createdAt: 'DESC' },
    });

    return resources.map((resource) => {
      const byteCount = resource.sizeBytes != null ? Number(resource.sizeBytes) : 0;
      return {
        ...resource,
        sizeBytes: byteCount,
        fileSize: byteCount,
        size: byteCount,
      };
    });
  }

  async downloadResource(
    id: string,
    studentId: string,
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    const student = await this.userRepo.findOne({ where: { id: studentId } });
    if (!student?.departmentId) {
      throw new DomainException('FORBIDDEN', 'Öğrencinin bölüm kaydı bulunamadı', 403);
    }

    const resource = await this.resourceRepo.findOne({
      where: { id, departmentId: student.departmentId },
    });
    if (!resource) {
      throw new DomainException('NOT_FOUND', 'Kaynak dosya bulunamadı', 404);
    }

    const buffer = await this.fileStorage.get(resource.filePath);
    return {
      buffer,
      mimeType: resource.mimeType,
      filename: resource.title,
    };
  }
}
