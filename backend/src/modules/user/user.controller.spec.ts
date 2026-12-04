import 'reflect-metadata';
import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { ParseUUIDPipe } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../common/exceptions/domain.exception';
import { UserRole } from '../../domain/value-objects/role.vo';
import { UserController } from './user.controller';

describe('UserController photo access control', () => {
  function createController() {
    const getUserUseCase = {
      execute: vi.fn(),
      executeForPhoto: vi.fn(),
    };
    const fileStorage = {
      get: vi.fn().mockResolvedValue(Buffer.from('photo-bytes')),
    };
    const controller = new UserController(
      {} as never,
      {} as never,
      getUserUseCase as never,
      {} as never,
      {} as never,
      {} as never,
      fileStorage as never,
    );
    return { controller, getUserUseCase, fileStorage };
  }

  it('passes real caller identity and role instead of ADMIN and sets private Cache-Control', async () => {
    const { controller, getUserUseCase, fileStorage } = createController();
    getUserUseCase.executeForPhoto.mockResolvedValue({
      id: 'student-1',
      profilePhotoPath: 'photos/student-1.png',
    });
    const res = { setHeader: vi.fn(), send: vi.fn() };
    const req = {
      user: {
        id: 'academic-1',
        role: UserRole.ACADEMIC,
        departmentId: 'dept-1',
      },
    } as never;

    await controller.getUserPhoto('student-1', req, res as never);

    expect(getUserUseCase.executeForPhoto).toHaveBeenCalledWith({
      userId: 'student-1',
      currentUserId: 'academic-1',
      currentUserRole: UserRole.ACADEMIC,
      currentUserDepartmentId: 'dept-1',
    });
    expect(fileStorage.get).toHaveBeenCalledWith('photos/student-1.png');
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'image/png');
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, max-age=3600');
    expect(res.setHeader).toHaveBeenCalledWith('X-Content-Type-Options', 'nosniff');
    expect(res.send).toHaveBeenCalledWith(Buffer.from('photo-bytes'));
  });

  it('maps missing photo files to 404 and propagates storage outages', async () => {
    const { controller, getUserUseCase, fileStorage } = createController();
    getUserUseCase.executeForPhoto.mockResolvedValue({
      id: 'student-1',
      profilePhotoPath: 'photos/student-1.png',
    });
    const res = { setHeader: vi.fn(), send: vi.fn() };
    const req = {
      user: { id: 'student-1', role: UserRole.STUDENT, departmentId: 'dept-1' },
    } as never;

    fileStorage.get.mockRejectedValueOnce(new DomainException('NOT_FOUND', 'File not found in storage'));
    await expect(controller.getUserPhoto('student-1', req, res as never)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });

    const outage = new Error('MinIO connection refused');
    fileStorage.get.mockRejectedValueOnce(outage);
    await expect(controller.getUserPhoto('student-1', req, res as never)).rejects.toBe(outage);
  });

  it('propagates FORBIDDEN without reading file storage when photo access is denied', async () => {
    const { controller, getUserUseCase, fileStorage } = createController();
    getUserUseCase.executeForPhoto.mockRejectedValue(
      new DomainException('FORBIDDEN', 'Bu kullanıcının fotoğrafına erişim izniniz yok'),
    );
    const res = { setHeader: vi.fn(), send: vi.fn() };
    const req = {
      user: {
        id: 'student-2',
        role: UserRole.STUDENT,
        departmentId: 'dept-1',
      },
    } as never;

    await expect(controller.getUserPhoto('student-1', req, res as never)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(fileStorage.get).not.toHaveBeenCalled();
    expect(res.send).not.toHaveBeenCalled();
  });

  it('enforces ParseUUIDPipe on :id/photo param', () => {
    const args = Reflect.getMetadata(ROUTE_ARGS_METADATA, UserController, 'getUserPhoto') as Record<
      string,
      { pipes?: unknown[] }
    >;
    const paramMeta = Object.values(args).find((entry) => (entry.pipes?.length ?? 0) > 0);
    expect(paramMeta?.pipes?.some((pipe) => pipe instanceof ParseUUIDPipe)).toBe(true);
  });
});
