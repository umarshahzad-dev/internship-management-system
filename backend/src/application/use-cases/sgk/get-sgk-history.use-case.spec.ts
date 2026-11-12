import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { SgkStatus } from '../../../domain/enums/sgk-status.enum';
import { GetSgkHistoryUseCase } from './get-sgk-history.use-case';

const tracking = { id: 'sgk-1', internshipId: 'internship-1' };
const internship = { id: 'internship-1', departmentId: 'department-1' };
const history = [{
  id: 'history-1',
  sgkTrackingId: 'sgk-1',
  fromStatus: SgkStatus.PENDING,
  toStatus: SgkStatus.APPROVED,
  changedBy: 'admin-1',
  changedAt: new Date('2026-11-12T10:30:00.000Z'),
}];

const createUseCase = (overrides: {
  foundTracking?: unknown;
  foundInternship?: unknown;
  history?: unknown[];
} = {}) => {
  const foundTracking = 'foundTracking' in overrides ? overrides.foundTracking : tracking;
  const foundInternship = 'foundInternship' in overrides ? overrides.foundInternship : internship;
  const historyItems = 'history' in overrides ? overrides.history : history;
  const trackingRepository = { findById: vi.fn().mockResolvedValue(foundTracking) };
  const internshipRepository = { findById: vi.fn().mockResolvedValue(foundInternship) };
  const historyRepository = { findBySgkTracking: vi.fn().mockResolvedValue(historyItems) };
  return {
    useCase: new GetSgkHistoryUseCase(
      trackingRepository as never,
      historyRepository as never,
      internshipRepository as never,
    ),
    trackingRepository,
    internshipRepository,
    historyRepository,
  };
};

describe('GetSgkHistoryUseCase', () => {
  it('checks tracking and internship department before returning ISO history projection', async () => {
    const { useCase, trackingRepository, internshipRepository, historyRepository } = createUseCase();

    await expect(useCase.execute('sgk-1', 'department-1')).resolves.toEqual([{
      id: 'history-1',
      sgkTrackingId: 'sgk-1',
      fromStatus: SgkStatus.PENDING,
      toStatus: SgkStatus.APPROVED,
      changedBy: 'admin-1',
      changedAt: '2026-11-12T10:30:00.000Z',
    }]);
    expect(trackingRepository.findById).toHaveBeenCalledWith('sgk-1');
    expect(internshipRepository.findById).toHaveBeenCalledWith('internship-1');
    expect(historyRepository.findBySgkTracking).toHaveBeenCalledWith('sgk-1');
    expect(trackingRepository.findById.mock.invocationCallOrder[0])
      .toBeLessThan(internshipRepository.findById.mock.invocationCallOrder[0]);
    expect(internshipRepository.findById.mock.invocationCallOrder[0])
      .toBeLessThan(historyRepository.findBySgkTracking.mock.invocationCallOrder[0]);
  });

  it('preserves missing tracking behavior and does not continue repository reads', async () => {
    const { useCase, internshipRepository, historyRepository } = createUseCase({ foundTracking: null });

    await expect(useCase.execute('missing', 'department-1')).rejects.toMatchObject(
      new DomainException('NOT_FOUND', 'SGK tracking not found', 404),
    );
    expect(internshipRepository.findById).not.toHaveBeenCalled();
    expect(historyRepository.findBySgkTracking).not.toHaveBeenCalled();
  });

  it('preserves missing internship behavior and does not query history', async () => {
    const { useCase, historyRepository } = createUseCase({ foundInternship: null });

    await expect(useCase.execute('sgk-1', 'department-1')).rejects.toMatchObject(
      new DomainException('NOT_FOUND', 'Internship not found', 404),
    );
    expect(historyRepository.findBySgkTracking).not.toHaveBeenCalled();
  });

  it('preserves department ownership denial before reading history', async () => {
    const { useCase, historyRepository } = createUseCase({
      foundInternship: { id: 'internship-1', departmentId: 'department-2' },
    });

    await expect(useCase.execute('sgk-1', 'department-1')).rejects.toMatchObject(
      new DomainException('FORBIDDEN', 'Academic cannot view SGK history of other departments', 403),
    );
    expect(historyRepository.findBySgkTracking).not.toHaveBeenCalled();
  });
});
