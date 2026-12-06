import { DomainException } from '../exceptions/domain.exception';
import { Email } from '../value-objects/email.vo';
import { Role } from '../value-objects/role.vo';

export interface UserUpdate {
  departmentId?: string | null;
  email?: Email;
  passwordHash?: string;
  role?: Role;
  firstName?: string;
  lastName?: string;
  studentNumber?: string | null;
  profilePhotoPath?: string | null;
  isActive?: boolean;
  lastLogin?: Date | null;
  updatedAt?: Date;
  mustChangePassword?: boolean;
  tcKimlik?: string | null;
  phone?: string | null;
  address?: string | null;
}

export class User {
  private readonly _id: string;
  private readonly _departmentId: string | null;
  private readonly _email: Email;
  private _passwordHash: string;
  private readonly _role: Role;
  private readonly _firstName: string;
  private readonly _lastName: string;
  private readonly _studentNumber: string | null;
  private _profilePhotoPath: string | null;
  private _isActive: boolean;
  private _lastLogin: Date | null;
  private _mustChangePassword: boolean;
  private _tcKimlik: string | null;
  private _phone: string | null;
  private _address: string | null;
  private readonly _createdAt: Date;
  private readonly _updatedAt: Date;

  constructor(
    id: string,
    departmentId: string | null,
    email: Email,
    passwordHash: string,
    role: Role,
    firstName: string,
    lastName: string,
    studentNumber: string | null,
    profilePhotoPath: string | null,
    isActive: boolean,
    lastLogin: Date | null,
    createdAt: Date,
    updatedAt: Date,
    mustChangePassword: boolean = false,
    tcKimlik: string | null = null,
    phone: string | null = null,
    address: string | null = null,
  ) {
    if (!id) throw new DomainException('VALIDATION_ERROR', 'User id is required');
    if (!email) throw new DomainException('VALIDATION_ERROR', 'Email is required');
    if (!passwordHash)
      throw new DomainException('VALIDATION_ERROR', 'Password hash is required');
    if (!role) throw new DomainException('VALIDATION_ERROR', 'Role is required');
    if (!firstName || firstName.trim().length === 0)
      throw new DomainException('VALIDATION_ERROR', 'First name is required');
    if (!lastName || lastName.trim().length === 0)
      throw new DomainException('VALIDATION_ERROR', 'Last name is required');

    if (role.isStudent() || role.isAcademic()) {
      if (!departmentId)
        throw new DomainException(
          'VALIDATION_ERROR',
          `${role.getValue()} must have a department`,
        );
      if (role.isStudent() && !studentNumber)
        throw new DomainException(
          'VALIDATION_ERROR',
          'Student must have a student number',
        );
    } else {
      if (studentNumber)
        throw new DomainException(
          'VALIDATION_ERROR',
          'Only students can have a student number',
        );
    }

    this._id = id;
    this._departmentId = departmentId;
    this._email = email;
    this._passwordHash = passwordHash;
    this._role = role;
    this._firstName = firstName.trim();
    this._lastName = lastName.trim();
    this._studentNumber = studentNumber;
    this._profilePhotoPath = profilePhotoPath;
    this._isActive = isActive;
    this._lastLogin = lastLogin;
    this._createdAt = createdAt;
    this._updatedAt = updatedAt;
    this._mustChangePassword = mustChangePassword;
    this._tcKimlik = tcKimlik;
    this._phone = phone;
    this._address = address;
  }

  get tcKimlik(): string | null {
    return this._tcKimlik;
  }
  get phone(): string | null {
    return this._phone;
  }
  get address(): string | null {
    return this._address;
  }

  get id(): string {
    return this._id;
  }
  get departmentId(): string | null {
    return this._departmentId;
  }
  get email(): Email {
    return this._email;
  }
  get passwordHash(): string {
    return this._passwordHash;
  }
  get role(): Role {
    return this._role;
  }
  get firstName(): string {
    return this._firstName;
  }
  get lastName(): string {
    return this._lastName;
  }
  get studentNumber(): string | null {
    return this._studentNumber;
  }
  get profilePhotoPath(): string | null {
    return this._profilePhotoPath;
  }
  get isActive(): boolean {
    return this._isActive;
  }
  get lastLogin(): Date | null {
    return this._lastLogin;
  }
  get createdAt(): Date {
    return this._createdAt;
  }
  get updatedAt(): Date {
    return this._updatedAt;
  }

  updateLastLogin(date: Date): void {
    this._lastLogin = date;
  }

  updatePasswordHash(newHash: string): void {
    this._passwordHash = newHash;
  }

  updateProfilePhoto(path: string): void {
    this._profilePhotoPath = path;
  }

  get mustChangePassword(): boolean {
    return this._mustChangePassword;
  }

  clearMustChangePassword(): void {
    this._mustChangePassword = false;
  }

  setMustChangePassword(val: boolean): void {
    this._mustChangePassword = val;
  }

  deactivate(): void {
    this._isActive = false;
  }

  static update(existing: User, changes: UserUpdate): User {
    return new User(
      existing.id,
      changes.departmentId !== undefined ? changes.departmentId : existing.departmentId,
      changes.email !== undefined ? changes.email : existing.email,
      changes.passwordHash !== undefined ? changes.passwordHash : existing.passwordHash,
      changes.role !== undefined ? changes.role : existing.role,
      changes.firstName !== undefined ? changes.firstName : existing.firstName,
      changes.lastName !== undefined ? changes.lastName : existing.lastName,
      changes.studentNumber !== undefined ? changes.studentNumber : existing.studentNumber,
      changes.profilePhotoPath !== undefined
        ? changes.profilePhotoPath
        : (existing.profilePhotoPath ?? null),
      changes.isActive !== undefined ? changes.isActive : existing.isActive,
      changes.lastLogin !== undefined ? changes.lastLogin : (existing.lastLogin ?? null),
      existing.createdAt,
      changes.updatedAt !== undefined ? changes.updatedAt : existing.updatedAt,
      changes.mustChangePassword !== undefined
        ? changes.mustChangePassword
        : (existing.mustChangePassword ?? false),
      changes.tcKimlik !== undefined ? changes.tcKimlik : (existing.tcKimlik ?? null),
      changes.phone !== undefined ? changes.phone : (existing.phone ?? null),
      changes.address !== undefined ? changes.address : (existing.address ?? null),
    );
  }

  activate(): void {
    this._isActive = true;
  }
}
