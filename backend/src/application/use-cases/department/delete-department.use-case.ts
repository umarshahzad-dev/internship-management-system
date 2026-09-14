import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { DepartmentEntity } from '../../../infrastructure/database/entities/department.entity';
import { UserEntity } from '../../../infrastructure/database/entities/user.entity';
import { InternshipEntity } from '../../../infrastructure/database/entities/internship.entity';

@Injectable()
export class DeleteDepartmentUseCase {
  constructor(private readonly dataSource: DataSource) {}

  async execute(id: string): Promise<{ success: boolean; message: string }> {
    const departmentRepo = this.dataSource.getRepository(DepartmentEntity);
    const userRepo = this.dataSource.getRepository(UserEntity);
    const internshipRepo = this.dataSource.getRepository(InternshipEntity);

    const department = await departmentRepo.findOne({ where: { id } });
    if (!department) {
      throw new DomainException('NOT_FOUND', 'Bölüm bulunamadı.', 404);
    }

    const userCount = await userRepo.count({ where: { departmentId: id } });
    if (userCount > 0) {
      throw new DomainException(
        'CONFLICT',
        `Bu bölüme kayıtlı ${userCount} kullanıcı bulunmaktadır. Bölüm silinemez.`,
        409,
      );
    }

    const internshipCount = await internshipRepo.count({ where: { departmentId: id } });
    if (internshipCount > 0) {
      throw new DomainException(
        'CONFLICT',
        `Bu bölüme ait ${internshipCount} staj kaydı bulunmaktadır. Bölüm silinemez.`,
        409,
      );
    }

    await departmentRepo.delete(id);
    return { success: true, message: 'Bölüm başarıyla silindi.' };
  }
}
