import { IsDateString, IsOptional, IsString } from 'class-validator';

export class UpdateDailyLogDto {
  @IsOptional()
  @IsDateString()
  logDate?: string;

  @IsOptional()
  @IsString()
  content?: string;
}
