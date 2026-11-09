import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ListJobsQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
