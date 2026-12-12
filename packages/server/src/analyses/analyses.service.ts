import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { cleanCvText } from '../cvs/clean-cv-text';
import type { ParsedCv } from '../cvs/parsed-cv.schema';
import type { Prisma } from '../generated/prisma/client';
import { AnalysisStage, ProcessingStatus } from '../generated/prisma/enums';
import { JobParsingService } from '../jobs/job-parsing.service';
import { OpenAiService } from '../openai/openai.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAnalysisDto } from './dto/create-analysis.dto';
import { ListAnalysesQueryDto } from './dto/list-analyses-query.dto';
import { JudgementService } from './judgement.service';
import { combineScores, getBand } from './scoring/combine';
import { cosineSimilarity } from './scoring/cosine-similarity';
import { scoreEducation } from './scoring/education';
import {
  calculateYears,
  isExperienceRequired,
  yearsRatio,
} from './scoring/experience';
import { scoreLanguages } from './scoring/languages';
import {
  BAND_GOOD,
  BAND_PARTIAL,
  BAND_STRONG,
  BASE_WEIGHTS,
  type Category,
} from './scoring/scoring.config';
import {
  applySkillReview,
  collectCvSkills,
  countMissingMustHaves,
  scoreSkills,
  skillsRatio,
} from './scoring/skills';

// The key under which the embedding of a text is kept
const keyOf = (text: string) => text.trim().toLowerCase();

// A rating from 0 to 4 as a share from 0 to 1
const ratingShare = (level: number) => Math.min(4, Math.max(0, level)) / 4;

const CATEGORY_ORDER = Object.keys(BASE_WEIGHTS);
const SEVERITY_ORDER = { HIGH: 0, MEDIUM: 1, LOW: 2 };

const PAGE_SIZE = 10;

// The score filter: each band is a range of the total score.
// The numbers come from scoring.config.ts, so there is only one place to change them.
const SCORE_RANGES = {
  STRONG: { gte: BAND_STRONG },
  GOOD: { gte: BAND_GOOD, lt: BAND_STRONG },
  PARTIAL: { gte: BAND_PARTIAL, lt: BAND_GOOD },
  WEAK: { lt: BAND_PARTIAL },
};

@Injectable()
export class AnalysesService implements OnModuleInit {
  private readonly logger = new Logger(AnalysesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly openai: OpenAiService,
    private readonly jobParsing: JobParsingService,
    private readonly judgement: JudgementService,
  ) {}

  // A server restart interrupts any analysis in progress: mark those as failed
  async onModuleInit() {
    await this.prisma.analysis.updateMany({
      where: { status: ProcessingStatus.PROCESSING },
      data: {
        status: ProcessingStatus.FAILED,
        stage: null,
        errorMessage:
          'The server restarted during the analysis. Please run it again.',
      },
    });
  }

  // Starts an analysis. It answers at once, and the work continues in the background.
  async create(userId: string, dto: CreateAnalysisDto) {
    const cv = await this.prisma.cv.findFirst({
      where: { id: dto.cvId, userId, deletedAt: null },
      select: { status: true },
    });
    if (!cv) throw new NotFoundException('CV not found');
    if (cv.status === ProcessingStatus.PROCESSING) {
      throw new BadRequestException(
        'Your CV is still being read. Please try again in a moment.',
      );
    }
    if (cv.status === ProcessingStatus.FAILED) {
      throw new BadRequestException(
        'This CV could not be read. Please try uploading it again.',
      );
    }

    const job = await this.prisma.jobDescription.findFirst({
      where: { id: dto.jobId, userId, deletedAt: null },
      select: { id: true },
    });
    if (!job) throw new NotFoundException('Job description not found');

    const analysis = await this.prisma.analysis.create({
      data: {
        userId,
        cvId: dto.cvId,
        jobDescriptionId: dto.jobId,
        stage: AnalysisStage.EXTRACTING,
      },
      select: { id: true, status: true },
    });

    void this.run(analysis.id); // in the background. run() handles its own errors.

    return analysis;
  }

