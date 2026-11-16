import 'reflect-metadata';
import { RequestMethod } from '@nestjs/common';
import {
  GUARDS_METADATA,
  INTERCEPTORS_METADATA,
  METHOD_METADATA,
  PATH_METADATA,
} from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { ROLES_KEY } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { StudentApplicationsController } from './student-applications.controller';

describe('Student application route contract', () => {
  it('records the current route paths, methods, roles, guards, and upload interceptor', () => {
    const routes = [
      ['createDraft', 'internships/draft', RequestMethod.POST],
      ['updateDraft', 'internships/:id/draft', RequestMethod.PATCH],
      ['uploadDocument', 'internships/:id/documents', RequestMethod.POST],
      ['deleteDocument', 'internships/:id/documents/:documentId', RequestMethod.DELETE],
      ['submitInternship', 'internships/:id/submit', RequestMethod.POST],
      ['withdrawInternship', 'internships/:id/withdraw', RequestMethod.POST],
    ] as const;

    expect(Reflect.getMetadata(PATH_METADATA, StudentApplicationsController)).toBe('student');
    expect(Reflect.getMetadata(GUARDS_METADATA, StudentApplicationsController)).toEqual([
      AuthGuard,
      RolesGuard,
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, StudentApplicationsController)).toEqual([UserRole.STUDENT]);

    for (const [methodName, path, method] of routes) {
      const handler = StudentApplicationsController.prototype[methodName];
      expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe(path);
      expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(method);
      expect(Reflect.getMetadata(GUARDS_METADATA, handler) ?? []).toEqual([CsrfGuard]);
    }

    expect(Reflect.getMetadata(
      INTERCEPTORS_METADATA,
      StudentApplicationsController.prototype.uploadDocument,
    )).toHaveLength(1);
  });
});
