import { DocumentSource } from '../enums/document-source.enum';

export interface DocumentTypeUpdate {
  name?: string;
  description?: string | null;
  isRequired?: boolean;
  source?: DocumentSource;
  allowedFileTypes?: string[];
  maxFileSize?: number;
  templatePath?: string | null;
  updatedAt?: Date;
  displayOrder?: number;
}

export class DocumentType {
  private readonly _id: string;
  private readonly _departmentId: string;
  private _name: string;
  private _description: string | null;
  private _isRequired: boolean;
  private _source: DocumentSource;
  private _allowedFileTypes: string[];
  private _maxFileSize: number;
  private _templatePath: string | null;
  private _displayOrder: number;
  private readonly _createdAt: Date;
  private readonly _updatedAt: Date;

  constructor(
    id: string,
    departmentId: string,
    name: string,
    description: string | null,
    isRequired: boolean,
    source: DocumentSource,
    allowedFileTypes: string[],
    maxFileSize: number,
    templatePath: string | null,
    createdAt: Date,
    updatedAt: Date,
    displayOrder = 0,
  ) {
    if (!id) throw new Error('Document type id is required');
    if (!departmentId) throw new Error('Department id is required');
    if (!name || name.trim().length === 0)
      throw new Error('Document type name is required');
    if (!allowedFileTypes || allowedFileTypes.length === 0) {
      throw new Error('At least one allowed file type is required');
    }
    if (!maxFileSize || maxFileSize <= 0)
      throw new Error('Max file size must be positive');
    if (!source) throw new Error('Document source is required');

    this._id = id;
    this._departmentId = departmentId;
    this._name = name.trim();
    this._description = description?.trim() || null;
    this._isRequired = isRequired;
    this._source = source;
    this._allowedFileTypes = [...allowedFileTypes];
    this._maxFileSize = maxFileSize;
    this._templatePath = templatePath?.trim() || null;
    this._displayOrder = displayOrder;
    this._createdAt = createdAt;
    this._updatedAt = updatedAt;
  }

  get id(): string {
    return this._id;
  }
  get departmentId(): string {
    return this._departmentId;
  }
  get name(): string {
    return this._name;
  }
  get description(): string | null {
    return this._description;
  }
  get isRequired(): boolean {
    return this._isRequired;
  }
  get source(): DocumentSource {
    return this._source;
  }
  get allowedFileTypes(): string[] {
    return [...this._allowedFileTypes];
  }
  get maxFileSize(): number {
    return this._maxFileSize;
  }
  get templatePath(): string | null {
    return this._templatePath;
  }
  get displayOrder(): number {
    return this._displayOrder;
  }
  get createdAt(): Date {
    return this._createdAt;
  }
  get updatedAt(): Date {
    return this._updatedAt;
  }

  static update(existing: DocumentType, changes: DocumentTypeUpdate): DocumentType {
    return new DocumentType(
      existing.id,
      existing.departmentId,
      changes.name !== undefined ? changes.name : existing.name,
      changes.description !== undefined ? changes.description : (existing.description ?? null),
      changes.isRequired !== undefined ? changes.isRequired : existing.isRequired,
      changes.source !== undefined ? changes.source : existing.source,
      changes.allowedFileTypes !== undefined
        ? changes.allowedFileTypes
        : existing.allowedFileTypes,
      changes.maxFileSize !== undefined ? changes.maxFileSize : existing.maxFileSize,
      changes.templatePath !== undefined ? changes.templatePath : (existing.templatePath ?? null),
      existing.createdAt,
      changes.updatedAt !== undefined ? changes.updatedAt : existing.updatedAt,
      changes.displayOrder !== undefined ? changes.displayOrder : (existing.displayOrder ?? 0),
    );
  }

  updateSource(source: DocumentSource): void {
    this._source = source;
  }
}
