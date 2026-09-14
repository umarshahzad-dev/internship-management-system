import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class FinalizeEvaluationDto {
  @IsNotEmpty()
  @IsIn(['PASS', 'FAIL'], { message: "Sonuç 'PASS' veya 'FAIL' olmalıdır" })
  result: 'PASS' | 'FAIL';

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
