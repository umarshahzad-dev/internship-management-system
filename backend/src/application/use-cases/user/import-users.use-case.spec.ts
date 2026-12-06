import { afterEach, describe, expect, it, vi } from 'vitest';
import { IApplicationLogger } from '../../ports/application-logger.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { IDepartmentRepository } from '../../ports/department.repository.port';
import { INotificationOutboxWriter } from '../../ports/notification-outbox-writer.port';
import { IPasswordHasher } from '../../ports/password-hasher.port';
import { IUserRepository } from '../../ports/user.repository.port';
import { IUserSecurityStateRepository } from '../../ports/user-security-state.repository.port';
import { Email } from '../../../domain/value-objects/email.vo';
import { Role, UserRole } from '../../../domain/value-objects/role.vo';
import { User } from '../../../domain/entities/user.entity';
import { PapaParseUserImportCsvParser } from '../../../infrastructure/services/papaparse-user-import-csv-parser';
import { ImportUsersUseCase } from './import-users.use-case';

describe('ImportUsersUseCase', () => {
  afterEach(() => vi.restoreAllMocks());

  function createHarness(outboxError?: Error) {
    const userRepository = {
      findByDepartmentAndStudentNumber: vi.fn().mockResolvedValue(null),
      create: vi.fn(async (user) => user),
      update: vi.fn(async (user) => user),
    };
    const securityStateRepository = { create: vi.fn().mockResolvedValue(undefined) };
    const departmentRepository = {};
    const passwordHasher = { hash: vi.fn().mockResolvedValue('password-hash') };
    const dateProvider = { now: vi.fn(() => new Date('2026-11-11T09:00:00.000Z')) };
    const outboxWriter = {
      savePending: outboxError
        ? vi.fn().mockRejectedValue(outboxError)
        : vi.fn().mockResolvedValue(undefined),
    };
    const logger = { warn: vi.fn(), log: vi.fn(), error: vi.fn() };
    const csvParser = new PapaParseUserImportCsvParser();
    const useCase = new ImportUsersUseCase(
      userRepository as unknown as IUserRepository,
      securityStateRepository as unknown as IUserSecurityStateRepository,
      departmentRepository as unknown as IDepartmentRepository,
      passwordHasher as unknown as IPasswordHasher,
      dateProvider as IDateProvider,
      outboxWriter as INotificationOutboxWriter,
      logger as IApplicationLogger,
      undefined,
      csvParser,
    );

    return { useCase, userRepository, securityStateRepository, outboxWriter, logger };
  }

  function csvBuffer(): Buffer {
    return Buffer.from('email,role,firstName,lastName\nada@example.edu,ADMIN,Ada,Lovelace');
  }

  it('queues the generated temporary password for a newly imported account', async () => {
    const { useCase, userRepository, securityStateRepository, outboxWriter, logger } = createHarness();

    const result = await useCase.execute(csvBuffer());

    expect(result).toEqual({ imported: 1, errors: [] });
    expect(outboxWriter.savePending).toHaveBeenCalledOnce();
    expect(logger.warn).not.toHaveBeenCalled();
    expect(logger.log).not.toHaveBeenCalled();
    expect(outboxWriter.savePending.mock.calls[0][0]).toMatchObject({
      recipientEmail: 'ada@example.edu',
      subject: 'KTÜN IMAS - Hesabınız Oluşturuldu',
      body: expect.stringContaining('Sayın Ada Lovelace'),
    });
    expect(userRepository.create.mock.invocationCallOrder[0]).toBeLessThan(
      securityStateRepository.create.mock.invocationCallOrder[0],
    );
    expect(securityStateRepository.create.mock.invocationCallOrder[0]).toBeLessThan(
      outboxWriter.savePending.mock.invocationCallOrder[0],
    );
  });

  it('reports an outbox failure as a row error after creating the account', async () => {
    const { useCase, userRepository, securityStateRepository } = createHarness(
      new Error('outbox unavailable'),
    );

    const result = await useCase.execute(csvBuffer());

    expect(result).toEqual({
      imported: 0,
      errors: [{ row: 2, message: 'outbox unavailable' }],
    });
    expect(userRepository.create).toHaveBeenCalledOnce();
    expect(securityStateRepository.create).toHaveBeenCalledOnce();
  });

  it('escapes HTML in imported user fields and never logs generated passwords', async () => {
    const { useCase, outboxWriter, logger } = createHarness();
    const xssCsv = Buffer.from(
      'email,role,firstName,lastName\nada@example.edu,ADMIN,"<img src=x onerror=alert(1)>","O\'Neil & Co"',
    );

    const result = await useCase.execute(xssCsv);

    expect(result).toEqual({ imported: 1, errors: [] });
    expect(outboxWriter.savePending.mock.calls[0][0].body).toContain(
      '&lt;img src=x onerror=alert(1)&gt; O&#39;Neil &amp; Co',
    );
    expect(outboxWriter.savePending.mock.calls[0][0].body).not.toContain('<img');
    expect(logger.warn).not.toHaveBeenCalled();
    expect(logger.log).not.toHaveBeenCalled();
  });

  it('preserves mustChangePassword, tcKimlik, phone, and address when updating an existing user', async () => {
    const { useCase, userRepository } = createHarness();
    const departmentId = '11111111-1111-4111-8111-111111111111';
    const createdAt = new Date('2026-10-01T08:00:00.000Z');
    const lastLogin = new Date('2026-11-10T08:00:00.000Z');
    const existing = new User(
      'student-user-1',
      departmentId,
      new Email('old@example.edu'),
      'existing-hash',
      new Role(UserRole.STUDENT),
      'Old',
      'Name',
      '20220001',
      'profile-photos/student.png',
      true,
      lastLogin,
      createdAt,
      createdAt,
      true,
      '12345678901',
      '05551112233',
      'Konya / Selçuklu',
    );
    userRepository.findByDepartmentAndStudentNumber.mockResolvedValue(existing);

    const csv = Buffer.from(
      `email,role,firstName,lastName,studentNumber,department\nnew@example.edu,STUDENT,Ada,Lovelace,20220001,${departmentId}`,
    );
    const result = await useCase.execute(csv);

    expect(result).toEqual({ imported: 1, errors: [] });
    expect(userRepository.update).toHaveBeenCalledWith(expect.objectContaining({
      id: 'student-user-1',
      email: expect.objectContaining({ value: 'new@example.edu' }),
      firstName: 'Ada',
      lastName: 'Lovelace',
      mustChangePassword: true,
      tcKimlik: '12345678901',
      phone: '05551112233',
      address: 'Konya / Selçuklu',
      profilePhotoPath: 'profile-photos/student.png',
      lastLogin,
    }));
  });
});
