import { InternshipStatus } from '../enums/internship-status.enum';
import { DomainException } from '../exceptions/domain.exception';
import {
  assertInternshipTransition,
  isTerminalInternshipStatus,
} from '../policies/internship-transitions';
import { hasDateArrived } from '../policies/internship-date-range';

export type GradingDataValue =
  | string
  | number
  | boolean
  | null
  | object;

export type GradingData = Record<string, GradingDataValue>;

export interface InternshipUpdate {
  companyId?: string;
  status?: InternshipStatus;
  startDate?: Date;
  endDate?: Date;
  gradingData?: GradingData;
  locked?: boolean;
  approvedAt?: Date | null;
  approvedBy?: string | null;
  updatedAt?: Date;
  employerApprovalIp?: string | null;
  employerApprovalTimestamp?: Date | null;
  commissionApprovalUserId?: string | null;
  commissionApprovalTimestamp?: Date | null;
  employerLogsApprovedAt?: Date | null;
  academicFinalizedAt?: Date | null;
  academicFinalizedBy?: string | null;
  isRemote?: boolean;
  scope?: string[] | null;
  scopeOtherNote?: string | null;
  supervisor?: { fullName: string; branch: string; title: string; email: string } | null;
  academicNote?: string | null;
  isPaidInternship?: boolean;
}

export class Internship {
  private readonly _id: string;
  private readonly _departmentId: string;
  private readonly _studentId: string;
  private readonly _companyId: string;
  private _status: InternshipStatus;
  private readonly _startDate: Date;
  private readonly _endDate: Date;
  private readonly _gradingData: GradingData;
  private _locked: boolean;
  private _approvedAt: Date | null;
  private _approvedBy: string | null;
  private _employerApprovalIp: string | null;
  private _employerApprovalTimestamp: Date | null;
  private _commissionApprovalUserId: string | null;
  private _commissionApprovalTimestamp: Date | null;
  private _employerLogsApprovedAt: Date | null;
  private _academicFinalizedAt: Date | null;
  private _academicFinalizedBy: string | null;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  private _isRemote: boolean;
  private _scope: string[] | null;
  private _scopeOtherNote: string | null;
  private _supervisor: { fullName: string; branch: string; title: string; email: string } | null;
  private _academicNote: string | null;
  private _isPaidInternship: boolean;

  constructor(
    id: string,
    departmentId: string,
    studentId: string,
    companyId: string,
    status: InternshipStatus,
    startDate: Date,
    endDate: Date,
    gradingData: GradingData,
    locked: boolean,
    approvedAt: Date | null,
    approvedBy: string | null,
    createdAt: Date,
    updatedAt: Date,
    employerApprovalIp: string | null = null,
    employerApprovalTimestamp: Date | null = null,
    commissionApprovalUserId: string | null = null,
    commissionApprovalTimestamp: Date | null = null,
    employerLogsApprovedAt: Date | null = null,
    academicFinalizedAt: Date | null = null,
    academicFinalizedBy: string | null = null,
    isRemote = false,
    scope: string[] | null = null,
    scopeOtherNote: string | null = null,
    supervisor: { fullName: string; branch: string; title: string; email: string } | null = null,
    academicNote: string | null = null,
    isPaidInternship = true,
  ) {
    if (!id) throw new DomainException('VALIDATION_ERROR', 'Internship id is required');
    if (!departmentId) throw new DomainException('VALIDATION_ERROR', 'Department id is required');
    if (!studentId) throw new DomainException('VALIDATION_ERROR', 'Student id is required');
    if (!companyId) throw new DomainException('VALIDATION_ERROR', 'Company id is required');
    if (!status) throw new DomainException('VALIDATION_ERROR', 'Internship status is required');
    if (!startDate || !endDate)
      throw new DomainException('VALIDATION_ERROR', 'Start and end dates are required');
    if (startDate >= endDate)
      throw new DomainException('VALIDATION_ERROR', 'End date must be after start date');
    if (!createdAt || !updatedAt)
      throw new DomainException('VALIDATION_ERROR', 'Timestamps are required');

    this._id = id;
    this._departmentId = departmentId;
    this._studentId = studentId;
    this._companyId = companyId;
    this._status = status;
    this._startDate = startDate;
    this._endDate = endDate;
    this._gradingData = gradingData || {};
    this._locked = locked;
    this._approvedAt = approvedAt;
    this._approvedBy = approvedBy;
    this._employerApprovalIp = employerApprovalIp;
    this._employerApprovalTimestamp = employerApprovalTimestamp;
    this._commissionApprovalUserId = commissionApprovalUserId;
    this._commissionApprovalTimestamp = commissionApprovalTimestamp;
    this._employerLogsApprovedAt = employerLogsApprovedAt;
    this._academicFinalizedAt = academicFinalizedAt;
    this._academicFinalizedBy = academicFinalizedBy;
    this._isRemote = isRemote;
    this._scope = scope;
    this._scopeOtherNote = scopeOtherNote;
    this._supervisor = supervisor;
    this._academicNote = academicNote;
    this._isPaidInternship = isPaidInternship;
    this._createdAt = createdAt;
    this._updatedAt = updatedAt;
  }

