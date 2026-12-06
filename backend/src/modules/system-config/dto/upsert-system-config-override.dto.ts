import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class UpsertSystemConfigOverrideDto {
  @IsUUID()
  departmentId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  key: string;

  @IsString()
  @IsNotEmpty()
  value: string;
}