  // The state of an analysis and, once it is finished, the whole result
  async getOne(userId: string, analysisId: string) {
    const analysis = await this.prisma.analysis.findFirst({
      where: { id: analysisId, userId },
      select: {
        id: true,
        status: true,
        stage: true,
        totalScore: true,
        warning: true,
        summary: true,
        strengths: true,
        improvements: true,
        errorMessage: true,
        createdAt: true,
        completedAt: true,
        cv: {
          select: {
            id: true,
            attachment: { select: { originalName: true } },
          },
        },
        jobDescription: { select: { id: true, title: true, company: true } },
        scores: {
          select: {
            category: true,
            weight: true,
            points: true,
            level: true,
            reason: true,
            evidence: true,
          },
        },
        skills: {
          select: { skill: true, importance: true, result: true, note: true },
        },
        recommendations: {
          select: {
            severity: true,
            category: true,
            title: true,
            problem: true,
            suggestion: true,
          },
        },
      },
    });
    if (!analysis) throw new NotFoundException('Analysis not found');

    const { cv, scores, skills, recommendations, ...rest } = analysis;

    return {
      ...rest,
      band: analysis.totalScore === null ? null : getBand(analysis.totalScore),
      cv: { id: cv.id, fileName: cv.attachment.originalName },
      // The category bars, in the order of the proposal. percent = how much of its weight it earned.
      categories: [...scores]
        .sort(
          (a, b) =>
            CATEGORY_ORDER.indexOf(a.category) -
            CATEGORY_ORDER.indexOf(b.category),
        )
        .map((score) => ({
          ...score,
          percent: Math.round((score.points / score.weight) * 100),
        })),
      // Must-have skills first
      skills: [...skills].sort(
        (a, b) =>
          Number(a.importance === 'NICE_TO_HAVE') -
          Number(b.importance === 'NICE_TO_HAVE'),
      ),
      // The most important recommendations first
      recommendations: [...recommendations].sort(
        (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
      ),
    };
  }

  // The history: the user's analyses, newest first, one page at a time
  async list(userId: string, query: ListAnalysesQueryDto) {
    const page = query.page ?? 1;

    // Start with "all analyses of this user", then add one rule for each chosen filter
    const where: Prisma.AnalysisWhereInput = { userId };
    if (query.status) where.status = query.status;
    if (query.score) where.totalScore = SCORE_RANGES[query.score];
    if (query.days) {
      where.createdAt = {
        gte: new Date(Date.now() - query.days * 24 * 60 * 60 * 1000),
      };
    }
    if (query.search) {
      where.jobDescription = {
        title: { contains: query.search, mode: 'insensitive' },
      };
    }

    // Count all matching rows (for "Page 1 of N") and read only the rows of this page
    const [total, analyses] = await this.prisma.$transaction([
      this.prisma.analysis.count({ where }),
      this.prisma.analysis.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        select: {
          id: true,
          status: true,
          totalScore: true,
          createdAt: true,
          cv: {
            select: {
              id: true,
              attachment: { select: { originalName: true } },
            },
          },
          jobDescription: { select: { id: true, title: true, company: true } },
        },
      }),
    ]);

