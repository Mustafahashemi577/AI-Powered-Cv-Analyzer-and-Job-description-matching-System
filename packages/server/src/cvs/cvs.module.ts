import { Module } from '@nestjs/common';
import { CvParsingService } from './cv-parsing.service';
import { CvsController } from './cvs.controller';
import { CvsService } from './cvs.service';

@Module({
  controllers: [CvsController],
  providers: [CvsService, CvParsingService],
})
export class CvsModule {}
