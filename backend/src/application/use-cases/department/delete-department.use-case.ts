import { Injectable } from '@nestjs/common';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { IDepartmentDeletionRepository } from '../../ports/department-deletion.repository.port';

@Injectable()
export class DeleteDepartmentUseCase {
  constructor(
    private readonly departmentDeletionRepository: IDepartmentDeletionRepository,
  ) {}

  async execute(id: string): Promise<{ success: boolean; message: string }> {
    const departmentExists =
      await this.departmentDeletionRepository.departmentExists(id);
    if (!departmentExists) {
      throw new DomainException('NOT_FOUND', 'Bölüm bulunamadı.', 404);
    }

    const userCount = await this.departmentDeletionRepository.countUsers(id);
    if (userCount > 0) {
      throw new DomainException(
        'CONFLICT',
        `Bu bölüme kayıtlı ${userCount} kullanıcı bulunmaktadır. Bölüm silinemez.`,
        409,
      );
    }

    const internshipCount =
      await this.departmentDeletionRepository.countInternships(id);
    if (internshipCount > 0) {
      throw new DomainException(
        'CONFLICT',
        `Bu bölüme ait ${internshipCount} staj kaydı bulunmaktadır. Bölüm silinemez.`,
        409,
      );
    }

    await this.departmentDeletionRepository.delete(id);
    return { success: true, message: 'Bölüm başarıyla silindi.' };
  }
}
