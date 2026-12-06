import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MinLength,
  IsUUID,
  ValidateIf,
} from 'class-validator';
import { IsTcKimlik } from './is-tc-kimlik.decorator';
import { UserRole } from '../../../domain/value-objects/role.vo';

export class CreateUserDto {
  @IsEmail({}, { message: 'Invalid email format' })
  email: string;

  @IsOptional()
  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, {
    message:
      'Password must contain at least one uppercase, one lowercase, and one digit',
  })
  password?: string;

  @IsEnum(UserRole)
  role: UserRole;

  @IsString()
  @MinLength(1)
  firstName: string;

  @IsString()
  @MinLength(1)
  lastName: string;

  @IsOptional()
  @IsString()
  studentNumber?: string;

  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined && String(value).trim() !== '')
  @IsString()
  @IsTcKimlik({ message: 'Geçersiz T.C. Kimlik Numarası' })
  tcKimlik?: string;
}