  get id(): string {
    return this._id;
  }
  get departmentId(): string {
    return this._departmentId;
  }
  get studentId(): string {
    return this._studentId;
  }
  get companyId(): string {
    return this._companyId;
  }
  get status(): InternshipStatus {
    return this._status;
  }
  get startDate(): Date {
    return this._startDate;
  }
  get endDate(): Date {
    return this._endDate;
  }
  get gradingData(): GradingData {
    return this._gradingData;
  }
  get locked(): boolean {
    return this._locked;
  }
  get approvedAt(): Date | null {
    return this._approvedAt;
  }
  get approvedBy(): string | null {
    return this._approvedBy;
  }
  get employerApprovalIp(): string | null {
    return this._employerApprovalIp;
  }
  get employerApprovalTimestamp(): Date | null {
    return this._employerApprovalTimestamp;
  }
  get commissionApprovalUserId(): string | null {
    return this._commissionApprovalUserId;
  }
  get commissionApprovalTimestamp(): Date | null {
    return this._commissionApprovalTimestamp;
  }
  get employerLogsApprovedAt(): Date | null {
    return this._employerLogsApprovedAt;
  }
  get academicFinalizedAt(): Date | null {
    return this._academicFinalizedAt;
  }
  get academicFinalizedBy(): string | null {
    return this._academicFinalizedBy;
  }
  get isRemote(): boolean {
    return this._isRemote;
  }
  get scope(): string[] | null {
    return this._scope;
  }
  get scopeOtherNote(): string | null {
    return this._scopeOtherNote;
  }
  get supervisor(): { fullName: string; branch: string; title: string; email: string } | null {
    return this._supervisor;
  }
  get academicNote(): string | null {
    return this._academicNote;
  }
  get isPaidInternship(): boolean {
    return this._isPaidInternship;
  }
  get createdAt(): Date {
    return this._createdAt;
  }
  get updatedAt(): Date {
    return this._updatedAt;
  }

  finalizeEvaluation(
    result: 'PASS' | 'FAIL',
    academicId: string,
    timestamp: Date,
    note?: string | null,
  ): void {
    const nextStatus =
      result === 'PASS' ? InternshipStatus.COMPLETED : InternshipStatus.REJECTED;
    assertInternshipTransition(
      this._status,
      nextStatus,
      'Only EVALUATION or GRADED internships can be finalized',
    );
    this._status = nextStatus;
    this._academicFinalizedAt = timestamp;
    this._academicFinalizedBy = academicId;
    if (note !== undefined) {
      this._academicNote = note;
    }
    this._locked = true;
  }

  submitToCommission(timestamp?: Date): void {
    assertInternshipTransition(
      this._status,
      InternshipStatus.PENDING_COMMISSION,
      'Only DRAFT or REVISION_REQUESTED internships can be submitted to commission',
    );
    this._status = InternshipStatus.PENDING_COMMISSION;
    if (timestamp) {
      this._updatedAt = timestamp;
    }
  }

  employerApprove(ipAddress: string, timestamp: Date): void {
    assertInternshipTransition(
      this._status,
      InternshipStatus.PENDING_COMMISSION,
      'Internship must be in PENDING_EMPLOYER state',
    );
    this._employerApprovalIp = ipAddress;
    this._employerApprovalTimestamp = timestamp;
    this._status = InternshipStatus.PENDING_COMMISSION;
    this._updatedAt = timestamp;
  }

