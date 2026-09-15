import { IsOptional, IsString } from 'class-validator';

export class UpdateOwnProfileDto {
  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  address?: string;
}
