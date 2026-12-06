import { describe, expect, it, vi } from 'vitest';
import { Internship } from '../../domain/entities/internship.entity';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { InternshipEntity } from '../database/entities/internship.entity';
import { InternshipMapper } from './internship.mapper';
import { InternshipRepository } from '../repositories/internship.repository';

function createPersistedInternship(overrides: Partial<InternshipEntity> = {}): InternshipEntity {
  return {
    id: 'internship-1',
    departmentId: 'department-1',
    studentId: 'student-1',
    companyId: 'company-1',
    termId: 'term-1',
    status: InternshipStatus.DRAFT,
    startDate: new Date('2026-03-01T00:00:00.000Z'),
    endDate: new Date('2026-03-30T00:00:00.000Z'),
    isRemote: null as unknown as boolean,
    isPaidInternship: false,
    scope: null,
    scopeOtherNote: null,
    employerTokenStatusCache: 'USED',
    academicNote: null,
    supervisor: null,
    supervisorEmail: 'separate-supervisor@example.test',
    gradingData: { attendance: 'A' },
    locked: false,
    approvedAt: null,
    approvedBy: null,
    employerApprovalIp: null,
    employerApprovalTimestamp: null,
    commissionApprovalUserId: null,
    commissionApprovalTimestamp: null,
    employerLogsApprovedAt: null,
    academicFinalizedAt: null,
    academicFinalizedBy: null,
    createdAt: new Date('2026-02-01T00:00:00.000Z'),
    updatedAt: new Date('2026-02-02T00:00:00.000Z'),
    department: null as never,
    student: null as never,
    company: null as never,
    term: null,
    ...overrides,
  };
}

describe('InternshipMapper persistence behavior', () => {
  it('preserves current explicit false/null defaults and the fields represented by the domain', () => {
    const domain = InternshipMapper.toDomain(createPersistedInternship());
    const persisted = InternshipMapper.toPersistence(domain);

    expect(domain.isRemote).toBe(false);
    expect(domain.scope).toBeNull();
    expect(domain.scopeOtherNote).toBeNull();
    expect(domain.supervisor).toBeNull();
    expect(domain.academicNote).toBeNull();
    expect(persisted.isRemote).toBe(false);
    expect(persisted.scope).toBeNull();
    expect(persisted.scopeOtherNote).toBeNull();
    expect(persisted.supervisor).toBeNull();
    expect(persisted.academicNote).toBeNull();
    expect(persisted.gradingData).toEqual({ attendance: 'A' });

    expect(domain.isPaidInternship).toBe(false);
    expect(persisted.isPaidInternship).toBe(false);
    expect(domain).not.toHaveProperty('termId');
    expect(domain).not.toHaveProperty('employerTokenStatusCache');
    expect(persisted.termId).toBeUndefined();
    expect(persisted.employerTokenStatusCache).toBeUndefined();
  });

  it('currently sends null supervisorEmail to TypeORM update when the mapped domain has no supervisor', async () => {
    const persistedEntity = createPersistedInternship();
    const typeormRepository = {
      update: vi.fn().mockResolvedValue({ affected: 1 }),
      findOne: vi.fn().mockResolvedValue(persistedEntity),
    };
    const repository = new InternshipRepository(typeormRepository as never);
    const domain = InternshipMapper.toDomain(persistedEntity);

    await repository.update(domain);

    expect(typeormRepository.update).toHaveBeenCalledWith(
      { id: 'internship-1' },
      expect.objectContaining({
        supervisor: null,
        supervisorEmail: null,
        isRemote: false,
        scope: null,
        scopeOtherNote: null,
        academicNote: null,
      }),
    );
  });

  it('retains optional domain fields across Internship.update and toPersistence roundtrips', () => {
    const persistedEntity = createPersistedInternship({
      status: InternshipStatus.APPROVED_PENDING_SGK,
      isRemote: true,
      scope: ['backend'],
      scopeOtherNote: 'API design',
      academicNote: 'Approved with note',
      supervisor: {
        fullName: 'Lead Eng',
        branch: 'Software',
        title: 'Manager',
        email: 'lead@company.test',
      },
      academicFinalizedAt: new Date('2026-03-31T00:00:00.000Z'),
      academicFinalizedBy: 'academic-9',
    });

    const domain = InternshipMapper.toDomain(persistedEntity);
    const updated = Internship.update(domain, {
      status: InternshipStatus.ONGOING,
      updatedAt: new Date('2026-03-05T00:00:00.000Z'),
    });
    const roundtripped = InternshipMapper.toPersistence(updated);

    expect(roundtripped.status).toBe(InternshipStatus.ONGOING);
    expect(roundtripped.isRemote).toBe(true);
    expect(roundtripped.scope).toEqual(['backend']);
    expect(roundtripped.scopeOtherNote).toBe('API design');
    expect(roundtripped.academicNote).toBe('Approved with note');
    expect(roundtripped.supervisor).toEqual({
      fullName: 'Lead Eng',
      branch: 'Software',
      title: 'Manager',
      email: 'lead@company.test',
    });
    expect(roundtripped.supervisorEmail).toBe('lead@company.test');
    expect(roundtripped.academicFinalizedAt).toEqual(new Date('2026-03-31T00:00:00.000Z'));
    expect(roundtripped.academicFinalizedBy).toBe('academic-9');
  });
});
