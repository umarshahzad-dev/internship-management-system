import { IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class UpdateDepartmentDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  facultyName?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  minInternshipDays?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxInternshipDays?: number;
}

