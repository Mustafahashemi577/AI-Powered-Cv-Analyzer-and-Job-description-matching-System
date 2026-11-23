import { Injectable, NotFoundException } from '@nestjs/common';
import { ProcessingStatus, type Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateJobDto } from './dto/create-job.dto';
import { ListJobsQueryDto } from './dto/list-jobs-query.dto';
import { JobParsingService } from './job-parsing.service';

const jobListSelect = {
  id: true,
  title: true,
  company: true,
  location: true,
  requiredSkills: true,
  createdAt: true,
  // Only the newest finished analysis, to show its score on the card
  analyses: {
    where: { status: ProcessingStatus.COMPLETED },
    orderBy: { createdAt: 'desc' },
    take: 1,
    select: { totalScore: true },
  },
} as const;

type JobListRow = Prisma.JobDescriptionGetPayload<{
  select: typeof jobListSelect;
}>;

// The card shows how many skills are required and the last score, not the details
function toJobSummary(job: JobListRow) {
  const { requiredSkills, analyses, ...summary } = job;
  return {
    ...summary,
    requirementsCount: requiredSkills.length,
    lastScore: analyses.length > 0 ? analyses[0].totalScore : null,
  };
}

@Injectable()
export class JobsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly parsing: JobParsingService,
  ) {}

  async create(userId: string, dto: CreateJobDto) {
    // Remove duplicate skills, ignoring upper/lower case ("Node.js" = "node.js")
    const requiredSkills = [
      ...new Map(
        (dto.requiredSkills ?? []).map((skill) => [skill.toLowerCase(), skill]),
      ).values(),
    ];

    const job = await this.prisma.jobDescription.create({
      data: {
        userId,
        title: dto.title,
        // An empty text is stored as "nothing"
        company: dto.company || null,
        location: dto.location || null,
        description: dto.description,
        requiredSkills,
      },
      select: jobListSelect,
    });

    this.parsing.start(job.id);

    return toJobSummary(job);
  }

  async list(userId: string, query: ListJobsQueryDto) {
    const jobs = await this.prisma.jobDescription.findMany({
      where: {
        userId,
        deletedAt: null,
        OR: query.search
          ? [
              { title: { contains: query.search, mode: 'insensitive' } },
              { company: { contains: query.search, mode: 'insensitive' } },
            ]
          : undefined,
      },
      orderBy: { createdAt: 'desc' },
      select: jobListSelect,
    });

    return jobs.map(toJobSummary);
  }

  // One job with its full text and skills
  async getOne(userId: string, jobId: string) {
    const job = await this.prisma.jobDescription.findFirst({
      where: { id: jobId, userId, deletedAt: null },
      select: {
        id: true,
        title: true,
        company: true,
        location: true,
        description: true,
        requiredSkills: true,
        createdAt: true,
      },
    });

    if (!job) throw new NotFoundException('Job description not found');

    return job;
  }

  // Hides the job. The text stays, so past analyses can still refer to it.
  async remove(userId: string, jobId: string) {
    const result = await this.prisma.jobDescription.updateMany({
      where: { id: jobId, userId, deletedAt: null },
      data: { deletedAt: new Date() },
    });

    // Nothing matched: it does not exist, or it belongs to someone else
    if (result.count === 0) {
      throw new NotFoundException('Job description not found');
    }
  }
}
