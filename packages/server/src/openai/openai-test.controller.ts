import { Controller, Get, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { cosineSimilarity } from '../analyses/scoring/cosine-similarity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OpenAiService } from './openai.service';

const TestAnswer = z.object({
  skills: z.array(z.string()),
  monthsOfExperience: z.number().nullable(),
});

@UseGuards(JwtAuthGuard)
@Controller('openai-test')
export class OpenAiTestController {
  constructor(private readonly openai: OpenAiService) {}

  @Get()
  async test() {
    const { data, tokensUsed } = await this.openai.askForJson({
      schema: TestAnswer,
      schemaName: 'test_answer',
      instructions:
        'Extract the technical skills and the months of experience from the text. Use null if the months are not stated.',
      input:
        'During a 6-month internship I built REST APIs with Node.js and PostgreSQL.',
    });

    const [postgres, postgresql, kubernetes] = await this.openai.embed([
      'Postgres',
      'PostgreSQL',
      'Kubernetes',
    ]);

    return {
      llmAnswer: data,
      tokensUsed,
      embeddingSize: postgres.length,
      similarity: {
        postgresVsPostgresql: cosineSimilarity(postgres, postgresql),
        postgresVsKubernetes: cosineSimilarity(postgres, kubernetes),
      },
    };
  }
}
