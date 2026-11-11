import { describe, expect, it, vi } from 'vitest';
import { StudentResourcesService } from './student-resources.service';

function createService(options: {
  student?: { departmentId?: string | null } | null;
  resources?: any[];
  resource?: any | null;
} = {}) {
  const userRepo = {
    findOne: vi.fn().mockResolvedValue(options.student === undefined
      ? { departmentId: 'department-1' }
      : options.student),
  };
  const resourceRepo = {
    find: vi.fn().mockResolvedValue(options.resources ?? []),
    findOne: vi.fn().mockResolvedValue(options.resource ?? null),
  };
  const fileStorage = {
    get: vi.fn().mockResolvedValue(Buffer.from('resource bytes')),
  };
  const service = new StudentResourcesService(
    userRepo as never,
    resourceRepo as never,
    fileStorage as never,
  );

  return { service, userRepo, resourceRepo, fileStorage };
}

describe('StudentResourcesService', () => {
  it('returns no resources when the student is missing or has no department', async () => {
    for (const student of [null, {}, { departmentId: null }]) {
      const { service, resourceRepo } = createService({ student });

      await expect(service.getResources('student-1')).resolves.toEqual([]);
      expect(resourceRepo.find).not.toHaveBeenCalled();
    }
  });

  it('lists department resources in descending creation order and preserves size aliases', async () => {
    const resource = {
      id: 'resource-1',
      title: 'Guide.pdf',
      sizeBytes: '1536',
      departmentId: 'department-1',
    };
    const { service, resourceRepo } = createService({ resources: [resource] });

    await expect(service.getResources('student-1')).resolves.toEqual([{
      ...resource,
      sizeBytes: 1536,
      fileSize: 1536,
      size: 1536,
    }]);
    expect(resourceRepo.find).toHaveBeenCalledWith({
      where: { departmentId: 'department-1' },
      order: { createdAt: 'DESC' },
    });
  });

  it('requires a department and a department-owned resource before reading storage', async () => {
    const withoutDepartment = createService({ student: { departmentId: null } });
    await expect(withoutDepartment.service.downloadResource('resource-1', 'student-1'))
      .rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 });
    expect(withoutDepartment.resourceRepo.findOne).not.toHaveBeenCalled();
    expect(withoutDepartment.fileStorage.get).not.toHaveBeenCalled();

    const missingResource = createService();
    await expect(missingResource.service.downloadResource('resource-1', 'student-1'))
      .rejects.toMatchObject({ code: 'NOT_FOUND', statusCode: 404 });
    expect(missingResource.resourceRepo.findOne).toHaveBeenCalledWith({
      where: { id: 'resource-1', departmentId: 'department-1' },
    });
    expect(missingResource.fileStorage.get).not.toHaveBeenCalled();
  });

  it('returns the stored bytes with the current MIME type and title', async () => {
    const resource = {
      id: 'resource-1',
      title: 'Guide.pdf',
      filePath: 'resources/guide.pdf',
      mimeType: 'application/pdf',
      departmentId: 'department-1',
    };
    const { service, fileStorage } = createService({ resource });

    const response = await service.downloadResource('resource-1', 'student-1');

    expect(fileStorage.get).toHaveBeenCalledWith('resources/guide.pdf');
    expect(response).toEqual({
      buffer: Buffer.from('resource bytes'),
      mimeType: 'application/pdf',
      filename: 'Guide.pdf',
    });
  });
});
