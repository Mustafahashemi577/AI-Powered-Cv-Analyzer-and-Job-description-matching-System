import { IsUUID } from 'class-validator';

export class CreateAnalysisDto {
  @IsUUID()
  cvId: string;

  @IsUUID()
  jobId: string;
}
