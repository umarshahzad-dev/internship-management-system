import { Injectable } from '@nestjs/common';
import { IStudentAnnouncementRepository } from '../../application/ports/student-announcement-repository.port';

@Injectable()
export class StudentAnnouncementsService {
  constructor(
    private readonly announcementRepository: IStudentAnnouncementRepository,
  ) {}

  async getAnnouncements(studentId: string) {
    const departmentId = await this.announcementRepository.findDepartmentIdForStudent(studentId);
    return this.announcementRepository.findActiveForDepartment(departmentId);
  }
}
