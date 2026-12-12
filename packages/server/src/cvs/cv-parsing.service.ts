import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { ProcessingStatus } from '../generated/prisma/enums';
import { OpenAiService } from '../openai/openai.service';
import { PrismaService } from '../prisma/prisma.service';
import { cleanCvText } from './clean-cv-text';
import { CV_INSTRUCTIONS } from './cv-instructions';
import { ParsedCvSchema } from './parsed-cv.schema';

const clamp = (rating: number) => Math.min(4, Math.max(0, rating));

@Injectable()
export class CvParsingService implements OnModuleInit {
  private readonly logger = new Logger(CvParsingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly openai: OpenAiService,
  ) {}

  async onModuleInit() {
    await this.prisma.cv.updateMany({
      where: { status: ProcessingStatus.PROCESSING },
      data: { status: ProcessingStatus.FAILED },
    });
  }

  start(cvId: string) {
    void this.parse(cvId);
  }

  private async parse(cvId: string) {
    try {
      const cv = await this.prisma.cv.findFirst({
        where: { id: cvId, deletedAt: null },
        select: {
          extractedText: true,
          user: { select: { firstName: true, lastName: true } },
        },
      });
      if (!cv) return;

      const { cleanedText, hasEmail, hasPhone } = cleanCvText(
        cv.extractedText,
        cv.user,
      );

      const { data } = await this.openai.askForJson({
        schema: ParsedCvSchema,
        schemaName: 'parsed_cv',
        instructions: CV_INSTRUCTIONS,
        input: cleanedText,
      });

      const contactRating =
        hasEmail && hasPhone ? 4 : hasEmail || hasPhone ? 2 : 0;
      const ratings = [
        clamp(data.quality.structure),
        clamp(data.quality.clarity),
        clamp(data.quality.completeness),
        contactRating,
      ];
      const total = ratings.reduce((sum, rating) => sum + rating, 0);
      const qualityScore = Math.round((total / 16) * 100);

      const parsedData = { ...data, contact: { hasEmail, hasPhone } };
      await this.prisma.cv.updateMany({
        where: { id: cvId, deletedAt: null },
        data: {
          parsedData: parsedData as Prisma.InputJsonValue,
          qualityScore,
          status: ProcessingStatus.COMPLETED,
        },
      });
    } catch (error) {
      this.logger.error(
        `Could not read CV ${cvId}`,
        error instanceof Error ? error.stack : String(error),
      );
      await this.prisma.cv.updateMany({
        where: { id: cvId, deletedAt: null },
        data: { status: ProcessingStatus.FAILED },
      });
    }
  }
}
