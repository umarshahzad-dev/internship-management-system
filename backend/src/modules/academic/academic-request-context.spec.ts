import { describe, expect, it } from 'vitest';
import { UserRole } from '../../domain/value-objects/role.vo';
import type { AuthenticatedRequest } from '../auth/guards/auth.guard';
import { getAcademicDepartmentId } from './academic-request-context';

describe('getAcademicDepartmentId', () => {
  it('uses the authenticated academic department', () => {
    const request = {
      headers: {},
      user: { role: UserRole.ACADEMIC, departmentId: 'department-1' },
    } as unknown as AuthenticatedRequest;

    expect(getAcademicDepartmentId(request)).toBe('department-1');
  });

  it('preserves the admin department-header override', () => {
    const request = {
      headers: { 'x-department-id': 'department-2' },
      user: { role: UserRole.ADMIN, departmentId: 'department-1' },
    } as unknown as AuthenticatedRequest;

    expect(getAcademicDepartmentId(request)).toBe('department-2');
  });

  it('requires an admin department header', () => {
    const request = {
      headers: {},
      user: { role: UserRole.ADMIN },
    } as unknown as AuthenticatedRequest;

    expect(() => getAcademicDepartmentId(request)).toThrow(
      'X-Department-Id header is required for admin',
    );
  });

  it('rejects an authenticated user without a department', () => {
    const request = {
      headers: {},
      user: { role: UserRole.ACADEMIC },
    } as unknown as AuthenticatedRequest;

    expect(() => getAcademicDepartmentId(request)).toThrow('User has no department');
  });
});
