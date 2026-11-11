import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DomainException } from '../../common/exceptions/domain.exception';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';
import { UpdateStudentProfileDto } from './dto/student.dto';

@Injectable()
export class StudentProfileService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  async getProfile(studentId: string) {
    const user = await this.userRepository.findOne({
      where: { id: studentId },
      relations: { department: true },
    });
    if (!user) throw new DomainException('NOT_FOUND', 'Kullanıcı bulunamadı', 404);

    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: `${user.firstName} ${user.lastName}`,
      studentNumber: user.studentNumber || 'N/A',
      department: user.department?.name || 'Belirtilmedi',
      faculty: user.department?.facultyName || 'Mühendislik ve Doğa Bilimleri Fakültesi',
      minInternshipDays: user.department?.minInternshipDays ?? 20,
      maxInternshipDays: user.department?.maxInternshipDays ?? 60,
      email: user.email,
      phone: user.phone,
      address: user.address,
      tcKimlik: user.tcKimlik || 'Belirtilmedi',
      profilePhotoPath: user.profilePhotoPath || null,
    };
  }

  async updateProfile(studentId: string, dto: UpdateStudentProfileDto) {
    const user = await this.userRepository.findOne({ where: { id: studentId } });
    if (!user) throw new DomainException('NOT_FOUND', 'Kullanıcı bulunamadı', 404);

    if (dto.phone !== undefined) user.phone = dto.phone;
    if (dto.address !== undefined) user.address = dto.address;

    await this.userRepository.save(user);
    return this.getProfile(studentId);
  }
}
