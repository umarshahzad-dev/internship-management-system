import 'reflect-metadata';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { StudentFileController } from './student-file.controller';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { ROLES_KEY } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';

function createContext(handler: (...args: never[]) => unknown, role: string): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => StudentFileController,
    switchToHttp: () => ({ getRequest: () => ({ user: { role }, headers: {} }) }),
  } as unknown as ExecutionContext;
}

describe('StudentFileController security', () => {
  it('enforces AuthGuard and RolesGuard with route role policies', () => {
    const rolesGuard = new RolesGuard(new Reflector());

    expect(Reflect.getMetadata(GUARDS_METADATA, StudentFileController)).toEqual([
      AuthGuard,
      RolesGuard,
    ]);

    const adminStaffHandler = StudentFileController.prototype.getForAdministrative as (
      ...args: never[]
    ) => unknown;
    expect(Reflect.getMetadata(ROLES_KEY, adminStaffHandler)).toEqual([
      UserRole.ADMINISTRATIVE,
      UserRole.ADMIN,
    ]);
    expect(() =>
      rolesGuard.canActivate(createContext(adminStaffHandler, UserRole.STUDENT)),
    ).toThrow(ForbiddenException);
    expect(() =>
      rolesGuard.canActivate(createContext(adminStaffHandler, UserRole.ACADEMIC)),
    ).toThrow(ForbiddenException);
    expect(rolesGuard.canActivate(createContext(adminStaffHandler, UserRole.ADMINISTRATIVE))).toBe(
      true,
    );

    const academicHandler = StudentFileController.prototype.getForAcademic as (
      ...args: never[]
    ) => unknown;
    expect(Reflect.getMetadata(ROLES_KEY, academicHandler)).toEqual([
      UserRole.ACADEMIC,
      UserRole.ADMIN,
    ]);
    expect(() =>
      rolesGuard.canActivate(createContext(academicHandler, UserRole.STUDENT)),
    ).toThrow(ForbiddenException);
    expect(rolesGuard.canActivate(createContext(academicHandler, UserRole.ACADEMIC))).toBe(true);
  });

  it('forwards caller id along with role and departmentId to GetStudentFileUseCase', async () => {
    const useCase = { execute: vi.fn().mockResolvedValue({ student: { id: 'student-1' } }) };
    const controller = new StudentFileController(useCase as never);

    await controller.getForAdministrative('student-1', {
      user: { id: 'staff-1', role: UserRole.ADMINISTRATIVE, departmentId: 'dept-1' },
    } as never);
    expect(useCase.execute).toHaveBeenCalledWith(
      'student-1',
      UserRole.ADMINISTRATIVE,
      'dept-1',
      'staff-1',
    );

    await controller.getForAcademic('student-1', {
      user: { id: 'academic-1', role: UserRole.ACADEMIC, departmentId: 'dept-1' },
    } as never);
    expect(useCase.execute).toHaveBeenCalledWith(
      'student-1',
      UserRole.ACADEMIC,
      'dept-1',
      'academic-1',
    );
  });
});
