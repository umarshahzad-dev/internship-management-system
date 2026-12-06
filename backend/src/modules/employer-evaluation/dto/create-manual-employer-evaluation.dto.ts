import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateManualEmployerEvaluationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  employerName!: string;

  @IsString()
  @IsNotEmpty()
  grades!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  comments?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  overrideReason?: string | null;
}
