import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  IUserProfileRepository,
  UserProfileRecord,
} from '../../application/ports/user-profile-repository.port';
import { UserEntity } from '../database/entities/user.entity';

@Injectable()
export class TypeOrmUserProfileRepository implements IUserProfileRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
  ) {}

  findById(id: string): Promise<UserProfileRecord | null> {
    return this.users.findOne({ where: { id } });
  }

  findByIdWithDepartment(id: string): Promise<UserProfileRecord | null> {
    return this.users.findOne({ where: { id }, relations: { department: true } });
  }

  async save(profile: UserProfileRecord): Promise<void> {
    await this.users.save(profile as UserEntity);
  }
}
