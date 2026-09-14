export class Department {
  private readonly _id: string;
  private readonly _name: string;
  private readonly _facultyName: string;
  private readonly _headFullName: string | null;
  private readonly _headTitle: string | null;
  private readonly _createdAt: Date;
  private readonly _updatedAt: Date;
  private readonly _minInternshipDays: number;
  private readonly _maxInternshipDays: number;

  constructor(
    id: string,
    name: string,
    facultyName: string,
    createdAt: Date,
    updatedAt: Date,
    headFullName: string | null = null,
    headTitle: string | null = null,
    minInternshipDays = 20,
    maxInternshipDays = 60,
  ) {
    if (!id) throw new Error('Department id is required');
    if (!name || name.trim().length === 0)
      throw new Error('Department name is required');
    if (!facultyName || facultyName.trim().length === 0)
      throw new Error('Faculty name is required');

    this._id = id;
    this._name = name.trim();
    this._facultyName = facultyName.trim();
    this._headFullName = headFullName ? headFullName.trim() : null;
    this._headTitle = headTitle ? headTitle.trim() : null;
    this._createdAt = createdAt;
    this._updatedAt = updatedAt;
    this._minInternshipDays = minInternshipDays ?? 20;
    this._maxInternshipDays = maxInternshipDays ?? 60;
  }

  get id(): string {
    return this._id;
  }
  get name(): string {
    return this._name;
  }
  get facultyName(): string {
    return this._facultyName;
  }
  get headFullName(): string | null {
    return this._headFullName;
  }
  get headTitle(): string | null {
    return this._headTitle;
  }
  get createdAt(): Date {
    return this._createdAt;
  }
  get updatedAt(): Date {
    return this._updatedAt;
  }
  get minInternshipDays(): number {
    return this._minInternshipDays;
  }
  get maxInternshipDays(): number {
    return this._maxInternshipDays;
  }
}

