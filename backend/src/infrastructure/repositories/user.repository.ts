import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.vo';
import {
  IUserRepository,
  UserPageParams,
} from '../../application/ports/user.repository.port';
import { UserEntity } from '../database/entities/user.entity';
import { UserMapper } from '../mappers/user.mapper';

@Injectable()
export class UserRepository extends IUserRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {
    super();
  }

  async findById(id: string): Promise<User | null> {
    const entity = await this.userRepository.findOne({ where: { id } });
    return entity ? UserMapper.toDomain(entity) : null;
  }

  async findByEmail(email: Email): Promise<User | null> {
    const normalized = email.toValue().trim().toLowerCase();
    const entity = await this.userRepository
      .createQueryBuilder('user')
      .where('LOWER(user.email) = :email', { email: normalized })
      .getOne();
    return entity ? UserMapper.toDomain(entity) : null;
  }

  async findAll(): Promise<User[]> {
    const entities = await this.userRepository.find({
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return entities.map(UserMapper.toDomain);
  }

  async findPage(
    params: UserPageParams,
  ): Promise<{ items: User[]; total: number }> {
    const qb = this.userRepository.createQueryBuilder('user');

    if (params.departmentId) {
      qb.andWhere('user.department_id = :departmentId', {
        departmentId: params.departmentId,
      });
    }
    if (params.role) {
      qb.andWhere('user.role = :role', { role: params.role });
    }
    const rawSearch = params.search?.trim();
    if (rawSearch) {
      const searchLower = `%${rawSearch.toLowerCase()}%`;
      const searchTr = `%${rawSearch.toLocaleLowerCase('tr-TR')}%`;
      const haystack =
        "concat_ws(' ', user.first_name, user.last_name, user.email)";
      qb.andWhere(
        `(LOWER(${haystack}) LIKE :searchLower OR LOWER(${haystack}) LIKE :searchTr OR ${haystack} ILIKE :searchRaw)`,
        {
          searchLower,
          searchTr,
          searchRaw: `%${rawSearch}%`,
        },
      );
    }

    const orderColumn =
      params.sortBy === 'email'
        ? 'user.email'
        : params.sortBy === 'firstName'
          ? 'user.first_name'
          : 'user.last_name';
    const orderDirection = params.sortDir === 'desc' ? 'DESC' : 'ASC';

    qb.orderBy(orderColumn, orderDirection)
      .addOrderBy('user.id', 'ASC')
      .skip(params.skip)
      .take(params.take);

    const [entities, total] = await qb.getManyAndCount();
    return {
      items: entities.map(UserMapper.toDomain),
      total,
    };
  }

  async create(user: User): Promise<User> {
    const entity = UserMapper.toPersistence(user);
    const saved = await this.userRepository.save(entity);
    return UserMapper.toDomain(saved);
  }

  async update(user: User): Promise<User> {
    const entity = UserMapper.toPersistence(user);
    await this.userRepository.update({ id: user.id }, entity);
    const updated = await this.userRepository.findOne({
      where: { id: user.id },
    });
    return updated ? UserMapper.toDomain(updated) : user;
  }

  async findByDepartment(departmentId: string): Promise<User[]> {
    const entities = await this.userRepository.find({
      where: { departmentId },
    });
    return entities.map(UserMapper.toDomain);
  }

  async findByDepartmentAndStudentNumber(
    departmentId: string,
    studentNumber: string | null,
  ): Promise<User | null> {
    if (!studentNumber) {
      return null;
    }
    const entity = await this.userRepository.findOne({
      where: { departmentId, studentNumber },
    });
    return entity ? UserMapper.toDomain(entity) : null;
  }
}
