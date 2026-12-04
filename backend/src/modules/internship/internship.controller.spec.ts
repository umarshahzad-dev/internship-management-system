import 'reflect-metadata';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { InternshipController } from './internship.controller';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { ROLES_KEY } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';

function createContext(
  handler: (...args: never[]) => unknown,
  request: {
    user?: { role: string };
    headers: Record<string, string | undefined>;
    session?: { csrfToken: string };
  },
): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => InternshipController,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('InternshipController department isolation and guards', () => {
  function createController() {
    const approveUseCase = { execute: vi.fn().mockResolvedValue(undefined) };
    const rejectUseCase = { execute: vi.fn().mockResolvedValue(undefined) };
    const requestRevisionUseCase = { execute: vi.fn().mockResolvedValue(undefined) };
    const controller = new InternshipController(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      approveUseCase as never,
      rejectUseCase as never,
      requestRevisionUseCase as never,
      {} as never,
      {} as never,
    );
    return { controller, approveUseCase, rejectUseCase, requestRevisionUseCase };
  }

  it('forwards caller departmentId on approve, reject, and requestRevision', async () => {
    const { controller, approveUseCase, rejectUseCase, requestRevisionUseCase } = createController();
    const req = {
      user: { id: 'academic-1', role: UserRole.ACADEMIC, departmentId: 'dept-1' },
      headers: {},
    } as never;

    await controller.approve('internship-1', req);
    expect(approveUseCase.execute).toHaveBeenCalledWith('internship-1', 'academic-1', 'dept-1');

    await controller.reject('internship-1', req, { reason: 'Incomplete' } as never);
    expect(rejectUseCase.execute).toHaveBeenCalledWith({
      internshipId: 'internship-1',
      academicId: 'academic-1',
      academicDepartmentId: 'dept-1',
      reason: 'Incomplete',
    });

    await controller.requestRevision('internship-1', req, { reason: 'Fix dates' } as never);
    expect(requestRevisionUseCase.execute).toHaveBeenCalledWith({
      internshipId: 'internship-1',
      academicId: 'academic-1',
      academicDepartmentId: 'dept-1',
      reason: 'Fix dates',
    });
  });

  it('rejects requests when caller has no department context before calling use cases', async () => {
    const { controller, approveUseCase, rejectUseCase, requestRevisionUseCase } = createController();
    const req = {
      user: { id: 'academic-1', role: UserRole.ACADEMIC, departmentId: null },
      headers: {},
    } as never;

    await expect(controller.approve('internship-1', req)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    await expect(
      controller.reject('internship-1', req, { reason: 'Incomplete' } as never),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(
      controller.requestRevision('internship-1', req, { reason: 'Fix dates' } as never),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(approveUseCase.execute).not.toHaveBeenCalled();
    expect(rejectUseCase.execute).not.toHaveBeenCalled();
    expect(requestRevisionUseCase.execute).not.toHaveBeenCalled();
  });

  it('keeps RolesGuard and CsrfGuard enforced on approve, reject, and requestRevision', () => {
    const rolesGuard = new RolesGuard(new Reflector());
    const csrfGuard = new CsrfGuard();

    for (const method of ['approve', 'reject', 'requestRevision'] as const) {
      const handler = InternshipController.prototype[method] as (...args: never[]) => unknown;
      expect(Reflect.getMetadata(ROLES_KEY, handler)).toEqual([UserRole.ACADEMIC]);
      expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([RolesGuard, CsrfGuard]);
      expect(() =>
        rolesGuard.canActivate(
          createContext(handler, { user: { role: UserRole.STUDENT }, headers: {} }),
        ),
      ).toThrow(ForbiddenException);
      expect(
        rolesGuard.canActivate(
          createContext(handler, { user: { role: UserRole.ACADEMIC }, headers: {} }),
        ),
      ).toBe(true);
      expect(() =>
        csrfGuard.canActivate(
          createContext(handler, { headers: {}, session: { csrfToken: 'token' } }),
        ),
      ).toThrow(ForbiddenException);
    }
  });
});
