import 'reflect-metadata';
import { BadRequestException, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { csvUploadOptions } from '../../common/files/upload-options';
import { CompanyController } from './company.controller';
import { AuthGuard } from '../auth/guards/auth.guard';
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
    getClass: () => CompanyController,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('CompanyController security', () => {
  it('attaches AuthGuard + RolesGuard at class level and RolesGuard + CsrfGuard on verify', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, CompanyController)).toEqual([
      AuthGuard,
      RolesGuard,
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, CompanyController.prototype.verify)).toEqual([
      UserRole.ADMIN,
    ]);
    expect(
      Reflect.getMetadata(GUARDS_METADATA, CompanyController.prototype.verify),
    ).toEqual([RolesGuard, CsrfGuard]);
  });

  it('rejects non-ADMIN roles via RolesGuard and allows ADMIN', () => {
    const rolesGuard = new RolesGuard(new Reflector());
    const handler = CompanyController.prototype.verify as (...args: never[]) => unknown;

    for (const role of [UserRole.STUDENT, UserRole.ACADEMIC, UserRole.ADMINISTRATIVE]) {
      expect(() =>
        rolesGuard.canActivate(createContext(handler, { user: { role }, headers: {} })),
      ).toThrow(ForbiddenException);
    }

    expect(
      rolesGuard.canActivate(
        createContext(handler, { user: { role: UserRole.ADMIN }, headers: {} }),
      ),
    ).toBe(true);
  });

  it('enforces CsrfGuard for cookie-authenticated verify requests', () => {
    const csrfGuard = new CsrfGuard();
    const handler = CompanyController.prototype.verify as (...args: never[]) => unknown;

    expect(() =>
      csrfGuard.canActivate(
        createContext(handler, { headers: {}, session: { csrfToken: 'expected' } }),
      ),
    ).toThrow(ForbiddenException);

    expect(
      csrfGuard.canActivate(
        createContext(handler, {
          headers: { 'x-csrf-token': 'expected' },
          session: { csrfToken: 'expected' },
        }),
      ),
    ).toBe(true);
  });

  it('delegates verify to VerifyCompanyUseCase', async () => {
    const verifyUseCase = { execute: vi.fn().mockResolvedValue(undefined) };
    const controller = new CompanyController(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      verifyUseCase as never,
      {} as never,
    );

    await expect(controller.verify('company-1')).resolves.toEqual({
      message: 'Company verified',
    });
    expect(verifyUseCase.execute).toHaveBeenCalledWith('company-1');
  });

  it('throws DomainException 400 when importCompanies is called without a file and allows CSV uploads', async () => {
    const importUseCase = { execute: vi.fn() };
    const controller = new CompanyController(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      importUseCase as never,
    );

    await expect(controller.importCompanies(undefined as never)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'File is required',
    });
    expect(importUseCase.execute).not.toHaveBeenCalled();

    const csvFilter = csvUploadOptions.fileFilter;
    const allowedCb = vi.fn();
    csvFilter({}, { mimetype: 'text/csv' }, allowedCb);
    expect(allowedCb).toHaveBeenCalledWith(null, true);

    const rejectedCb = vi.fn();
    csvFilter({}, { mimetype: 'text/html' }, rejectedCb);
    expect(rejectedCb.mock.calls[0][0]).toBeInstanceOf(BadRequestException);
    expect(rejectedCb.mock.calls[0][1]).toBe(false);
  });
});
