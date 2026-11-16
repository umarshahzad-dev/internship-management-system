import { describe, expect, it, vi } from 'vitest';
import { PATH_METADATA, METHOD_METADATA } from '@nestjs/common/constants';
import { InternshipQueryController } from './internship-query.controller';
import { UserRole } from '../../domain/value-objects/role.vo';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { ROLES_KEY } from '../user/decorators/roles.decorator';

describe('InternshipQueryController', () => {
  function createController() {
    const list = { execute: vi.fn().mockResolvedValue(Array.from({ length: 25 }, (_, index) => index)) };
    const detail = { execute: vi.fn().mockResolvedValue({ id: 'internship-1' }) };
    const history = { execute: vi.fn().mockResolvedValue([{ toStatus: 'PENDING_COMMISSION' }]) };
    const controller = new InternshipQueryController(list as any, detail as any, history as any);
    return { controller, list, detail, history };
  }

  it('lists the student department internships and keeps the existing pagination defaults/limits', async () => {
    const { controller, list } = createController();
    const req = { user: { id: 'student-1', role: UserRole.STUDENT, departmentId: 'department-1' }, headers: {} } as any;

    await expect(controller.list(req, '1', '200')).resolves.toEqual({
      items: Array.from({ length: 25 }, (_, index) => index), page: 1, pageSize: 100, total: 25,
    });
    expect(list.execute).toHaveBeenCalledWith({
      role: UserRole.STUDENT, userId: 'student-1', departmentId: 'department-1',
    });
    await expect(controller.list(req, '2', '10')).resolves.toEqual({
      items: Array.from({ length: 10 }, (_, index) => index + 10), page: 2, pageSize: 10, total: 25,
    });
  });

  it('uses the authenticated academic department when listing', async () => {
    const { controller, list } = createController();
    const req = { user: { id: 'academic-1', role: UserRole.ACADEMIC, departmentId: 'department-2' }, headers: {} } as any;

    await controller.list(req, undefined, undefined);

    expect(list.execute).toHaveBeenCalledWith({
      role: UserRole.ACADEMIC, userId: 'academic-1', departmentId: 'department-2',
    });
  });

  it('uses the X-Department-Id header for administrators and preserves the missing-header error', async () => {
    const { controller, list } = createController();
    const admin = { user: { id: 'admin-1', role: UserRole.ADMIN }, headers: { 'x-department-id': 'department-3' } } as any;

    await controller.list(admin, '0', '0');
    expect(list.execute).toHaveBeenCalledWith({
      role: UserRole.ADMIN, userId: 'admin-1', departmentId: 'department-3',
    });
    await expect(controller.list({ ...admin, headers: {} }, undefined, undefined)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR', statusCode: 400, message: 'X-Department-Id header is required for admin',
    });
  });

  it('passes the same caller identity and department context to detail and history queries', async () => {
    const { controller, detail, history } = createController();
    const req = { user: { id: 'academic-1', role: UserRole.ACADEMIC, departmentId: 'department-2' } } as any;

    await expect(controller.getById('internship-1', req)).resolves.toEqual({ id: 'internship-1' });
    await expect(controller.history('internship-1', req)).resolves.toEqual([{ toStatus: 'PENDING_COMMISSION' }]);
    expect(detail.execute).toHaveBeenCalledWith({
      internshipId: 'internship-1', currentUserId: 'academic-1',
      currentUserRole: UserRole.ACADEMIC, currentUserDepartmentId: 'department-2',
    });
    expect(history.execute).toHaveBeenCalledWith({
      internshipId: 'internship-1', currentUserId: 'academic-1',
      currentUserRole: UserRole.ACADEMIC, currentUserDepartmentId: 'department-2',
    });
  });

  it('keeps the read route paths and method/guard metadata', () => {
    const classGuards = Reflect.getMetadata('__guards__', InternshipQueryController);
    expect(classGuards).toEqual([AuthGuard]);
    for (const [method, path] of [['list', '/'], ['getById', ':id'], ['history', ':id/history']] as const) {
      const handler = InternshipQueryController.prototype[method];
      expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe(path);
      expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(0);
      expect(Reflect.getMetadata('__guards__', handler)).toEqual([RolesGuard]);
      expect(Reflect.getMetadata(ROLES_KEY, handler)).toEqual([UserRole.STUDENT, UserRole.ACADEMIC]);
    }
  });
});
