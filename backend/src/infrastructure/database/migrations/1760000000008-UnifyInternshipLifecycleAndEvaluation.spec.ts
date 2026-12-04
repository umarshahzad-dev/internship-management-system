import { describe, expect, it, vi } from 'vitest';
import { UnifyInternshipLifecycleAndEvaluation1760000000008 } from './1760000000008-UnifyInternshipLifecycleAndEvaluation';

describe('UnifyInternshipLifecycleAndEvaluation1760000000008 unit behavior', () => {
  it('wraps up() in a transaction when none is active and commits cleanly', async () => {
    const queryRunner = {
      isTransactionActive: false,
      startTransaction: vi.fn().mockResolvedValue(undefined),
      commitTransaction: vi.fn().mockResolvedValue(undefined),
      rollbackTransaction: vi.fn().mockResolvedValue(undefined),
      query: vi.fn().mockResolvedValue([]),
    };

    const migration = new UnifyInternshipLifecycleAndEvaluation1760000000008();
    await migration.up(queryRunner as never);

    expect(queryRunner.startTransaction).toHaveBeenCalledOnce();
    expect(queryRunner.commitTransaction).toHaveBeenCalledOnce();
    expect(queryRunner.rollbackTransaction).not.toHaveBeenCalled();
    expect(queryRunner.query).toHaveBeenCalled();
  });

  it('rolls back on failure when managing its own transaction', async () => {
    const queryRunner = {
      isTransactionActive: false,
      startTransaction: vi.fn().mockResolvedValue(undefined),
      commitTransaction: vi.fn().mockResolvedValue(undefined),
      rollbackTransaction: vi.fn().mockResolvedValue(undefined),
      query: vi.fn().mockRejectedValueOnce(new Error('SQL boom')),
    };

    const migration = new UnifyInternshipLifecycleAndEvaluation1760000000008();
    await expect(migration.up(queryRunner as never)).rejects.toThrow('SQL boom');

    expect(queryRunner.rollbackTransaction).toHaveBeenCalledOnce();
    expect(queryRunner.commitTransaction).not.toHaveBeenCalled();
  });

  it('refuses down() rollback when historical superseded employer evaluations exist', async () => {
    const queryRunner = {
      isTransactionActive: false,
      startTransaction: vi.fn().mockResolvedValue(undefined),
      commitTransaction: vi.fn().mockResolvedValue(undefined),
      rollbackTransaction: vi.fn().mockResolvedValue(undefined),
      query: vi.fn().mockResolvedValueOnce([{ '?column?': 1 }]),
    };

    const migration = new UnifyInternshipLifecycleAndEvaluation1760000000008();
    await expect(migration.down(queryRunner as never)).rejects.toThrow(
      /superseded employer_evaluations/,
    );
    expect(queryRunner.rollbackTransaction).toHaveBeenCalledOnce();
    expect(queryRunner.commitTransaction).not.toHaveBeenCalled();
  });

  it('executes down() cleanly and restores unconditional constraint when no superseded/duplicate evaluations exist', async () => {
    const queryRunner = {
      isTransactionActive: false,
      startTransaction: vi.fn().mockResolvedValue(undefined),
      commitTransaction: vi.fn().mockResolvedValue(undefined),
      rollbackTransaction: vi.fn().mockResolvedValue(undefined),
      query: vi.fn().mockResolvedValue([]),
    };

    const migration = new UnifyInternshipLifecycleAndEvaluation1760000000008();
    await migration.down(queryRunner as never);
    expect(queryRunner.commitTransaction).toHaveBeenCalledOnce();
    expect(queryRunner.query).toHaveBeenCalledWith(
      expect.stringContaining('ADD CONSTRAINT uq_employer_evaluation_internship UNIQUE (internship_id)'),
    );
  });
});
