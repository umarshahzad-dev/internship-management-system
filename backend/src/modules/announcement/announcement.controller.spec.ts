import { describe, expect, it, vi } from 'vitest';
import { Announcement } from '../../domain/entities/announcement.entity';
import { UserRole } from '../../domain/value-objects/role.vo';
import { AnnouncementController } from './announcement.controller';

describe('AnnouncementController', () => {
  it('serializes created and updated announcement entities to plain DTO fields without private underscore keys', async () => {
    const entity = new Announcement(
      '11111111-1111-4111-8111-111111111111',
      'System Notice',
      'Body text',
      [UserRole.STUDENT],
      null,
      new Date('2026-07-01T00:00:00.000Z'),
      true,
      new Date('2026-06-01T00:00:00.000Z'),
      new Date('2026-06-02T00:00:00.000Z'),
    );

    const createUseCase = { execute: vi.fn().mockResolvedValue(entity) };
    const updateUseCase = { execute: vi.fn().mockResolvedValue(entity) };
    const controller = new AnnouncementController(
      createUseCase as never,
      updateUseCase as never,
      {} as never,
      {} as never,
      {} as never,
    );

    const req = {
      user: { role: UserRole.ADMIN, departmentId: null },
    } as never;
    const dto = {
      title: 'System Notice',
      content: 'Body text',
      targetRoles: [UserRole.STUDENT],
    };

    const created = await controller.create(req, dto as never);
    const updated = await controller.update(req, entity.id, dto as never);

    for (const payload of [created, updated]) {
      expect(payload).toEqual({
        id: entity.id,
        title: 'System Notice',
        content: 'Body text',
        targetRoles: [UserRole.STUDENT],
        departmentId: null,
        expiresAt: '2026-07-01T00:00:00.000Z',
        isActive: true,
        createdAt: '2026-06-01T00:00:00.000Z',
        updatedAt: '2026-06-02T00:00:00.000Z',
      });
      expect(Object.keys(payload).some((key) => key.startsWith('_'))).toBe(false);
    }
  });
});
