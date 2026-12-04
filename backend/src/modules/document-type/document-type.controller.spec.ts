import 'reflect-metadata';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { DocumentTypeController } from './document-type.controller';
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
    getClass: () => DocumentTypeController,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('DocumentTypeController department isolation and guards', () => {
  function createController() {
    const deleteUseCase = { execute: vi.fn().mockResolvedValue(undefined) };
    const uploadUseCase = { execute: vi.fn().mockResolvedValue({ templatePath: 'templates/a.pdf' }) };
    const downloadUseCase = { execute: vi.fn().mockResolvedValue(Buffer.from('pdf-bytes')) };
    const controller = new DocumentTypeController(
      {} as never,
      {} as never,
      {} as never,
      deleteUseCase as never,
      uploadUseCase as never,
      downloadUseCase as never,
    );
    return { controller, deleteUseCase, uploadUseCase, downloadUseCase };
  }

  it('forwards caller departmentId on delete, uploadTemplate, and downloadTemplate', async () => {
    const { controller, deleteUseCase, uploadUseCase, downloadUseCase } = createController();
    const academicReq = {
      user: { id: 'academic-1', role: UserRole.ACADEMIC, departmentId: 'dept-1' },
      headers: {},
    } as never;
    const studentReq = {
      user: { id: 'student-1', role: UserRole.STUDENT, departmentId: 'dept-1' },
      headers: {},
    } as never;
    const res = { set: vi.fn(), send: vi.fn() };

    await controller.delete('doc-type-1', academicReq);
    expect(deleteUseCase.execute).toHaveBeenCalledWith('doc-type-1', 'dept-1');

    const file = {
      originalname: 'tpl.pdf',
      mimetype: 'application/pdf',
      buffer: Buffer.from('pdf'),
    } as Express.Multer.File;
    await controller.uploadTemplate('doc-type-1', file, academicReq);
    expect(uploadUseCase.execute).toHaveBeenCalledWith(
      'doc-type-1',
      { originalname: 'tpl.pdf', mimetype: 'application/pdf', buffer: file.buffer },
      'dept-1',
    );

    await controller.downloadTemplate('doc-type-1', res as never, studentReq);
    expect(downloadUseCase.execute).toHaveBeenCalledWith('doc-type-1', 'dept-1');
    expect(res.send).toHaveBeenCalledWith(Buffer.from('pdf-bytes'));
  });

  it('rejects callers without a department before calling use cases', async () => {
    const { controller, deleteUseCase, uploadUseCase, downloadUseCase } = createController();
    const reqWithoutDept = {
      user: { id: 'user-1', role: UserRole.ACADEMIC, departmentId: null },
      headers: {},
    } as never;
    const res = { set: vi.fn(), send: vi.fn() };

    await expect(controller.delete('doc-type-1', reqWithoutDept)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    await expect(
      controller.uploadTemplate(
        'doc-type-1',
        { originalname: 'tpl.pdf', mimetype: 'application/pdf', buffer: Buffer.from('pdf') } as Express.Multer.File,
        reqWithoutDept,
      ),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(
      controller.downloadTemplate('doc-type-1', res as never, reqWithoutDept),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(deleteUseCase.execute).not.toHaveBeenCalled();
    expect(uploadUseCase.execute).not.toHaveBeenCalled();
    expect(downloadUseCase.execute).not.toHaveBeenCalled();
  });

  it('enforces RolesGuard and CsrfGuard metadata on template and delete endpoints', () => {
    const rolesGuard = new RolesGuard(new Reflector());
    const csrfGuard = new CsrfGuard();

    for (const method of ['delete', 'uploadTemplate'] as const) {
      const handler = DocumentTypeController.prototype[method] as (...args: never[]) => unknown;
      expect(Reflect.getMetadata(ROLES_KEY, handler)).toEqual([UserRole.ACADEMIC]);
      expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([RolesGuard, CsrfGuard]);
      expect(() =>
        rolesGuard.canActivate(
          createContext(handler, { user: { role: UserRole.STUDENT }, headers: {} }),
        ),
      ).toThrow(ForbiddenException);
      expect(() =>
        csrfGuard.canActivate(
          createContext(handler, { headers: {}, session: { csrfToken: 'token' } }),
        ),
      ).toThrow(ForbiddenException);
    }

    const downloadHandler = DocumentTypeController.prototype.downloadTemplate as (
      ...args: never[]
    ) => unknown;
    expect(Reflect.getMetadata(ROLES_KEY, downloadHandler)).toEqual([
      UserRole.ACADEMIC,
      UserRole.STUDENT,
    ]);
    expect(
      rolesGuard.canActivate(
        createContext(downloadHandler, { user: { role: UserRole.STUDENT }, headers: {} }),
      ),
    ).toBe(true);
    expect(() =>
      rolesGuard.canActivate(
        createContext(downloadHandler, { user: { role: UserRole.ADMINISTRATIVE }, headers: {} }),
      ),
    ).toThrow(ForbiddenException);
  });
});
