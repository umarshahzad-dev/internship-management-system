import { IsDateString, IsNotEmpty, IsString } from 'class-validator';

export class CreateDailyLogDto {
  @IsDateString()
  logDate: string;

  @IsString()
  @IsNotEmpty({ message: 'Content is required' })
  content: string;
}
