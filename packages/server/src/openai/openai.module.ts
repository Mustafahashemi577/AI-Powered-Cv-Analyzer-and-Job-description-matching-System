import { Global, Module } from '@nestjs/common';
import { OpenAiTestController } from './openai-test.controller';
import { OpenAiService } from './openai.service';

@Global()
@Module({
  controllers: [OpenAiTestController], // TEMPORARY
  providers: [OpenAiService],
  exports: [OpenAiService],
})
export class OpenAiModule {}
