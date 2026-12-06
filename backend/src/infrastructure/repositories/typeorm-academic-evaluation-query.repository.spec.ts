import { describe, expect, it, vi } from 'vitest';
import { IsNull } from 'typeorm';
import { TypeOrmAcademicEvaluationQueryRepository } from './typeorm-academic-evaluation-query.repository';

function createAdapter() {
  const internships = { findOne: vi.fn() };
  const dailyLogs = { find: vi.fn() };
  const evaluations = { findOne: vi.fn() };
  const documents = { find: vi.fn() };
  const repository = new TypeOrmAcademicEvaluationQueryRepository(
    internships as never,
    dailyLogs as never,
    evaluations as never,
    documents as never,
  );
  return { repository, internships, dailyLogs, evaluations, documents };
}

describe('TypeOrmAcademicEvaluationQueryRepository', () => {
  it('loads internship details with the existing relations', async () => {
    const { repository, internships } = createAdapter();
    const record = { id: 'internship-1' };
    internships.findOne.mockResolvedValue(record);

    await expect(repository.findInternshipWithDetails('internship-1')).resolves.toBe(record);
    expect(internships.findOne).toHaveBeenCalledWith({
      where: { id: 'internship-1' },
      relations: { student: true, company: true, department: true },
    });
  });

  it('loads a plain internship for the scanned-file department check', async () => {
    const { repository, internships } = createAdapter();
    const record = { id: 'internship-1', departmentId: 'department-1' };
    internships.findOne.mockResolvedValue(record);

    await expect(repository.findInternship('internship-1')).resolves.toBe(record);
    expect(internships.findOne).toHaveBeenCalledWith({ where: { id: 'internship-1' } });
  });

  it('loads logs in ascending log-date order', async () => {
    const { repository, dailyLogs } = createAdapter();
    const rows = [{ id: 'log-1' }];
    dailyLogs.find.mockResolvedValue(rows);

    await expect(repository.findLogs('internship-1')).resolves.toBe(rows);
    expect(dailyLogs.find).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1' },
      order: { logDate: 'ASC' },
    });
  });

  it('loads the active non-superseded evaluation by internship id', async () => {
    const { repository, evaluations } = createAdapter();
    const row = { internshipId: 'internship-1' };
    evaluations.findOne.mockResolvedValue(row);

    await expect(repository.findEvaluation('internship-1')).resolves.toBe(row);
    expect(evaluations.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1', supersededAt: IsNull() },
    });
  });

  it('loads internship documents with their document types', async () => {
    const { repository, documents } = createAdapter();
    const rows = [{ id: 'document-1' }];
    documents.find.mockResolvedValue(rows);

    await expect(repository.findDocuments('internship-1')).resolves.toBe(rows);
    expect(documents.find).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1' },
      relations: { documentType: true },
    });
  });
});
