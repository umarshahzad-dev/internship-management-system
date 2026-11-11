import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { AnnouncementEntity } from '../../infrastructure/database/entities/announcement.entity';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';

@Injectable()
export class StudentAnnouncementsService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(AnnouncementEntity)
    private readonly announcementRepository: Repository<AnnouncementEntity>,
  ) {}

  async getAnnouncements(studentId: string) {
    const student = await this.userRepository.findOne({ where: { id: studentId } });
    return this.announcementRepository.find({
      where: student?.departmentId
        ? [
            { isActive: true, departmentId: student.departmentId },
            { isActive: true, departmentId: IsNull() },
          ]
        : [{ isActive: true, departmentId: IsNull() }],
      order: { createdAt: 'DESC' },
    });
  }
}
