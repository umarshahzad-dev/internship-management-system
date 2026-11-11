import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DomainException } from '../../common/exceptions/domain.exception';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';

@Injectable()
export class AcademicProfileService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  async getProfile(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { department: true },
    });
    if (!user) {
      throw new DomainException('NOT_FOUND', 'Kullanıcı bulunamadı', 404);
    }
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      departmentId: user.departmentId,
      departmentName: user.department?.name || 'Belirtilmedi',
      facultyName: user.department?.facultyName || 'Mühendislik ve Doğa Bilimleri Fakültesi',
      phone: user.phone || '',
      address: user.address || '',
      tcKimlik: user.tcKimlik || '',
      profilePhotoPath: user.profilePhotoPath || null,
    };
  }

  async updateProfile(userId: string, dto: { phone?: string; address?: string }) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new DomainException('NOT_FOUND', 'Kullanıcı bulunamadı', 404);
    }
    if (dto.phone !== undefined) {
      const trimmed = dto.phone ? dto.phone.trim() : '';
      if (trimmed.length > 0 && !/^[\d\s+\-()]+$/.test(trimmed)) {
        throw new DomainException(
          'VALIDATION_ERROR',
          'Telefon numarası yalnızca rakam, boşluk, +, - ve parantez içerebilir.',
          400,
        );
      }
      user.phone = trimmed || null;
    }
    if (dto.address !== undefined) {
      user.address = dto.address ? dto.address.trim() : null;
    }
    await this.userRepository.save(user);
    return this.getProfile(userId);
  }
}
