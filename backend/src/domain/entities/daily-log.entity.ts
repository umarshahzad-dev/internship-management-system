export interface DailyLogUpdate {
  logDate?: Date;
  content?: string;
  updatedAt?: Date;
  revisionRequested?: boolean;
  department?: string | null;
  attachmentStorageKey?: string | null;
  revisionFlagged?: boolean;
  revisionNote?: string | null;
}

export class DailyLog {
  private readonly _id: string;
  private readonly _internshipId: string;
  private readonly _logDate: Date;
  private readonly _content: string;
  private readonly _revisionRequested: boolean;
  private readonly _createdAt: Date;
  private readonly _updatedAt: Date;

  private readonly _department: string | null;
  private readonly _attachmentStorageKey: string | null;
  private readonly _revisionFlagged: boolean;
  private readonly _revisionNote: string | null;

  constructor(
    id: string,
    internshipId: string,
    logDate: Date,
    content: string,
    createdAt: Date,
    updatedAt: Date,
    revisionRequested = false,
    department: string | null = null,
    attachmentStorageKey: string | null = null,
    revisionFlagged = false,
    revisionNote: string | null = null,
  ) {
    if (!id) throw new Error('Daily log id is required');
    if (!internshipId) throw new Error('Internship id is required');
    if (!logDate) throw new Error('Log date is required');
    if (!content || !content.trim()) {
      throw new Error('Content is required');
    }
    if (!createdAt || !updatedAt) throw new Error('Timestamps are required');

    this._id = id;
    this._internshipId = internshipId;
    this._logDate = logDate;
    this._content = content.trim();
    this._revisionRequested = revisionRequested;
    this._department = department;
    this._attachmentStorageKey = attachmentStorageKey;
    this._revisionFlagged = revisionFlagged || revisionRequested;
    this._revisionNote = revisionNote;
    this._createdAt = createdAt;
    this._updatedAt = updatedAt;
  }

  get id(): string {
    return this._id;
  }
  get internshipId(): string {
    return this._internshipId;
  }
  get logDate(): Date {
    return this._logDate;
  }
  get content(): string {
    return this._content;
  }
  get department(): string | null {
    return this._department;
  }
  get attachmentStorageKey(): string | null {
    return this._attachmentStorageKey;
  }
  get revisionFlagged(): boolean {
    return this._revisionFlagged;
  }
  get revisionNote(): string | null {
    return this._revisionNote;
  }
  get revisionRequested(): boolean {
    return this._revisionRequested;
  }
  get createdAt(): Date {
    return this._createdAt;
  }
  static update(existing: DailyLog, changes: DailyLogUpdate): DailyLog {
    return new DailyLog(
      existing.id,
      existing.internshipId,
      changes.logDate !== undefined ? changes.logDate : existing.logDate,
      changes.content !== undefined ? changes.content : existing.content,
      existing.createdAt,
      changes.updatedAt !== undefined ? changes.updatedAt : existing.updatedAt,
      changes.revisionRequested !== undefined
        ? changes.revisionRequested
        : (existing.revisionRequested ?? false),
      changes.department !== undefined ? changes.department : (existing.department ?? null),
      changes.attachmentStorageKey !== undefined
        ? changes.attachmentStorageKey
        : (existing.attachmentStorageKey ?? null),
      changes.revisionFlagged !== undefined
        ? changes.revisionFlagged
        : (existing.revisionFlagged ?? false),
      changes.revisionNote !== undefined ? changes.revisionNote : (existing.revisionNote ?? null),
    );
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }
}
