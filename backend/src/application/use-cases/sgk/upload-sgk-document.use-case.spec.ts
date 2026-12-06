import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { SgkTracking } from '../../../domain/entities/sgk-tracking.entity';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { UploadSgkDocumentUseCase } from './upload-sgk-document.use-case';
import { UploadedFileInput } from '../../types/uploaded-file.input';

const makeTracking = (status = SgkStatus.PENDING) => new SgkTracking(
  'sgk-1', 'internship-1', status, 'documents/old.pdf',
  new Date('2026-01-01T00:00:00.000Z'), new Date('2026-01-02T00:00:00.000Z'),
);

const makeFile = (overrides: Partial<UploadedFileInput> = {}) => ({
  fieldname: 'file', originalname: 'document.PDF', encoding: '7bit',
  mimetype: 'application/pdf', buffer: Buffer.from('%PDF-1.4\npdf-data'), size: 17,
  ...overrides,
}) as UploadedFileInput;

const setup = (options: {
  tracking?: SgkTracking | null;
  internship?: { id: string; departmentId: string } | null;
  updateError?: Error;
  historyError?: Error;
} = {}) => {
  const tracking = 'tracking' in options ? options.tracking : makeTracking();
  const sgkRepository = {
    findById: vi.fn().mockResolvedValue(tracking),
    update: vi.fn().mockImplementation(async (value: SgkTracking) => {
      if (options.updateError) throw options.updateError;
      return value;
    }),
  };
  const internshipRepository = {
    findById: vi.fn().mockResolvedValue('internship' in options
      ? options.internship
      : { id: 'internship-1', departmentId: 'department-1' }),
  };
  const historyRepository = {
    create: vi.fn().mockImplementation(async (value) => {
      if (options.historyError) throw options.historyError;
      return value;
    }),
  };
  const now = new Date('2026-11-12T10:30:00.000Z');
  const dateProvider = { now: vi.fn(() => now) };
  const fileStorage = { save: vi.fn().mockResolvedValue('stored/sgk-documents/file.pdf') };
  const useCase = new UploadSgkDocumentUseCase(
    sgkRepository as never,
    historyRepository as never,
    internshipRepository as never,
    fileStorage as never,
    dateProvider,
  );
  return { useCase, sgkRepository, internshipRepository, historyRepository, fileStorage, dateProvider, now };
};

const input = (file = makeFile()) => ({
  sgkTrackingId: 'sgk-1', userId: 'admin-1', departmentId: 'department-1', file,
});

