import { describe, expect, it, vi } from 'vitest';
import { TypeOrmUserProfileRepository } from './typeorm-user-profile.repository';

describe('TypeOrmUserProfileRepository', () => {
  it('reads a profile without loading its department when requested', async () => {
    const profile = { id: 'user-1', phone: null };
    const users = { findOne: vi.fn().mockResolvedValue(profile), save: vi.fn() };
    const repository = new TypeOrmUserProfileRepository(users as never);

    await expect(repository.findById('user-1')).resolves.toBe(profile);
    expect(users.findOne).toHaveBeenCalledWith({ where: { id: 'user-1' } });
  });

  it('loads the department for the existing profile projection', async () => {
    const profile = { id: 'user-1', department: { name: 'Engineering' } };
    const users = { findOne: vi.fn().mockResolvedValue(profile), save: vi.fn() };
    const repository = new TypeOrmUserProfileRepository(users as never);

    await expect(repository.findByIdWithDepartment('user-1')).resolves.toBe(profile);
    expect(users.findOne).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      relations: { department: true },
    });
  });

  it('saves the same profile record without projecting or dropping entity fields', async () => {
    const profile = {
      id: 'user-1',
      phone: '+90 555 000 00 00',
      passwordHash: 'preserved-by-the-entity-instance',
    };
    const users = { findOne: vi.fn(), save: vi.fn().mockResolvedValue(profile) };
    const repository = new TypeOrmUserProfileRepository(users as never);

    await expect(repository.save(profile as never)).resolves.toBeUndefined();
    expect(users.save).toHaveBeenCalledWith(profile);
  });
});
