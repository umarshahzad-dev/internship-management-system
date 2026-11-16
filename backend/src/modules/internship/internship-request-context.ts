import type { AuthenticatedRequest } from '../auth/guards/auth.guard';
import { UserRole } from '../../domain/value-objects/role.vo';
import { DomainException } from '../../common/exceptions/domain.exception';

export function getInternshipDepartmentId(req: AuthenticatedRequest): string {
  if (req.user?.role === UserRole.ADMIN) {
    const dept = req.headers['x-department-id'];
    if (!dept) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'X-Department-Id header is required for admin',
        400,
      );
    }
    return dept as string;
  }
  if (!req.user?.departmentId) {
    throw new DomainException('FORBIDDEN', 'User has no department', 403);
  }
  return req.user.departmentId;
}
