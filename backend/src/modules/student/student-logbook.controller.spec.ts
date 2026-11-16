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
import { StudentLogbookController } from './student-logbook.controller';

describe('Student daily-log route contract', () => {
  it('records the current route paths, methods, roles, and guards', () => {
    const routes = [
      ['getDailyLogs', 'internships/:id/daily-logs', RequestMethod.GET, false],
      ['createDailyLog', 'internships/:id/daily-logs', RequestMethod.POST, true],
      ['updateDailyLog', 'daily-logs/:id', RequestMethod.PATCH, true],
      ['deleteDailyLog', 'daily-logs/:id', RequestMethod.DELETE, true],
      ['submitLogbook', 'internships/:id/submit-logbook', RequestMethod.POST, true],
      ['resendEmployerLink', 'internships/:id/resend-employer-link', RequestMethod.POST, true],
    ] as const;

    expect(Reflect.getMetadata(PATH_METADATA, StudentLogbookController)).toBe('student');
    expect(Reflect.getMetadata(GUARDS_METADATA, StudentLogbookController)).toEqual([
      AuthGuard,
      RolesGuard,
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, StudentLogbookController)).toEqual([UserRole.STUDENT]);

    for (const [methodName, path, method, requiresCsrf] of routes) {
      const handler = StudentLogbookController.prototype[methodName];
      expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe(path);
      expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(method);
      expect(Reflect.getMetadata(GUARDS_METADATA, handler) ?? []).toEqual(
        requiresCsrf ? [CsrfGuard] : [],
      );
    }

    for (const methodName of ['createDailyLog', 'updateDailyLog'] as const) {
      expect(Reflect.getMetadata(
        INTERCEPTORS_METADATA,
        StudentLogbookController.prototype[methodName],
      )).toHaveLength(1);
    }
  });
});
