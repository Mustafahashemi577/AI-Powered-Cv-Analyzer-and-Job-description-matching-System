import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { OpenAiService } from '../openai/openai.service';
import { PrismaService } from '../prisma/prisma.service';
import { JOB_INSTRUCTIONS } from './job-instructions';
import { ParsedJobSchema, type ParsedJob } from './parsed-job.schema';

// Removes duplicates, ignoring upper/lower case. The first spelling is kept.
function uniqueIgnoringCase(items: string[]) {
  const seen = new Set<string>();

  return items
    .map((item) => item.trim())
    .filter((item) => {
      const key = item.toLowerCase();
      if (!item || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

@Injectable()
export class JobParsingService {
  private readonly logger = new Logger(JobParsingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly openai: OpenAiService,
  ) {}

  // Reads the job in the background. The caller does not wait.
  start(jobId: string) {
    this.ensureParsed(jobId).catch((error: unknown) => {
      this.logger.error(
        `Could not read job ${jobId}`,
        error instanceof Error ? error.stack : String(error),
      );
    });
  }

  // Returns the requirements of the job. If they were not read yet, reads them now.
  async ensureParsed(jobId: string): Promise<ParsedJob> {
    const job = await this.prisma.jobDescription.findFirstOrThrow({
      where: { id: jobId, deletedAt: null },
      select: { description: true, requiredSkills: true, parsedData: true },
    });

    // Already read: use the saved result
    if (job.parsedData) return job.parsedData as ParsedJob;

    const { data } = await this.openai.askForJson({
      schema: ParsedJobSchema,
      schemaName: 'parsed_job',
      instructions: JOB_INSTRUCTIONS,
      input: job.description,
    });

    // The skills typed by the user are always must-haves
    const mustHaveSkills = uniqueIgnoringCase([
      ...job.requiredSkills,
      ...data.mustHaveSkills,
    ]);
    const mustHaveKeys = new Set(
      mustHaveSkills.map((skill) => skill.toLowerCase()),
    );
    // A skill cannot be both a must-have and a nice-to-have
    const niceToHaveSkills = uniqueIgnoringCase(data.niceToHaveSkills).filter(
      (skill) => !mustHaveKeys.has(skill.toLowerCase()),
    );

    const parsed: ParsedJob = { ...data, mustHaveSkills, niceToHaveSkills };

    await this.prisma.jobDescription.update({
      where: { id: jobId },
      data: { parsedData: parsed as Prisma.InputJsonValue },
    });

    return parsed;
  }
}
