import { Internship } from '../../domain/entities/internship.entity';
import { InternshipEntity } from '../database/entities/internship.entity';

export class InternshipMapper {
  static toDomain(entity: InternshipEntity): Internship {
    return new Internship(
      entity.id,
      entity.departmentId,
      entity.studentId,
      entity.companyId,
      entity.status,
      new Date(entity.startDate),
      new Date(entity.endDate),
      entity.gradingData,
      entity.locked,
      entity.approvedAt,
      entity.approvedBy,
      entity.createdAt,
      entity.updatedAt,
      entity.employerApprovalIp,
      entity.employerApprovalTimestamp,
      entity.commissionApprovalUserId,
      entity.commissionApprovalTimestamp,
      entity.employerLogsApprovedAt,
      entity.academicFinalizedAt,
      entity.academicFinalizedBy,
      entity.isRemote ?? false,
      entity.scope ?? null,
      entity.scopeOtherNote ?? null,
      entity.supervisor ?? null,
      entity.academicNote ?? null,
      entity.isPaidInternship !== false,
    );
  }

  static toPersistence(domain: Internship): InternshipEntity {
    const entity = new InternshipEntity();
    entity.id = domain.id;
    entity.departmentId = domain.departmentId;
    entity.studentId = domain.studentId;
    entity.companyId = domain.companyId;
    entity.status = domain.status;
    entity.startDate = domain.startDate;
    entity.endDate = domain.endDate;
    entity.isRemote = domain.isRemote;
    entity.isPaidInternship = domain.isPaidInternship;
    entity.scope = domain.scope;
    entity.scopeOtherNote = domain.scopeOtherNote;
    entity.supervisor = domain.supervisor;
    entity.supervisorEmail = domain.supervisor?.email || null;
    entity.academicNote = domain.academicNote;
    entity.gradingData = domain.gradingData;
    entity.locked = domain.locked;
    entity.approvedAt = domain.approvedAt;
    entity.approvedBy = domain.approvedBy;
    entity.employerApprovalIp = domain.employerApprovalIp;
    entity.employerApprovalTimestamp = domain.employerApprovalTimestamp;
    entity.commissionApprovalUserId = domain.commissionApprovalUserId;
    entity.commissionApprovalTimestamp = domain.commissionApprovalTimestamp;
    entity.employerLogsApprovedAt = domain.employerLogsApprovedAt;
    entity.academicFinalizedAt = domain.academicFinalizedAt;
    entity.academicFinalizedBy = domain.academicFinalizedBy;
    entity.createdAt = domain.createdAt;
    entity.updatedAt = domain.updatedAt;
    return entity;
  }
}
