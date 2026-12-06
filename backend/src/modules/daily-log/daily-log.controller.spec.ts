import 'reflect-metadata';
import { ExecutionContext, ForbiddenException, ParseUUIDPipe } from '@nestjs/common';
import { GUARDS_METADATA, ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../common/exceptions/domain.exception';
import { UserRole } from '../../domain/value-objects/role.vo';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { ROLES_KEY } from '../user/decorators/roles.decorator';
import { DailyLogController } from './daily-log.controller';

function createContext(handler: (...args: never[]) => unknown, role: string): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => DailyLogController,
    switchToHttp: () => ({ getRequest: () => ({ user: { role }, headers: {} }) }),
  } as unknown as ExecutionContext;
}

describe('DailyLogController attachment security', () => {
  function createController() {
    const downloadAttachmentUseCase = { execute: vi.fn() };
    const controller = new DailyLogController(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      downloadAttachmentUseCase as never,
    );
    return { controller, downloadAttachmentUseCase };
  }

  it('forwards caller identity, role, and departmentId on attachment download', async () => {
    const { controller, downloadAttachmentUseCase } = createController();
    const buffer = Buffer.from('pdf-attachment');
    downloadAttachmentUseCase.execute.mockResolvedValue({
      buffer,
      storageKey: 'logs/2026-03-01-report.pdf',
      logDate: new Date('2026-03-01T00:00:00.000Z'),
    });
    const res = { set: vi.fn(), send: vi.fn() };
    const req = {
      user: {
        id: 'student-1',
        role: UserRole.STUDENT,
        departmentId: 'dept-1',
      },
    } as never;

    await controller.downloadAttachment('log-1', req, res as never);

    expect(downloadAttachmentUseCase.execute).toHaveBeenCalledWith({
      logId: 'log-1',
      currentUserId: 'student-1',
      currentUserRole: UserRole.STUDENT,
      currentUserDepartmentId: 'dept-1',
    });
    expect(res.set).toHaveBeenCalledOnce();
    expect(res.send).toHaveBeenCalledWith(buffer);
  });

  it('propagates FORBIDDEN without sending bytes when access is denied', async () => {
    const { controller, downloadAttachmentUseCase } = createController();
    downloadAttachmentUseCase.execute.mockRejectedValue(
      new DomainException('FORBIDDEN', 'Bu günlük kaydın ekine erişim izniniz yok'),
    );
    const res = { set: vi.fn(), send: vi.fn() };
    const req = {
      user: {
        id: 'student-2',
        role: UserRole.STUDENT,
        departmentId: 'dept-1',
      },
    } as never;

    await expect(controller.downloadAttachment('log-1', req, res as never)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(res.send).not.toHaveBeenCalled();
  });

  it('enforces AuthGuard, RolesGuard, and ParseUUIDPipe on downloadAttachment', () => {
    const rolesGuard = new RolesGuard(new Reflector());
    const handler = DailyLogController.prototype.downloadAttachment as (...args: never[]) => unknown;

    expect(Reflect.getMetadata(GUARDS_METADATA, DailyLogController)).toEqual([AuthGuard]);
    expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([RolesGuard]);
    expect(Reflect.getMetadata(ROLES_KEY, handler)).toEqual([
      UserRole.STUDENT,
      UserRole.ACADEMIC,
      UserRole.ADMINISTRATIVE,
      UserRole.ADMIN,
    ]);
    expect(rolesGuard.canActivate(createContext(handler, UserRole.STUDENT))).toBe(true);
    expect(() =>
      rolesGuard.canActivate(createContext(handler, 'EMPLOYER')),
    ).toThrow(ForbiddenException);

    const args = Reflect.getMetadata(ROUTE_ARGS_METADATA, DailyLogController, 'downloadAttachment') as Record<
      string,
      { pipes?: unknown[] }
    >;
    const paramMeta = Object.values(args).find((entry) => (entry.pipes?.length ?? 0) > 0);
    expect(paramMeta?.pipes?.some((pipe) => pipe instanceof ParseUUIDPipe)).toBe(true);
  });
});
