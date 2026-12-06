import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsUUID,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { IsTcKimlik } from './is-tc-kimlik.decorator';
import { UserRole } from '../../../domain/value-objects/role.vo';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  firstName?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  lastName?: string;

  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  studentNumber?: string | null;

  @IsOptional()
  @IsUUID()
  departmentId?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined && String(value).trim() !== '')
  @IsString()
  @IsTcKimlik({ message: 'Geçersiz T.C. Kimlik Numarası' })
  tcKimlik?: string | null;
}
