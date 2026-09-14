import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class RejectApplicationDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(10, { message: 'Reddetme gerekçesi en az 10 karakter olmalıdır' })
  @MaxLength(1000, { message: 'Reddetme gerekçesi en fazla 1000 karakter olabilir' })
  reason: string;
}
