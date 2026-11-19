import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import type { z } from 'zod';

type AskForJsonOptions<T extends z.ZodType> = {
  schema: T;
  schemaName: string;
  instructions: string;
  input: string;
};

@Injectable()
export class OpenAiService {
  private readonly client: OpenAI;
  private readonly model: string;
  private readonly embeddingModel: string;

  constructor(config: ConfigService) {
    this.client = new OpenAI({
      apiKey: config.getOrThrow<string>('OPENAI_API_KEY'),
      timeout: 120_000,
    });
    this.model = config.getOrThrow<string>('OPENAI_MODEL');
    this.embeddingModel = config.getOrThrow<string>('OPENAI_EMBEDDING_MODEL');
  }

  get modelName() {
    return this.model;
  }

  async askForJson<T extends z.ZodType>(options: AskForJsonOptions<T>) {
    try {
      return await this.askOnce(options);
    } catch {
      return await this.askOnce(options);
    }
  }

  async embed(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    const response = await this.client.embeddings.create({
      model: this.embeddingModel,
      input: texts,
    });

    return response.data.map((item) => item.embedding);
  }

  private async askOnce<T extends z.ZodType>(options: AskForJsonOptions<T>) {
    const response = await this.client.responses.parse({
      model: this.model,
      instructions: options.instructions,
      input: options.input,
      store: false,
      text: { format: zodTextFormat(options.schema, options.schemaName) },
    });

    if (!response.output_parsed) {
      throw new Error('The model did not return a usable answer');
    }

    return {
      data: response.output_parsed as z.infer<T>,
      tokensUsed: response.usage?.total_tokens ?? 0,
    };
  }
}
