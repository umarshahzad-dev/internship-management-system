import { describe, expect, it, vi } from 'vitest';
import { TypeOrmStudentApplicationDocumentRepository } from './typeorm-student-application-document.repository';

function createAdapter() {
  const internships = { findOne: vi.fn() };
  const documentTypes = { findOne: vi.fn() };
  const documents = { findOne: vi.fn(), create: vi.fn(), save: vi.fn(), delete: vi.fn() };
  const repository = new TypeOrmStudentApplicationDocumentRepository(
    internships as never,
    documentTypes as never,
    documents as never,
  );
  return { repository, internships, documentTypes, documents };
}

describe('TypeOrmStudentApplicationDocumentRepository', () => {
  it('loads internships and document types by id', async () => {
    const { repository, internships, documentTypes } = createAdapter();
    const internship = { id: 'internship-1' };
    const documentType = { id: 'type-1' };
    internships.findOne.mockResolvedValue(internship);
    documentTypes.findOne.mockResolvedValue(documentType);

    await expect(repository.findInternship('internship-1')).resolves.toBe(internship);
    await expect(repository.findDocumentType('type-1')).resolves.toBe(documentType);
    expect(internships.findOne).toHaveBeenCalledWith({ where: { id: 'internship-1' } });
    expect(documentTypes.findOne).toHaveBeenCalledWith({ where: { id: 'type-1' } });
  });

  it('selects the latest document version for the internship and type', async () => {
    const { repository, documents } = createAdapter();
    const existing = { versionNumber: 3 };
    documents.findOne.mockResolvedValue(existing);

    await expect(repository.findLatestDocument('internship-1', 'type-1')).resolves.toBe(existing);
    expect(documents.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1', documentTypeId: 'type-1' },
      order: { versionNumber: 'DESC' },
    });
  });

  it('creates and saves the supplied entity without remapping fields', async () => {
    const { repository, documents } = createAdapter();
    const document = { id: 'document-1', filePath: 'application-documents/file.pdf' };
    documents.create.mockReturnValue(document);
    documents.save.mockResolvedValue(document);

    expect(repository.createDocument({} as never)).toBe(document);
    expect(documents.create).toHaveBeenCalledWith({});
    await expect(repository.saveDocument(document as never)).resolves.toBe(document);
    expect(documents.save).toHaveBeenCalledWith(document);
  });

  it('scopes a document lookup by both document and internship ids', async () => {
    const { repository, documents } = createAdapter();
    const document = { id: 'document-1', filePath: 'file.pdf' };
    documents.findOne.mockResolvedValue(document);

    await expect(repository.findDocument('document-1', 'internship-1')).resolves.toBe(document);
    expect(documents.findOne).toHaveBeenCalledWith({
      where: { id: 'document-1', internshipId: 'internship-1' },
    });
  });

  it('deletes by document id after the service has performed the scoped lookup', async () => {
    const { repository, documents } = createAdapter();
    documents.delete.mockResolvedValue({ affected: 1 });

    await expect(repository.deleteDocument('document-1')).resolves.toBeUndefined();
    expect(documents.delete).toHaveBeenCalledWith({ id: 'document-1' });
  });
});
