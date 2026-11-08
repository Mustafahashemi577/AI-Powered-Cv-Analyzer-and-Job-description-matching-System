import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class ListCvsQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsIn(['PDF', 'DOCX'])
  type?: 'PDF' | 'DOCX';
}
