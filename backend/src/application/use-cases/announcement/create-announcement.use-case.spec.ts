import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { UserRole } from '../../../domain/value-objects/role.vo';
import { CreateAnnouncementUseCase } from './create-announcement.use-case';

const input = {
  title: 'Internship notice',
  content: 'Applications are open',
  targetRoles: [UserRole.STUDENT],
};

describe('CreateAnnouncementUseCase', () => {
  it('requires an academic department and does not persist when it is missing', async () => {
    const repo = { create: vi.fn() };
    const dates = { now: vi.fn() };

    expect(() => new CreateAnnouncementUseCase(repo, dates).execute(input, UserRole.ACADEMIC, null))
      .toThrowError(new DomainException('FORBIDDEN', 'Academics must belong to a department', 403));
    expect(dates.now).not.toHaveBeenCalled();
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('forces academic announcements to the caller department and preserves supplied fields', async () => {
    const now = new Date('2026-11-12T10:00:00.000Z');
    const expiresAt = new Date('2026-12-01T00:00:00.000Z');
    const repo = { create: vi.fn().mockImplementation(async (announcement) => announcement) };
    const dates = { now: vi.fn().mockReturnValue(now) };

    const result = await new CreateAnnouncementUseCase(repo, dates).execute({
      ...input,
      departmentId: 'other-department',
      expiresAt,
      isActive: false,
    }, UserRole.ACADEMIC, 'caller-department');

    const created = repo.create.mock.calls[0][0];
    expect(created.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(created.departmentId).toBe('caller-department');
    expect(created.expiresAt).toBe(expiresAt);
    expect(created.isActive).toBe(false);
    expect(created.createdAt).toBe(now);
    expect(created.updatedAt).toBe(now);
    expect(result).toBe(created);
  });

  it('preserves admin department input and the null/active defaults', async () => {
    const now = new Date('2026-11-12T10:00:00.000Z');
    const repo = { create: vi.fn().mockImplementation(async (announcement) => announcement) };
    const dates = { now: vi.fn().mockReturnValue(now) };

    const result = await new CreateAnnouncementUseCase(repo, dates).execute({
      ...input,
      departmentId: 'department-1',
    }, UserRole.ADMIN);

    expect(result.departmentId).toBe('department-1');
    expect(result.expiresAt).toBeNull();
    expect(result.isActive).toBe(true);
  });
});
