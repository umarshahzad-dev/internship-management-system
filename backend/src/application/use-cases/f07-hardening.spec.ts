import { ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AppService } from '../../app.service';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../domain/enums/sgk-status.enum';
import { UserRole } from '../../domain/value-objects/role.vo';
import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.vo';
import { Role } from '../../domain/value-objects/role.vo';
import { isValidTcKimlik } from '../../domain/policies/tc-kimlik.validator';
import { UploadSgkDocumentUseCase } from './sgk/upload-sgk-document.use-case';
import { CreateUserUseCase } from './user/create-user.use-case';
import { UpdateUserUseCase } from './user/update-user.use-case';
import { ImportUsersUseCase } from './user/import-users.use-case';
import { AcademicResourcesService } from '../../modules/academic/academic-resources.service';
import { SeedService } from '../../seed/seed.service';

describe('F-07 hardening regression tests', () => {
  it('compensates uploaded SGK PDF file when atomic DB persistence fails', async () => {
    const fileStorage = {
      save: vi.fn().mockResolvedValue('sgk-documents/test-compensated.pdf'),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    const persistence = {
      persistUpload: vi.fn().mockRejectedValue(new Error('synthetic trigger rollback')),
    };
    const useCase = new UploadSgkDocumentUseCase(
      {
        findById: vi.fn().mockResolvedValue({
          id: 'sgk-1',
          internshipId: 'int-1',
          status: SgkStatus.PENDING,
          documentPath: null,
          createdAt: new Date('2026-08-01T10:00:00Z'),
        }),
      } as never,
      {} as never,
      {
        findById: vi.fn().mockResolvedValue({
          id: 'int-1',
          departmentId: 'dept-1',
          status: InternshipStatus.APPROVED_PENDING_SGK,
        }),
      } as never,
      fileStorage as never,
      { now: () => new Date('2026-08-02T10:00:00Z') } as never,
      persistence as never,
    );

    await expect(
      useCase.execute({
        sgkTrackingId: 'sgk-1',
        userId: 'staff-1',
        departmentId: 'dept-1',
        file: {
          originalname: 'sgk.pdf',
          mimetype: 'application/pdf',
          buffer: Buffer.from('%PDF-1.4\nok'),
        },
        activate: true,
      }),
    ).rejects.toThrow('synthetic trigger rollback');

    expect(persistence.persistUpload).toHaveBeenCalledWith(
      expect.objectContaining({
        sgkTrackingId: 'sgk-1',
        documentPath: 'sgk-documents/test-compensated.pdf',
        activate: true,
      }),
    );
    expect(fileStorage.delete).toHaveBeenCalledWith('sgk-documents/test-compensated.pdf');
  });

  it('provisions user, security state, and outbox atomically via persistence in CreateUserUseCase and ImportUsersUseCase', async () => {
    const now = new Date('2026-08-01T10:00:00Z');
    const provisionUser = vi.fn().mockImplementation(async ({ user }) => user);
    const createUserUseCase = new CreateUserUseCase(
      { findByEmail: vi.fn().mockResolvedValue(null), create: vi.fn() } as never,
      { create: vi.fn() } as never,
      { hash: vi.fn().mockResolvedValue('hashed-pw') } as never,
      { now: () => now } as never,
      { savePending: vi.fn() } as never,
      { error: vi.fn() } as never,
      { provisionUser } as never,
    );

    const created = await createUserUseCase.execute({
      email: 'new.student@example.com',
      role: UserRole.STUDENT,
      firstName: 'Ada',
      lastName: 'Yılmaz',
      studentNumber: '20260099',
      departmentId: '11111111-1111-4111-8111-111111111111',
      tcKimlik: '10000000146',
    });

    expect(created.tcKimlik).toBe('10000000146');
    expect(provisionUser).toHaveBeenCalledOnce();
    expect(provisionUser.mock.calls[0][0].securityState.userId).toBe(created.id);
    expect(provisionUser.mock.calls[0][0].outboxMessage?.recipientEmail).toBe(
      'new.student@example.com',
    );

    const csv = Buffer.from(
      'email,role,firstName,lastName,studentNumber,department,tcKimlik\ncsv.student@example.com,STUDENT,Ali,Demir,20260100,11111111-1111-4111-8111-111111111111,10000000146\n',
    );
    const importUseCase = new ImportUsersUseCase(
      {
        findByDepartmentAndStudentNumber: vi.fn().mockResolvedValue(null),
        create: vi.fn(),
        update: vi.fn(),
      } as never,
      { create: vi.fn() } as never,
      {} as never,
      { hash: vi.fn().mockResolvedValue('hashed-pw') } as never,
      { now: () => now } as never,
      { savePending: vi.fn() } as never,
      { error: vi.fn() } as never,
      { provisionUser } as never,
    );

    const importResult = await importUseCase.execute(csv);
    expect(importResult).toEqual({ imported: 1, errors: [] });
    expect(provisionUser).toHaveBeenCalledTimes(2);
  });

  it('validates TC Kimlik numbers consistently across create and update', async () => {
    expect(isValidTcKimlik('10000000146')).toBe(true);
    expect(isValidTcKimlik('12345678901')).toBe(false);

    const existing = new User(
      'user-1',
      '11111111-1111-4111-8111-111111111111',
      new Email('ada@example.com'),
      'hashed-password-value',
      new Role(UserRole.STUDENT),
      'Ada',
      'Yılmaz',
      '20260001',
      null,
      true,
      null,
      new Date('2026-08-01T10:00:00Z'),
      new Date('2026-08-01T10:00:00Z'),
      false,
      '10000000146',
    );
    const updateUser = new UpdateUserUseCase(
      {
        findById: vi.fn().mockResolvedValue(existing),
        update: vi.fn().mockImplementation(async (user) => user),
      } as never,
      { now: () => new Date('2026-08-02T10:00:00Z') } as never,
      {
        findById: vi.fn().mockResolvedValue({ id: '11111111-1111-4111-8111-111111111111' }),
      } as never,
    );

    await expect(
      updateUser.execute({ userId: 'user-1', tcKimlik: '12345678901' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    await expect(
      updateUser.execute({ userId: 'user-1', tcKimlik: null }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    const updated = await updateUser.execute({ userId: 'user-1', tcKimlik: '10000000146' });
    expect(updated.tcKimlik).toBe('10000000146');
  });

  it('compensates uploaded academic resource blob on DB save error and deletes DB row before blob', async () => {
    const order: string[] = [];
    const resourceRepository = {
      findByDepartment: vi.fn(),
      findByIdAndDepartment: vi
        .fn()
        .mockResolvedValue({ id: 'res-1', filePath: 'resources/doc.pdf' }),
      create: vi.fn((payload) => payload),
      save: vi.fn().mockRejectedValue(new Error('db write failure')),
      deleteById: vi.fn().mockImplementation(async () => {
        order.push('db-delete');
      }),
    };
    const fileStorage = {
      save: vi.fn().mockResolvedValue('resources/uploaded.pdf'),
      delete: vi.fn().mockImplementation(async () => {
        order.push('file-delete');
      }),
      get: vi.fn(),
    };
    const service = new AcademicResourcesService(
      resourceRepository as never,
      fileStorage as never,
    );

    await expect(
      service.uploadResource('dept-1', 'acad-1', 'Guide', undefined, {
        originalname: 'guide.pdf',
        mimetype: 'application/pdf',
        size: 1024,
        buffer: Buffer.from('%PDF-1.4\nhello'),
      } as Express.Multer.File),
    ).rejects.toThrow('db write failure');
    expect(fileStorage.delete).toHaveBeenCalledWith('resources/uploaded.pdf');

    order.length = 0;
    await service.deleteResource('res-1', 'dept-1');
    expect(order).toEqual(['db-delete', 'file-delete']);
  });

  it('blocks SeedService in NODE_ENV=production even when SEED=true', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevSeed = process.env.SEED;
    process.env.NODE_ENV = 'production';
    process.env.SEED = 'true';

    const departmentRepo = { findOne: vi.fn(), create: vi.fn(), save: vi.fn() };
    const seedService = new SeedService(
      departmentRepo as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    try {
      await seedService.onApplicationBootstrap();
      expect(departmentRepo.findOne).not.toHaveBeenCalled();
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      process.env.SEED = prevSeed;
    }
  });

  it('returns HTTP 503 without raw DB error details when AppService db health fails', async () => {
    const appService = new AppService({
      query: vi.fn().mockRejectedValue(new Error('FATAL: password authentication failed for user "postgres"')),
    } as never);

    let thrown: unknown;
    try {
      await appService.getDatabaseHealth();
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(ServiceUnavailableException);
    expect((thrown as ServiceUnavailableException).getResponse()).toEqual({
      status: 'error',
      database: 'unavailable',
    });
  });
});
