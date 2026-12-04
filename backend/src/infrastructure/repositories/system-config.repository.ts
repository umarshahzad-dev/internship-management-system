import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ISystemConfigRepository,
  SystemConfigData,
  SystemConfigPageParams,
} from '../../application/ports/system-config.repository.port';
import { SystemConfigEntity } from '../database/entities/system-config.entity';

@Injectable()
export class SystemConfigRepository implements ISystemConfigRepository {
  constructor(
    @InjectRepository(SystemConfigEntity)
    private readonly repo: Repository<SystemConfigEntity>,
  ) {}

  async findByKey(key: string): Promise<string | null> {
    const config = await this.repo.findOne({ where: { key } });
    return config?.value || null;
  }

  async findAll(includePrivate = false): Promise<SystemConfigData[]> {
    if (includePrivate) return this.repo.find({ order: { key: 'ASC' } });
    return this.repo.find({ where: { isPublic: true }, order: { key: 'ASC' } });
  }

  async findPage(
    params: SystemConfigPageParams,
  ): Promise<{ items: SystemConfigData[]; total: number }> {
    const qb = this.repo.createQueryBuilder('config');
    if (!params.includePrivate) {
      qb.andWhere('config.is_public = true');
    }
    const rawSearch = params.search?.trim();
    if (rawSearch) {
      const searchLower = `%${rawSearch.toLowerCase()}%`;
      const searchTr = `%${rawSearch.toLocaleLowerCase('tr-TR')}%`;
      const haystack =
        "concat_ws(' ', config.key, config.value, config.description)";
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
      params.sortBy === 'value'
        ? 'config.value'
        : params.sortBy === 'description'
          ? 'config.description'
          : 'config.key';
    const orderDirection = params.sortDir === 'desc' ? 'DESC' : 'ASC';

    qb.orderBy(orderColumn, orderDirection)
      .addOrderBy('config.key', 'ASC')
      .skip(params.skip)
      .take(params.take);

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }

  async upsert(
    key: string,
    value: string,
    description: string,
    isPublic: boolean,
  ): Promise<void> {
    await this.repo.save({ key, value, description, isPublic });
  }
}