  commissionApprove(userId: string, timestamp: Date): void {
    assertInternshipTransition(
      this._status,
      InternshipStatus.APPROVED_PENDING_SGK,
      'Internship must be in PENDING_COMMISSION state',
    );
    this._commissionApprovalUserId = userId;
    this._commissionApprovalTimestamp = timestamp;
    this._approvedBy = userId;
    this._approvedAt = timestamp;
    this._status = InternshipStatus.APPROVED_PENDING_SGK;
    this._updatedAt = timestamp;
  }

  commissionReject(reason: string, timestamp?: Date): void {
    assertInternshipTransition(
      this._status,
      InternshipStatus.REJECTED,
      'Only PENDING_COMMISSION applications can be rejected',
    );
    this._status = InternshipStatus.REJECTED;
    this._locked = true;
    this._approvedAt = null;
    this._approvedBy = null;
    this._academicNote = reason.trim();
    if (timestamp) {
      this._updatedAt = timestamp;
    }
  }

  requestApplicationRevision(reason: string, timestamp?: Date): void {
    assertInternshipTransition(
      this._status,
      InternshipStatus.REVISION_REQUESTED,
      'Only PENDING_COMMISSION applications can request revision',
    );
    this._status = InternshipStatus.REVISION_REQUESTED;
    this._locked = false;
    this._approvedAt = null;
    this._approvedBy = null;
    this._academicNote = reason.trim();
    if (timestamp) {
      this._updatedAt = timestamp;
    }
  }

  withdraw(timestamp?: Date): void {
    assertInternshipTransition(
      this._status,
      InternshipStatus.WITHDRAWN,
      'Only DRAFT, PENDING_EMPLOYER, PENDING_COMMISSION, or REVISION_REQUESTED internships can be withdrawn',
    );
    this._status = InternshipStatus.WITHDRAWN;
    this._locked = true;
    this._approvedAt = null;
    this._approvedBy = null;
    if (timestamp) {
      this._updatedAt = timestamp;
    }
  }

  startOngoing(now: Date): void {
    assertInternshipTransition(
      this._status,
      InternshipStatus.ONGOING,
      'Only APPROVED_PENDING_SGK internships can transition to ONGOING',
    );
    if (!hasDateArrived(this._startDate, now)) {
      throw new DomainException(
        'INVALID_STATE_TRANSITION',
        'Current date is before internship start date',
      );
    }
    this._status = InternshipStatus.ONGOING;
    this._updatedAt = now;
  }

  completeOngoing(now: Date): void {
    assertInternshipTransition(
      this._status,
      InternshipStatus.PENDING_EVALUATION,
      'Only ONGOING internships can be completed',
    );
    if (!hasDateArrived(this._endDate, now)) {
      throw new DomainException(
        'INVALID_STATE_TRANSITION',
        'Cannot complete internship before its end date',
      );
    }
    this._status = InternshipStatus.PENDING_EVALUATION;
  }

  recordEmployerEvaluation(timestamp: Date, markLogsApproved = true): void {
    if (this._status === InternshipStatus.EVALUATION) {
      if (markLogsApproved) {
        this._employerLogsApprovedAt = timestamp;
      }
      this._updatedAt = timestamp;
      return;
    }
    assertInternshipTransition(
      this._status,
      InternshipStatus.EVALUATION,
      'Employer evaluation can only be recorded in PENDING_EVALUATION or EVALUATION state',
    );
    this._status = InternshipStatus.EVALUATION;
    if (markLogsApproved) {
      this._employerLogsApprovedAt = timestamp;
    }
    this._updatedAt = timestamp;
  }

  requestLogbookRevision(reason: string): void {
    if (
      this._status !== InternshipStatus.PENDING_EVALUATION &&
      this._status !== InternshipStatus.EVALUATION
    ) {
      throw new DomainException(
        'INVALID_STATE_TRANSITION',
        'Logbook revision can only be requested during evaluation',
      );
    }
    assertInternshipTransition(
      this._status,
      InternshipStatus.ONGOING,
      'Logbook revision can only be requested during evaluation',
    );
    this._status = InternshipStatus.ONGOING;
    this._locked = false;
    this._employerLogsApprovedAt = null;
    this._academicNote = reason.trim();
  }

