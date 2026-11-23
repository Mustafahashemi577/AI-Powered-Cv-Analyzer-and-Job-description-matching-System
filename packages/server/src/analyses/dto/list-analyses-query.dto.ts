import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class ListAnalysesQueryDto {
  // Part of the job title
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsIn([7, 30, 90])
  days?: number;

  @IsOptional()
  @IsIn(['STRONG', 'GOOD', 'PARTIAL', 'WEAK'])
  score?: 'STRONG' | 'GOOD' | 'PARTIAL' | 'WEAK';

  @IsOptional()
  @IsIn(['PROCESSING', 'COMPLETED', 'FAILED'])
  status?: 'PROCESSING' | 'COMPLETED' | 'FAILED';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000)
  page?: number;
}
