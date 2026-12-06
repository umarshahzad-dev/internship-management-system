import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import {
  IStudentAnnouncementRepository,
  StudentAnnouncementRecord,
} from '../../application/ports/student-announcement-repository.port';
import { AnnouncementEntity } from '../database/entities/announcement.entity';
import { UserEntity } from '../database/entities/user.entity';

@Injectable()
export class TypeOrmStudentAnnouncementRepository implements IStudentAnnouncementRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    @InjectRepository(AnnouncementEntity)
    private readonly announcements: Repository<AnnouncementEntity>,
  ) {}

  async findDepartmentIdForStudent(studentId: string): Promise<string | null> {
    const student = await this.users.findOne({ where: { id: studentId } });
    return student?.departmentId ?? null;
  }

  findActiveForDepartment(
    departmentId: string | null,
  ): Promise<StudentAnnouncementRecord[]> {
    return this.announcements.find({
      where: departmentId
        ? [
            { isActive: true, departmentId },
            { isActive: true, departmentId: IsNull() },
          ]
        : [{ isActive: true, departmentId: IsNull() }],
      order: { createdAt: 'DESC' },
    });
  }
}
