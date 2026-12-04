import { IsNotEmpty, IsObject, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class ManualEvaluationDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(150)
  employerName: string;

  @IsObject()
  @IsNotEmpty()
  grades: Record<string, { letter: 'A' | 'B' | 'C' | 'D' | 'E' }>;

  @IsOptional()
  @IsString()
  scannedPdfBase64?: string;

  @IsOptional()
  @IsString()
  overrideReason?: string;
}
