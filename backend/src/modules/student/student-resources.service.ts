import { Injectable } from '@nestjs/common';
import { IAcademicResourceRepository } from '../../application/ports/academic-resource-repository.port';
import { IUserProfileRepository } from '../../application/ports/user-profile-repository.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { IFileStorage } from '../../application/ports/file-storage.port';

@Injectable()
export class StudentResourcesService {
  constructor(
    private readonly userRepo: IUserProfileRepository,
    private readonly resourceRepo: IAcademicResourceRepository,
    private readonly fileStorage: IFileStorage,
  ) {}

  async getResources(studentId: string) {
    const student = await this.userRepo.findById(studentId);
    if (!student?.departmentId) return [];

    const resources = await this.resourceRepo.findByDepartment(student.departmentId);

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
    const student = await this.userRepo.findById(studentId);
    if (!student?.departmentId) {
      throw new DomainException('FORBIDDEN', 'Öğrencinin bölüm kaydı bulunamadı', 403);
    }

    const resource = await this.resourceRepo.findByIdAndDepartment(id, student.departmentId);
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
