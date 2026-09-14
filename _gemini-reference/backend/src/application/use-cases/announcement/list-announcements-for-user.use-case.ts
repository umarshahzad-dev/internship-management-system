import { Injectable } from '@nestjs/common';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { IAnnouncementRepository } from '../../ports/announcement.repository.port';
import { IDateProvider } from '../../ports/date-provider.port';
@Injectable()
export class ListAnnouncementsForUserUseCase {
  constructor(private readonly repo: IAnnouncementRepository, private readonly dates: IDateProvider) {}
  async execute(role: UserRole, departmentId: string | null) {
    const items = await this.repo.findActiveForUser(role, departmentId, this.dates.now());
    return items.map((item) => ({
      id: item.id,
      title: item.title,
      content: item.content,
      targetRoles: item.targetRoles,
      departmentId: item.departmentId,
      expiresAt: item.expiresAt?.toISOString() ?? null,
      isActive: item.isActive,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    }));
  }
}
