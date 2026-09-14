import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class NewCompanyDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  taxNumber: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  sgkNumber?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  city: string;

  @IsString()
  @IsNotEmpty()
  address: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  industry: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  phone?: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  fax?: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  website?: string;

  @IsEmail()
  @IsNotEmpty()
  @MaxLength(255)
  contactEmail: string;
}

export enum SupervisorBranch {
  SOFTWARE = 'Yazılım',
  COMPUTER = 'Bilgisayar',
  ELECTRONICS = 'Elektronik',
  SYSTEM = 'Sistem',
  OTHER = 'Diğer',
}

export class SupervisorDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  fullName: string;

  @IsString()
  @IsNotEmpty()
  branch: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title: string;

  @IsEmail()
  @IsNotEmpty()
  @MaxLength(255)
  email: string;
}

export enum InternshipScope {
  PROJECT = 'PROJECT',
  SOFTWARE = 'SOFTWARE',
  HARDWARE = 'HARDWARE',
  NETWORK = 'NETWORK',
  OTHER = 'OTHER',
}

export class CreateDraftInternshipDto {
  @IsUUID()
  @IsOptional()
  companyId?: string;

  @ValidateNested()
  @Type(() => NewCompanyDto)
  @IsOptional()
  newCompany?: NewCompanyDto;

  @ValidateNested()
  @Type(() => SupervisorDto)
  @IsOptional()
  supervisor?: SupervisorDto;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsArray()
  @IsEnum(InternshipScope, { each: true })
  @IsOptional()
  scope?: InternshipScope[];

  @IsString()
  @IsOptional()
  scopeOtherNote?: string;

  @IsBoolean()
  @IsOptional()
  isRemote?: boolean;

  @IsBoolean()
  @IsOptional()
  isPaidInternship?: boolean;
}

export class UpdateDraftInternshipDto {
  @IsUUID()
  @IsOptional()
  companyId?: string;

  @ValidateNested()
  @Type(() => NewCompanyDto)
  @IsOptional()
  newCompany?: NewCompanyDto;

  @ValidateNested()
  @Type(() => SupervisorDto)
  @IsOptional()
  supervisor?: SupervisorDto;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsArray()
  @IsEnum(InternshipScope, { each: true })
  @IsOptional()
  scope?: InternshipScope[];

  @IsString()
  @IsOptional()
  scopeOtherNote?: string;

  @IsBoolean()
  @IsOptional()
  isRemote?: boolean;

  @IsBoolean()
  @IsOptional()
  isPaidInternship?: boolean;
}

export class CreateDailyLogDto {
  @IsDateString()
  @IsNotEmpty()
  date: string;

  @IsString()
  @IsOptional()
  department?: string;

  @IsString()
  @IsNotEmpty()
  content: string;
}

export class UpdateDailyLogDto {
  @IsDateString()
  @IsOptional()
  date?: string;

  @IsString()
  @IsOptional()
  department?: string;

  @IsString()
  @IsOptional()
  content?: string;
}

export class UpdateStudentProfileDto {
  @IsString()
  @IsOptional()
  @MaxLength(30)
  phone?: string;

  @IsString()
  @IsOptional()
  address?: string;
}

export class PaginationQueryDto {
  @IsOptional()
  page?: string;

  @IsOptional()
  limit?: string;

  @IsOptional()
  search?: string;

  @IsOptional()
  city?: string;

  @IsOptional()
  industry?: string;

  @IsOptional()
  isVerified?: string;
}
