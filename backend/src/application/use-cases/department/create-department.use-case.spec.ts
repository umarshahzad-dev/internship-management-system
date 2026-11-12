import { describe, expect, it, vi } from 'vitest';
import { CreateDepartmentUseCase } from './create-department.use-case';

describe('CreateDepartmentUseCase', () => {
  it('preserves generated id, date reuse, defaults, and saved response projection', async () => {
    const now = new Date('2026-07-08T09:10:11.000Z');
    const dates = { now: vi.fn().mockReturnValue(now) };
    const repository = { create: vi.fn(async (department) => department) };
    const useCase = new CreateDepartmentUseCase(repository as never, dates as never);

    const result = await useCase.execute({
      name: '  Computer Science  ',
      facultyName: '  Engineering  ',
    });

    expect(dates.now).toHaveBeenCalledOnce();
    expect(repository.create).toHaveBeenCalledOnce();
    const saved = repository.create.mock.calls[0][0];
    expect(saved.id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(saved.createdAt).toBe(now);
    expect(saved.updatedAt).toBe(now);
    expect(result).toEqual({
      id: saved.id,
      name: 'Computer Science',
      facultyName: 'Engineering',
      minInternshipDays: 20,
      maxInternshipDays: 60,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });
  });

  it('preserves supplied internship duration limits', async () => {
    const now = new Date('2026-07-08T09:10:11.000Z');
    const repository = { create: vi.fn(async (department) => department) };
    const useCase = new CreateDepartmentUseCase(
      repository as never,
      { now: () => now } as never,
    );

    const result = await useCase.execute({
      name: 'Biology',
      facultyName: 'Science',
      minInternshipDays: 10,
      maxInternshipDays: 45,
    });

    expect(result.minInternshipDays).toBe(10);
    expect(result.maxInternshipDays).toBe(45);
  });
});
