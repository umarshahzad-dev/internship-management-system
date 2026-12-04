import { describe, expect, it, vi } from 'vitest';
import type { Response } from 'express';
import { AuthenticatedRequest } from '../auth/guards/auth.guard';
import { UserRole } from '../../domain/value-objects/role.vo';
import { StudentResourceController } from './student-resource.controller';
import type { AcademicResourcesService } from './academic-resources.service';

describe('StudentResourceController', () => {
  it('sanitizes unsafe download MIME types and sets X-Content-Type-Options: nosniff', async () => {
    const buffer = Buffer.from('<svg onload=alert(1)></svg>');
    const downloadResource = vi.fn().mockResolvedValue({
      buffer,
      mimeType: 'image/svg+xml',
      filename: 'diagram.svg',
    });
    const controller = new StudentResourceController({
      downloadResource,
    } as unknown as AcademicResourcesService);

    const set = vi.fn();
    const end = vi.fn();
    const res = { set, end } as unknown as Response;
    const req = {
      user: {
        id: 'student-1',
        role: UserRole.STUDENT,
        departmentId: 'dept-1',
      },
    } as AuthenticatedRequest;

    await controller.downloadResource(req, '11111111-1111-1111-1111-111111111111', res);

    expect(downloadResource).toHaveBeenCalledWith(
      '11111111-1111-1111-1111-111111111111',
      'dept-1',
    );
    expect(set).toHaveBeenCalledWith({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': 'attachment; filename="diagram.svg"',
      'Content-Length': buffer.length,
      'X-Content-Type-Options': 'nosniff',
    });
    expect(end).toHaveBeenCalledWith(buffer);
  });
});
