import { Module } from '@nestjs/common';
import { JobsModule } from '../jobs/jobs.module';
import { AnalysesController } from './analyses.controller';
import { AnalysesService } from './analyses.service';
import { JudgementService } from './judgement.service';

@Module({
  imports: [JobsModule],
  controllers: [AnalysesController],
  providers: [AnalysesService, JudgementService],
})
export class AnalysesModule {}
