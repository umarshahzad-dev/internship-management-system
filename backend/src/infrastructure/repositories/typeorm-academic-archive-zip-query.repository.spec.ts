import { describe, expect, it, vi } from 'vitest';
import { IsNull } from 'typeorm';
import { TypeOrmAcademicArchiveZipQueryRepository } from './typeorm-academic-archive-zip-query.repository';

function createAdapter() {
  const internships = { findOne: vi.fn() };
  const documents = { find: vi.fn() };
  const evaluations = { findOne: vi.fn() };
  const repository = new TypeOrmAcademicArchiveZipQueryRepository(
    internships as never,
    documents as never,
    evaluations as never,
  );
  return { repository, internships, documents, evaluations };
}

describe('TypeOrmAcademicArchiveZipQueryRepository', () => {
  it('loads an internship with its student and company', async () => {
    const { repository, internships } = createAdapter();
    const record = { id: 'internship-1' };
    internships.findOne.mockResolvedValue(record);

    await expect(repository.findInternshipWithStudentAndCompany('internship-1')).resolves.toBe(record);
    expect(internships.findOne).toHaveBeenCalledWith({
      where: { id: 'internship-1' },
      relations: { student: true, company: true },
    });
  });

  it('loads documents with their document type and leaves database ordering unspecified', async () => {
    const { repository, documents } = createAdapter();
    const rows = [{ id: 'document-1' }];
    documents.find.mockResolvedValue(rows);

    await expect(repository.findDocuments('internship-1')).resolves.toBe(rows);
    expect(documents.find).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1' },
      relations: { documentType: true },
    });
  });

  it('loads only the active non-superseded evaluation by internship id', async () => {
    const { repository, evaluations } = createAdapter();
    const evaluation = { scannedSicilFisiPath: 'evaluation/scan.pdf' };
    evaluations.findOne.mockResolvedValue(evaluation);

    await expect(repository.findEvaluation('internship-1')).resolves.toBe(evaluation);
    expect(evaluations.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1', supersededAt: IsNull() },
    });
  });
});
