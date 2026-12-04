import { IsNull } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { SgkStatus } from '../../domain/enums/sgk-status.enum';
import { UserRole } from '../../domain/value-objects/role.vo';
import { TypeOrmStudentFileReader } from './typeorm-student-file-reader';

describe('TypeOrmStudentFileReader', () => {
  it('loads a student with the same role and department relation', async () => {
    const users = { findOne: vi.fn().mockResolvedValue({ id: 'student-1' }) };
    const reader = new TypeOrmStudentFileReader(
      users as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await reader.findStudent('student-1');

    expect(users.findOne).toHaveBeenCalledWith({
      where: { id: 'student-1', role: UserRole.STUDENT },
      relations: { department: true },
    });
  });

  it('loads internships for the student with companies in descending start-date order', async () => {
    const internships = { find: vi.fn().mockResolvedValue([]) };
    const reader = new TypeOrmStudentFileReader(
      {} as never,
      internships as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await reader.findInternships('student-1');

    expect(internships.find).toHaveBeenCalledWith({
      where: { studentId: 'student-1' },
      relations: { company: true },
      order: { startDate: 'DESC' },
    });
  });

  it('loads all internship details using the existing filters and sort order', async () => {
    const documents = { find: vi.fn().mockResolvedValue([{ id: 'document-1' }]) };
    const history = { find: vi.fn().mockResolvedValue([{ toStatus: InternshipStatus.COMPLETED }]) };
    const sgk = { findOne: vi.fn().mockResolvedValue({ status: SgkStatus.ACTIVE }) };
    const evaluations = { findOne: vi.fn().mockResolvedValue({ id: 'evaluation-1' }) };
    const grades = { findOne: vi.fn().mockResolvedValue({ id: 'grade-1' }) };
    const reader = new TypeOrmStudentFileReader(
      {} as never,
      {} as never,
      documents as never,
      history as never,
      sgk as never,
      evaluations as never,
      grades as never,
    );

    const result = await reader.findInternshipDetails('internship-1');

    expect(documents.find).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1' },
      relations: { documentType: true },
      order: { uploadedAt: 'DESC' },
    });
    expect(history.find).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1' },
      order: { changedAt: 'ASC' },
    });
    expect(sgk.findOne).toHaveBeenCalledWith({ where: { internshipId: 'internship-1' } });
    expect(evaluations.findOne).toHaveBeenCalledWith({
      where: { internshipId: 'internship-1', supersededAt: IsNull() },
    });
    expect(grades.findOne).toHaveBeenCalledWith({ where: { internshipId: 'internship-1' } });
    expect(result).toEqual({
      documents: [{ id: 'document-1' }],
      history: [{ toStatus: InternshipStatus.COMPLETED }],
      sgkStatus: SgkStatus.ACTIVE,
      evaluation: { id: 'evaluation-1' },
      finalGrade: { id: 'grade-1' },
    });
  });
});
