import { describe, expect, it, vi } from 'vitest';
import { TypeOrmAcademicApplicationQueryRepository } from './typeorm-academic-application-query.repository';

function createAdapter() {
  const internships = { findOne: vi.fn() };
  const documents = { find: vi.fn() };
  const history = { find: vi.fn() };
  const repository = new TypeOrmAcademicApplicationQueryRepository(
    internships as never,
    documents as never,
    history as never,
  );
  return { repository, internships, documents, history };
}

describe('TypeOrmAcademicApplicationQueryRepository', () => {
  it('loads an internship with the existing application-detail relations', async () => {
    const { repository, internships } = createAdapter();
    const record = { id: 'internship-1' };
    internships.findOne.mockResolvedValue(record);

    await expect(repository.findInternshipWithDetails('internship-1')).resolves.toBe(record);
    expect(internships.findOne).toHaveBeenCalledWith({
      where: { id: 'internship-1' },
      relations: { student: true, company: true, department: true },
    });
  });

  it('loads documents with document type, newest upload first', async () => {
    const { repository, documents } = createAdapter();
    const rows = [{ id: 'document-1' }];
    documents.find.mockResolvedValue(rows);

    await expect(repository.findDocuments('internship-1')).resolves.toBe(rows);
    expect(documents.find).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1' },
      relations: { documentType: true },
      order: { uploadedAt: 'DESC' },
    });
  });

  it('loads status history oldest first', async () => {
    const { repository, history } = createAdapter();
    const rows = [{ fromStatus: 'DRAFT', toStatus: 'APPLIED' }];
    history.find.mockResolvedValue(rows);

    await expect(repository.findStatusHistory('internship-1')).resolves.toBe(rows);
    expect(history.find).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1' },
      order: { changedAt: 'ASC' },
    });
  });
});
