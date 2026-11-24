import { Injectable } from '@nestjs/common';
import { getBand } from '../analyses/scoring/combine';
import { BASE_WEIGHTS } from '../analyses/scoring/scoring.config';
import { ProcessingStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';

const RECENT_COUNT = 5;

// The categories in the order of the proposal
const CATEGORY_ORDER = Object.keys(BASE_WEIGHTS);

// An average can be empty (null) when there is no data yet
const roundOrNull = (value: number | null) =>
  value === null ? null : Math.round(value);

// For each category: the average of its percent over all the analyses.
// A category that did not apply to a job has no row, so it is not counted for that job.
function averageByCategory(
  rows: { category: string; weight: number; points: number }[],
) {
  const totals = new Map<string, { sum: number; count: number }>();

  for (const row of rows) {
    if (row.weight <= 0) continue;
    const percent = (row.points / row.weight) * 100;
    const entry = totals.get(row.category) ?? { sum: 0, count: 0 };
    entry.sum += percent;
    entry.count += 1;
    totals.set(row.category, entry);
  }

  const result: { category: string; percent: number }[] = [];
  for (const category of CATEGORY_ORDER) {
    const entry = totals.get(category);
    if (entry) {
      result.push({ category, percent: Math.round(entry.sum / entry.count) });
    }
  }
  return result;
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string) {
    // The six questions do not depend on each other, so they run at the same time
    const [totalCvs, totalAnalyses, cvScores, matchScores, scoreRows, recent] =
      await Promise.all([
        this.prisma.cv.count({ where: { userId, deletedAt: null } }),
        this.prisma.analysis.count({ where: { userId } }),
        this.prisma.cv.aggregate({
          where: { userId, deletedAt: null, qualityScore: { not: null } },
          _avg: { qualityScore: true },
        }),
        this.prisma.analysis.aggregate({
          where: {
            userId,
            status: ProcessingStatus.COMPLETED,
            totalScore: { not: null },
          },
          _avg: { totalScore: true },
        }),
        this.prisma.analysisScore.findMany({
          where: {
            analysis: { userId, status: ProcessingStatus.COMPLETED },
          },
          select: { category: true, weight: true, points: true },
        }),
        this.prisma.analysis.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: RECENT_COUNT,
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
            jobDescription: {
              select: { id: true, title: true, company: true },
            },
          },
        }),
      ]);

    return {
      totalCvs,
      totalAnalyses,
      avgCvScore: roundOrNull(cvScores._avg.qualityScore),
      avgJobMatch: roundOrNull(matchScores._avg.totalScore),
      categoryScores: averageByCategory(scoreRows),
      recentAnalyses: recent.map(({ cv, ...analysis }) => ({
        ...analysis,
        band:
          analysis.totalScore === null ? null : getBand(analysis.totalScore),
        cv: { id: cv.id, fileName: cv.attachment.originalName },
      })),
    };
  }
}
