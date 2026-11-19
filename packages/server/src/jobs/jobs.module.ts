import { Module } from '@nestjs/common';
import { JobParsingService } from './job-parsing.service';
import { JobsController } from './jobs.controller';
import { JobsService } from './jobs.service';

@Module({
  controllers: [JobsController],
  providers: [JobsService, JobParsingService],
  exports: [JobParsingService],
})
export class JobsModule {}
