import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateAcademicDocumentTypeDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsNotEmpty()
  @IsIn(['EXTERNAL_UPLOAD', 'SYSTEM_GENERATED'])
  source: 'EXTERNAL_UPLOAD' | 'SYSTEM_GENERATED';

  @IsArray()
  @IsString({ each: true })
  allowedFormats: string[];

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(25)
  maxSizeMb: number;

  @IsBoolean()
  isRequired: boolean;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder: number;
}
