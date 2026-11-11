import { describe, expect, it, vi } from 'vitest';
import { AcademicStudentHistoryService } from './academic-student-history.service';
import { UserRole } from '../../domain/value-objects/role.vo';

function createService(student: Record<string, any> | null, internships: Array<Record<string, any>> = []) {
  const userRepository = {
    findOne: vi.fn().mockResolvedValue(student),
  };
  const internshipRepository = {
    find: vi.fn().mockResolvedValue(internships),
  };

  return {
    service: new AcademicStudentHistoryService(userRepository as never, internshipRepository as never),
    userRepository,
    internshipRepository,
  };
}

describe('AcademicStudentHistoryService', () => {
  it('requires the requested student to belong to the academic department', async () => {
    const { service, userRepository, internshipRepository } = createService(null);

    await expect(service.getStudentHistory('student-1', 'department-1')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      statusCode: 404,
      message: 'Öğrenci bulunamadı veya bölümünüze ait değil',
    });

    expect(userRepository.findOne).toHaveBeenCalledWith({
      where: { id: 'student-1', departmentId: 'department-1', role: UserRole.STUDENT },
    });
    expect(internshipRepository.find).not.toHaveBeenCalled();
  });

  it('returns the existing student and newest-first internship projection', async () => {
    const student = {
      id: 'student-1',
      firstName: ' Ada ',
      lastName: ' Lovelace ',
      studentNumber: '2026001',
      email: 'ada@example.edu',
    };
    const finalizedAt = new Date('2026-08-20T10:30:00.000Z');
    const createdAt = new Date('2026-08-21T10:30:00.000Z');
    const internships = [{
      id: 'internship-1',
      company: { name: 'Example Ltd.' },
      startDate: new Date('2026-07-01T00:00:00.000Z'),
      endDate: '2026-07-30T23:59:59.999Z',
      status: 'COMPLETED',
      academicFinalizedAt: finalizedAt,
      createdAt,
    }];
    const { service, internshipRepository } = createService(student, internships);

    await expect(service.getStudentHistory('student-1', 'department-1')).resolves.toEqual({
      student: {
        id: 'student-1',
        fullName: 'Ada   Lovelace',
        studentNumber: '2026001',
        email: 'ada@example.edu',
      },
      internships: [{
        id: 'internship-1',
        companyName: 'Example Ltd.',
        startDate: '2026-07-01',
        endDate: '2026-07-30',
        status: 'COMPLETED',
        academicFinalizedAt: finalizedAt,
        createdAt,
      }],
    });
    expect(internshipRepository.find).toHaveBeenCalledWith({
      where: { studentId: 'student-1' },
      relations: { company: true },
      order: { createdAt: 'DESC' },
    });
  });

  it('keeps empty date strings for missing internship dates', async () => {
    const { service } = createService(
      { id: 'student-1', firstName: 'Ada', lastName: 'Lovelace' },
      [{ id: 'internship-1', company: { name: 'Example Ltd.' }, startDate: null, endDate: undefined }],
    );

    await expect(service.getStudentHistory('student-1', 'department-1')).resolves.toMatchObject({
      internships: [{ startDate: '', endDate: '' }],
    });
  });
});
