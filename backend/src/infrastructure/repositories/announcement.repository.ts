import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Announcement } from '../../domain/entities/announcement.entity';
import { UserRole } from '../../domain/value-objects/role.vo';
import {
  AdminAnnouncementPageParams,
  IAnnouncementRepository,
} from '../../application/ports/announcement.repository.port';
import { AnnouncementEntity } from '../database/entities/announcement.entity';
import { AnnouncementMapper } from '../mappers/announcement.mapper';

@Injectable()
export class AnnouncementRepository extends IAnnouncementRepository {
  constructor(
    @InjectRepository(AnnouncementEntity)
    private readonly repo: Repository<AnnouncementEntity>,
  ) {
    super();
  }

  async findById(id: string) {
    const row = await this.repo.findOne({ where: { id } });
    return row ? AnnouncementMapper.toDomain(row) : null;
  }

  async findAll() {
    const rows = await this.repo.find({
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return rows.map(AnnouncementMapper.toDomain);
  }

  async findPageForAdmin(
    params: AdminAnnouncementPageParams,
  ): Promise<{ items: Announcement[]; total: number }> {
    const qb = this.repo.createQueryBuilder('a');

    if (params.role === UserRole.ACADEMIC) {
      if (params.departmentId) {
        qb.andWhere(
          '(a.department_id IS NULL OR a.department_id = :departmentId)',
          { departmentId: params.departmentId },
        );
      } else {
        qb.andWhere('a.department_id IS NULL');
      }
    }

    const rawSearch = params.search?.trim();
    if (rawSearch) {
      const searchLower = `%${rawSearch.toLowerCase()}%`;
      const searchTr = `%${rawSearch.toLocaleLowerCase('tr-TR')}%`;
      const haystack = "concat_ws(' ', a.title, a.content)";
      qb.andWhere(
        `(LOWER(${haystack}) LIKE :searchLower OR LOWER(${haystack}) LIKE :searchTr OR ${haystack} ILIKE :searchRaw)`,
        {
          searchLower,
          searchTr,
          searchRaw: `%${rawSearch}%`,
        },
      );
    }

    const orderColumn = params.sortBy === 'title' ? 'a.title' : 'a.created_at';
    const orderDirection = params.sortDir === 'asc' ? 'ASC' : 'DESC';

    qb.orderBy(orderColumn, orderDirection)
      .addOrderBy('a.id', orderDirection)
      .skip(params.skip)
      .take(params.take);

    const [rows, total] = await qb.getManyAndCount();
    return {
      items: rows.map(AnnouncementMapper.toDomain),
      total,
    };
  }

  async findActiveForUser(
    role: UserRole,
    departmentId: string | null,
    now: Date,
  ) {
    const rows = await this.repo
      .createQueryBuilder('a')
      .where(':role = ANY(a.target_roles)', { role })
      .andWhere('a.is_active = true')
      .andWhere('(a.expires_at IS NULL OR a.expires_at > :now)', { now })
      .andWhere('(a.department_id IS NULL OR a.department_id = :departmentId)', {
        departmentId,
      })
      .orderBy('a.created_at', 'DESC')
      .addOrderBy('a.id', 'DESC')
      .getMany();
    return rows.map(AnnouncementMapper.toDomain);
  }

  async create(announcement: Announcement) {
    return AnnouncementMapper.toDomain(
      await this.repo.save(AnnouncementMapper.toPersistence(announcement)),
    );
  }

  async update(announcement: Announcement) {
    await this.repo.update(
      { id: announcement.id },
      AnnouncementMapper.toPersistence(announcement),
    );
    return (await this.findById(announcement.id)) ?? announcement;
  }

  async delete(id: string) {
    await this.repo.delete({ id });
  }
}
