import { describe, expect, it, vi } from 'vitest';
import { IsNull } from 'typeorm';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { TypeOrmStudentInternshipQueryRepository } from './typeorm-student-internship-query.repository';

function createAdapter() {
  const internships = { findOne: vi.fn(), findAndCount: vi.fn() };
  const holidays = { find: vi.fn() };
  const documents = { find: vi.fn() };
  const history = { find: vi.fn() };
  const evaluations = { findOne: vi.fn() };
  const tokens = { findOne: vi.fn() };
  const sgkTracking = { findOne: vi.fn() };
  const repository = new TypeOrmStudentInternshipQueryRepository(
    internships as never,
    holidays as never,
    documents as never,
    history as never,
    evaluations as never,
    tokens as never,
    sgkTracking as never,
  );
  return { repository, internships, holidays, documents, history, evaluations, tokens, sgkTracking };
}

describe('TypeOrmStudentInternshipQueryRepository', () => {
  it('loads the company relation for the existing company-name lookup', async () => {
    const { repository, internships } = createAdapter();
    const record = { id: 'internship-1' };
    internships.findOne.mockResolvedValue(record);

    await expect(repository.findForCompanyName('internship-1')).resolves.toBe(record);
    expect(internships.findOne).toHaveBeenCalledWith({
      where: { id: 'internship-1' }, relations: { company: true },
    });
  });

  it('keeps student list filters, company relation, order, count, and pagination', async () => {
    const { repository, internships } = createAdapter();
    const items = [{ id: 'internship-1' }];
    internships.findAndCount.mockResolvedValue([items, 4]);

    await expect(repository.findPage('student-1', 20, 10)).resolves.toEqual({ items, total: 4 });
    expect(internships.findAndCount).toHaveBeenCalledWith({
      where: { studentId: 'student-1' },
      relations: { company: true },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: 20,
      take: 10,
    });
  });

  it('loads the existing detail relations', async () => {
    const { repository, internships } = createAdapter();
    const record = { id: 'internship-1' };
    internships.findOne.mockResolvedValue(record);

    await expect(repository.findDetail('internship-1')).resolves.toBe(record);
    expect(internships.findOne).toHaveBeenCalledWith({
      where: { id: 'internship-1' },
      relations: { company: true, student: true, department: true },
    });
  });

  it('loads department and global holidays without adding an order', async () => {
    const { repository, holidays } = createAdapter();
    const rows = [{ holidayDate: new Date('2026-01-01') }];
    holidays.find.mockResolvedValue(rows);

    await expect(repository.findHolidays('department-1')).resolves.toBe(rows);
    const query = holidays.find.mock.calls[0][0];
    expect(query.where[0]).toEqual({ departmentId: 'department-1' });
    expect(query.where[1].departmentId).toBeDefined();
    expect(query.order).toBeUndefined();
  });

  it('loads latest documents and oldest-first status history', async () => {
    const { repository, documents, history } = createAdapter();
    const docs = [{ id: 'document-1' }];
    const events = [{ id: 'history-1' }];
    documents.find.mockResolvedValue(docs);
    history.find.mockResolvedValue(events);

    await expect(repository.findDocuments('internship-1')).resolves.toBe(docs);
    expect(documents.find).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1' },
      relations: { documentType: true },
      order: { uploadedAt: 'DESC' },
    });
    await expect(repository.findStatusHistory('internship-1')).resolves.toBe(events);
    expect(history.find).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1' }, order: { changedAt: 'ASC' },
    });
  });

  it('reads evaluation and latest evaluation token with the existing query shape', async () => {
    const { repository, evaluations, tokens } = createAdapter();
    const evaluation = { employerName: 'Employer' };
    const token = { isUsed: false };
    evaluations.findOne.mockResolvedValue(evaluation);
    tokens.findOne.mockResolvedValue(token);

    await expect(repository.findEvaluation('internship-1')).resolves.toBe(evaluation);
    expect(evaluations.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1', supersededAt: IsNull() },
    });
    await expect(repository.findLatestEvaluationToken('internship-1', EmployerTokenType.EVALUATION))
      .resolves.toBe(token);
    expect(tokens.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1', tokenType: EmployerTokenType.EVALUATION },
      order: { createdAt: 'DESC' },
    });
  });

  it('reads sgkStatus when sgkTracking repository is bound', async () => {
    const { repository, sgkTracking } = createAdapter();
    sgkTracking.findOne.mockResolvedValue({ status: 'ACTIVE' });
    await expect(repository.findSgkStatus('internship-1')).resolves.toBe('ACTIVE');
  });
});