describe('UploadSgkDocumentUseCase', () => {
  it('checks ownership, stores bytes, updates tracking, writes history, and returns the saved projection', async () => {
    const order: string[] = [];
    const fixture = setup();
    fixture.fileStorage.save.mockImplementation(async (_buffer, _directory, _filename) => {
      order.push('save');
      return 'stored/sgk-documents/new.pdf';
    });
    fixture.sgkRepository.update.mockImplementation(async (tracking) => {
      order.push('update');
      return tracking;
    });
    fixture.historyRepository.create.mockImplementation(async (history) => {
      order.push('history');
      return history;
    });

    await expect(fixture.useCase.execute(input())).resolves.toEqual({
      id: 'sgk-1',
      internshipId: 'internship-1',
      status: SgkStatus.SUBMITTED,
      documentPath: 'stored/sgk-documents/new.pdf',
    });
    expect(fixture.fileStorage.save).toHaveBeenCalledWith(
      Buffer.from('%PDF-1.4\npdf-data'),
      'sgk-documents',
      expect.stringMatching(/^[0-9a-f-]{36}\.pdf$/i),
    );
    expect(fixture.sgkRepository.update.mock.calls[0][0].status).toBe(SgkStatus.SUBMITTED);
    expect(fixture.historyRepository.create.mock.calls[0][0]).toMatchObject({
      sgkTrackingId: 'sgk-1',
      fromStatus: SgkStatus.PENDING,
      toStatus: SgkStatus.SUBMITTED,
      changedBy: 'admin-1',
      changedAt: fixture.now,
    });
    expect(order).toEqual(['save', 'update', 'history']);
  });

  it('preserves tracking and internship not-found behavior without file writes', async () => {
    const missingTracking = setup({ tracking: null });
    await expect(missingTracking.useCase.execute(input())).rejects.toMatchObject(
      new DomainException('NOT_FOUND', 'SGK tracking not found'),
    );
    expect(missingTracking.internshipRepository.findById).not.toHaveBeenCalled();
    expect(missingTracking.fileStorage.save).not.toHaveBeenCalled();

    const missingInternship = setup({ internship: null });
    await expect(missingInternship.useCase.execute(input())).rejects.toMatchObject(
      new DomainException('NOT_FOUND', 'Internship not found'),
    );
    expect(missingInternship.fileStorage.save).not.toHaveBeenCalled();
  });

  it('preserves department denial before storage access', async () => {
    const fixture = setup({ internship: { id: 'internship-1', departmentId: 'department-2' } });

    await expect(fixture.useCase.execute(input())).rejects.toMatchObject(new DomainException(
      'FORBIDDEN', 'User cannot manage SGK for other departments',
    ));
    expect(fixture.fileStorage.save).not.toHaveBeenCalled();
    expect(fixture.sgkRepository.update).not.toHaveBeenCalled();
  });

  it('preserves PDF MIME and extension validation and their error statuses', async () => {
    const invalidMime = setup();
    await expect(invalidMime.useCase.execute(input(makeFile({ mimetype: 'image/jpeg' }))))
      .rejects.toMatchObject(new DomainException('FILE_TYPE_NOT_ALLOWED', 'Unsupported file type'));
    expect(invalidMime.fileStorage.save).not.toHaveBeenCalled();

    const invalidExtension = setup();
    await expect(invalidExtension.useCase.execute(input(makeFile({ originalname: 'document.docx' }))))
      .rejects.toMatchObject(new DomainException(
        'FILE_TYPE_NOT_ALLOWED', 'File type .docx is not allowed',
      ));
    expect(invalidExtension.fileStorage.save).not.toHaveBeenCalled();
  });

  it('rejects non-PDF extensions and spoofed magic bytes before touching storage', async () => {
    const jpgExt = setup();
    const jpgFile = makeFile({ originalname: 'document.jpg', mimetype: 'application/pdf' });
    await expect(jpgExt.useCase.execute(input(jpgFile))).rejects.toMatchObject(
      new DomainException('FILE_TYPE_NOT_ALLOWED', 'File type .jpg is not allowed'),
    );
    expect(jpgExt.fileStorage.save).not.toHaveBeenCalled();

    const spoofed = setup();
    const fakePdf = makeFile({ buffer: Buffer.from('<html>evil</html>') });
    await expect(spoofed.useCase.execute(input(fakePdf))).rejects.toMatchObject({
      code: 'FILE_TYPE_NOT_ALLOWED',
    });
    expect(spoofed.fileStorage.save).not.toHaveBeenCalled();
  });

  it('preserves the current lack of a source-status gate', async () => {
    const fixture = setup({ tracking: makeTracking(SgkStatus.ACTIVE) });

    const result = await fixture.useCase.execute(input());

    expect(result.status).toBe(SgkStatus.SUBMITTED);
    expect(fixture.historyRepository.create.mock.calls[0][0].fromStatus).toBe(SgkStatus.ACTIVE);
  });

  it('preserves the stored-file outcome when tracking update fails', async () => {
    const updateError = new Error('tracking store unavailable');
    const fixture = setup({ updateError });

    await expect(fixture.useCase.execute(input())).rejects.toBe(updateError);
    expect(fixture.fileStorage.save).toHaveBeenCalledOnce();
    expect(fixture.sgkRepository.update).toHaveBeenCalledOnce();
    expect(fixture.historyRepository.create).not.toHaveBeenCalled();
  });

  it('preserves updated tracking when subsequent history persistence fails', async () => {
    const historyError = new Error('history store unavailable');
    const fixture = setup({ historyError });

    await expect(fixture.useCase.execute(input())).rejects.toBe(historyError);
    expect(fixture.fileStorage.save).toHaveBeenCalledOnce();
    expect(fixture.sgkRepository.update).toHaveBeenCalledOnce();
    expect(fixture.historyRepository.create).toHaveBeenCalledOnce();
  });
});
