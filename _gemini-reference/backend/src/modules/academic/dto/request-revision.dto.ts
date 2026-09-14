import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class RequestRevisionDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(10, { message: 'Düzeltme gerekçesi en az 10 karakter olmalıdır' })
  @MaxLength(1000, { message: 'Düzeltme gerekçesi en fazla 1000 karakter olabilir' })
  reason: string;
}
