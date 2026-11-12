import { describe, expect, it, vi } from 'vitest';
import { IsNull } from 'typeorm';
import { DocumentSource } from '../../domain/enums/document-source.enum';
import { TypeOrmStudentInternshipSubmissionQueryRepository } from './typeorm-student-internship-submission-query.repository';

function createAdapter() {
  const internships = { findOne: vi.fn() };
  const documentTypes = { find: vi.fn() };
  const documents = { find: vi.fn() };
  const holidays = { find: vi.fn() };
  const departments = { findOne: vi.fn() };
  const repository = new TypeOrmStudentInternshipSubmissionQueryRepository(
    internships as never,
    documentTypes as never,
    documents as never,
    holidays as never,
    departments as never,
  );
  return { repository, internships, documentTypes, documents, holidays, departments };
}

describe('TypeOrmStudentInternshipSubmissionQueryRepository', () => {
  it('loads the internship by id without relations', async () => {
    const { repository, internships } = createAdapter();
    const internship = { id: 'internship-1' };
    internships.findOne.mockResolvedValue(internship);

    await expect(repository.findInternship('internship-1')).resolves.toBe(internship);
    expect(internships.findOne).toHaveBeenCalledWith({ where: { id: 'internship-1' } });
  });

  it('selects required external-upload document types for the department', async () => {
    const { repository, documentTypes } = createAdapter();
    const types = [{ id: 'type-1', name: 'Required' }];
    documentTypes.find.mockResolvedValue(types);

    await expect(repository.findRequiredDocumentTypes('department-1')).resolves.toBe(types);
    expect(documentTypes.find).toHaveBeenCalledWith({
      where: {
        departmentId: 'department-1',
        source: DocumentSource.EXTERNAL_UPLOAD,
        isRequired: true,
      },
    });
  });

  it('loads uploaded document rows by internship id', async () => {
    const { repository, documents } = createAdapter();
    const rows = [{ documentTypeId: 'type-1' }];
    documents.find.mockResolvedValue(rows);

    await expect(repository.findUploadedDocuments('internship-1')).resolves.toBe(rows);
    expect(documents.find).toHaveBeenCalledWith({ where: { internshipId: 'internship-1' } });
  });

  it('loads department and global holidays without adding order', async () => {
    const { repository, holidays } = createAdapter();
    const rows = [{ holidayDate: new Date('2026-03-01T00:00:00.000Z') }];
    holidays.find.mockResolvedValue(rows);

    await expect(repository.findHolidays('department-1')).resolves.toBe(rows);
    expect(holidays.find).toHaveBeenCalledWith({
      where: [{ departmentId: 'department-1' }, { departmentId: IsNull() }],
    });
  });

  it('loads department working-day limits by id', async () => {
    const { repository, departments } = createAdapter();
    const rules = { minInternshipDays: 20, maxInternshipDays: 60 };
    departments.findOne.mockResolvedValue(rules);

    await expect(repository.findDepartmentRules('department-1')).resolves.toBe(rules);
    expect(departments.findOne).toHaveBeenCalledWith({ where: { id: 'department-1' } });
  });
});
