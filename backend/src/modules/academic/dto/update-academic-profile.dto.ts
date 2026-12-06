import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateAcademicProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  address?: string;
}