    return {
      items: analyses.map(({ cv, ...analysis }) => ({
        ...analysis,
        band:
          analysis.totalScore === null ? null : getBand(analysis.totalScore),
        cv: { id: cv.id, fileName: cv.attachment.originalName },
      })),
      page,
      totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      total,
    };
  }

  // Deletes one analysis. Its scores, skills and recommendations are deleted with it.
  async remove(userId: string, analysisId: string) {
    const analysis = await this.prisma.analysis.findFirst({
      where: { id: analysisId, userId },
      select: { status: true },
    });
    if (!analysis) throw new NotFoundException('Analysis not found');

    // A running analysis is still writing its result, so it cannot be deleted yet
    if (analysis.status === ProcessingStatus.PROCESSING) {
      throw new BadRequestException(
        'This analysis is still running. Please wait until it finishes.',
      );
    }

    await this.prisma.analysis.delete({ where: { id: analysisId } });
  }

  // The whole analysis, step by step
  private async run(analysisId: string) {
    const startedAt = Date.now();

    try {
      // Load what we need
      const analysis = await this.prisma.analysis.findUniqueOrThrow({
        where: { id: analysisId },
        select: {
          jobDescriptionId: true,
          cv: {
            select: {
              extractedText: true,
              qualityScore: true,
              parsedData: true,
              user: { select: { firstName: true, lastName: true } },
            },
          },
          jobDescription: {
            select: { title: true, company: true, description: true },
          },
        },
      });

      const cv = analysis.cv.parsedData as unknown as ParsedCv | null;
      if (!cv) throw new Error('The CV has not been read yet');

      // EXTRACTING: the CV was read at upload. Make sure the job was read too.
      const job = await this.jobParsing.ensureParsed(analysis.jobDescriptionId);

      // SKILLS: the first look (same skill under another spelling, or a similar meaning)
      await this.setStage(analysisId, AnalysisStage.SKILLS);
      const cvSkills = collectCvSkills(cv);
      const cvFields = cv.education
        .map((entry) => entry.field)
        .filter((field): field is string => field !== null);

      const vectors = await this.embedAll([
        ...job.mustHaveSkills,
        ...job.niceToHaveSkills,
        ...cvSkills,
        ...job.degreeFields,
        ...cvFields,
      ]);

      // How alike two texts are: 1 = same meaning. A text without a vector counts as 0.
      const similarity = (a: string, b: string) => {
        const first = vectors.get(keyOf(a));
        const second = vectors.get(keyOf(b));
        return first && second ? cosineSimilarity(first, second) : 0;
      };

      const firstLook = scoreSkills({
        mustHave: job.mustHaveSkills,
        niceToHave: job.niceToHaveSkills,
        cvSkills,
        similarity,
      });

      // COMPARING: years of experience, degree and languages
      await this.setStage(analysisId, AnalysisStage.COMPARING);
      const candidateYears = calculateYears(cv.roles);
      const education = scoreEducation({
        education: cv.education,
        degreeLevel: job.degreeLevel,
        degreeOrEquivalentExperience: job.degreeOrEquivalentExperience,
        currentStudiesAccepted: job.currentStudiesAccepted,
        degreeFields: job.degreeFields,
        fieldSimilarity: similarity,
      });
      const languages = scoreLanguages(cv.languages, job.languages);

      // RECOMMENDATIONS: the model reviews the skills still unmatched, rates the rest, writes the advice
      await this.setStage(analysisId, AnalysisStage.RECOMMENDATIONS);
      const { cleanedText } = cleanCvText(
        analysis.cv.extractedText,
        analysis.cv.user,
      );
      const { judgement, tokensUsed } = await this.judgement.judge({
        cleanedCvText: cleanedText,
        jobTitle: analysis.jobDescription.title,
        company: analysis.jobDescription.company,
        jobDescription: analysis.jobDescription.description,
        job,
        skillMatches: firstLook.matches,
      });

      // The second look: the model's verdicts count only with a real quote from the CV
      const matches = applySkillReview(
        firstLook.matches,
        judgement.skillReview,
      );

      // For tuning: what the first look found, and the final result
      firstLook.matches.forEach((before, index) => {
        if (before.result === 'EXACT') return;
        this.logger.log(
          `Skill "${before.skill}": first look ${before.result} (closest "${before.closest ?? 'none'}", similarity ${before.similarity?.toFixed(2) ?? 'none'}) -> final ${matches[index].result}`,
        );
      });

      // Experience: the years (our code) averaged with the relevance (the model).
      // It only applies if the job asks for years of experience.
      const experience = isExperienceRequired(job.requiredYears)
        ? (yearsRatio(candidateYears, job.requiredYears) +
            ratingShare(judgement.experienceRelevance.level)) /
          2
        : null;

      // The years in the CV against the years the job asks for (null when it asks for none).
      // combineScores uses it to limit the total when the experience is far too short.
      const requiredYears = job.requiredYears;
      const experienceGap =
        requiredYears !== null && isExperienceRequired(requiredYears)
          ? { candidateYears, requiredYears }
          : null;

      // Put everything together. null = the category does not apply to this job.
      const result = combineScores(
        {
          SKILLS: skillsRatio(matches),
          EXPERIENCE: experience,
          EDUCATION: education,
          PROJECTS: ratingShare(judgement.projects.level),
          CERTIFICATIONS:
            job.certifications.length > 0
              ? ratingShare(judgement.certifications.level)
              : null,
          LANGUAGES: languages,
          CV_QUALITY: (analysis.cv.qualityScore ?? 0) / 100,
          EXTRAS:
            job.extras.length > 0 ? ratingShare(judgement.extras.level) : null,
        },
        countMissingMustHaves(matches),
        experienceGap,
      );

      const exact = matches.filter((match) => match.result === 'EXACT').length;
      const related = matches.filter(
        (match) => match.result === 'RELATED',
      ).length;
      const relatedNote =
        related > 0 ? `, and ${related} more only match a related skill` : '';
      const details: Record<
        Category,
        { level: number | null; reason: string | null; evidence: string | null }
      > = {
        SKILLS: {
          level: null,
          reason: `${exact} of ${matches.length} skills of the job were found in the CV${relatedNote}`,
          evidence: null,
        },
        EXPERIENCE: {
          level: judgement.experienceRelevance.level,
          reason: `${candidateYears.toFixed(1)} years shown in the CV, ${job.requiredYears ?? 0} asked. ${judgement.experienceRelevance.reason}`,
          evidence: judgement.experienceRelevance.evidence,
        },
        EDUCATION: {
          level: null,
          reason: 'Degree level and field compared with the requirement',
          evidence: null,
        },
        PROJECTS: {
          level: judgement.projects.level,
          reason: judgement.projects.reason,
          evidence: judgement.projects.evidence,
        },
        CERTIFICATIONS: {
          level: judgement.certifications.level,
          reason: judgement.certifications.reason,
          evidence: judgement.certifications.evidence,
        },
        LANGUAGES: {
          level: null,
          reason: 'Required languages compared with the CV',
          evidence: null,
        },
        CV_QUALITY: {
          level: null,
          reason: `CV quality score: ${analysis.cv.qualityScore ?? 0} out of 100`,
          evidence: null,
        },
        EXTRAS: {
          level: judgement.extras.level,
          reason: judgement.extras.reason,
          evidence: judgement.extras.evidence,
        },
      };

      // Save everything in one step
      await this.prisma.$transaction([
        this.prisma.analysis.update({
          where: { id: analysisId },
          data: {
            status: ProcessingStatus.COMPLETED,
            stage: null,
            totalScore: result.total,
            warning: result.warning,
            summary: judgement.summary,
            strengths: judgement.strengths,
            improvements: judgement.improvements,
            llmModel: this.openai.modelName,
            durationMs: Date.now() - startedAt,
            tokensUsed,
            completedAt: new Date(),
          },
        }),
        this.prisma.analysisScore.createMany({
          data: result.categories.map((item) => ({
            analysisId,
            category: item.category,
            weight: item.weight,
            points: item.points,
            ...details[item.category],
          })),
        }),
        this.prisma.analysisSkill.createMany({
          data: matches.map((match) => ({
            analysisId,
            skill: match.skill,
            importance: match.importance,
            result: match.result,
            note:
              match.result === 'RELATED'
                ? `Related to "${match.matchedWith}" in your CV (a similar skill, not the same one).`
                : match.result === 'MISSING'
                  ? match.importance === 'MUST_HAVE'
                    ? 'Required by the job description but not found in your CV.'
                    : 'Listed as a nice-to-have but not found in your CV.'
                  : null,
          })),
        }),
        this.prisma.recommendation.createMany({
          data: judgement.recommendations.map((item) => ({
            analysisId,
            severity: item.severity,
            category: item.category,
            title: item.title,
            problem: item.problem,
            suggestion: item.suggestion,
          })),
        }),
      ]);
    } catch (error) {
      this.logger.error(
        `Analysis ${analysisId} failed`,
        error instanceof Error ? error.stack : String(error),
      );
      await this.prisma.analysis.updateMany({
        where: { id: analysisId },
        data: {
          status: ProcessingStatus.FAILED,
          stage: null,
          errorMessage:
            'The analysis could not be completed. Please try again.',
          durationMs: Date.now() - startedAt,
        },
      });
    }
  }

  private async setStage(analysisId: string, stage: AnalysisStage) {
    await this.prisma.analysis.update({
      where: { id: analysisId },
      data: { stage },
    });
  }

  // Embeds every distinct text once. Returns the vectors by text.
  private async embedAll(texts: string[]) {
    const unique = [
      ...new Map(
        texts
          .filter((text) => text.trim().length > 0)
          .map((text) => [keyOf(text), text.trim()]),
      ).values(),
    ];

    const vectors = await this.openai.embed(unique);
    return new Map(unique.map((text, index) => [keyOf(text), vectors[index]]));
  }
}