  markAsGraded(_now: Date): void {
    assertInternshipTransition(
      this._status,
      InternshipStatus.GRADED,
      'Only EVALUATION internships can be graded',
    );
    this._status = InternshipStatus.GRADED;
    this._locked = true;
  }

  finalize(now: Date, academicId?: string): void {
    assertInternshipTransition(
      this._status,
      InternshipStatus.COMPLETED,
      'Only GRADED internships can be finalized to COMPLETED',
    );
    this._status = InternshipStatus.COMPLETED;
    this._locked = true;
    this._academicFinalizedAt = now;
    if (academicId) {
      this._academicFinalizedBy = academicId;
    }
  }

  setApprovedBy(userId: string | null): void {
    this._approvedBy = userId;
  }

  lock(): void {
    this._locked = true;
  }

  markEmployerLogsApproved(now: Date): void {
    this._employerLogsApprovedAt = now;
  }

  static update(existing: Internship, changes: InternshipUpdate): Internship {
    const nextStatus =
      changes.status !== undefined ? changes.status : existing.status;
    if (changes.status !== undefined && changes.status !== existing.status) {
      assertInternshipTransition(existing.status, changes.status);
    }
    const nextLocked =
      changes.locked !== undefined ? changes.locked : existing.locked;
    if (isTerminalInternshipStatus(nextStatus) && changes.locked === false) {
      throw new DomainException(
        'INVALID_STATE_TRANSITION',
        'Terminal internships cannot be unlocked',
      );
    }
    return new Internship(
      existing.id,
      existing.departmentId,
      existing.studentId,
      changes.companyId !== undefined ? changes.companyId : existing.companyId,
      nextStatus,
      changes.startDate !== undefined ? changes.startDate : existing.startDate,
      changes.endDate !== undefined ? changes.endDate : existing.endDate,
      changes.gradingData !== undefined ? changes.gradingData : existing.gradingData,
      nextLocked,
      changes.approvedAt !== undefined ? changes.approvedAt : (existing.approvedAt ?? null),
      changes.approvedBy !== undefined ? changes.approvedBy : (existing.approvedBy ?? null),
      existing.createdAt,
      changes.updatedAt !== undefined ? changes.updatedAt : existing.updatedAt,
      changes.employerApprovalIp !== undefined
        ? changes.employerApprovalIp
        : (existing.employerApprovalIp ?? null),
      changes.employerApprovalTimestamp !== undefined
        ? changes.employerApprovalTimestamp
        : (existing.employerApprovalTimestamp ?? null),
      changes.commissionApprovalUserId !== undefined
        ? changes.commissionApprovalUserId
        : (existing.commissionApprovalUserId ?? null),
      changes.commissionApprovalTimestamp !== undefined
        ? changes.commissionApprovalTimestamp
        : (existing.commissionApprovalTimestamp ?? null),
      changes.employerLogsApprovedAt !== undefined
        ? changes.employerLogsApprovedAt
        : (existing.employerLogsApprovedAt ?? null),
      changes.academicFinalizedAt !== undefined
        ? changes.academicFinalizedAt
        : (existing.academicFinalizedAt ?? null),
      changes.academicFinalizedBy !== undefined
        ? changes.academicFinalizedBy
        : (existing.academicFinalizedBy ?? null),
      changes.isRemote !== undefined ? changes.isRemote : (existing.isRemote ?? false),
      changes.scope !== undefined ? changes.scope : (existing.scope ?? null),
      changes.scopeOtherNote !== undefined ? changes.scopeOtherNote : (existing.scopeOtherNote ?? null),
      changes.supervisor !== undefined ? changes.supervisor : (existing.supervisor ?? null),
      changes.academicNote !== undefined ? changes.academicNote : (existing.academicNote ?? null),
      changes.isPaidInternship !== undefined ? changes.isPaidInternship : (existing.isPaidInternship ?? true),
    );
  }

  isLocked(): boolean {
    return this._locked;
  }
}
