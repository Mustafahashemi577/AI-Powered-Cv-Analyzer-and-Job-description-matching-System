import type { ParsedCv } from '../../cvs/parsed-cv.schema';
import type { ParsedJob } from '../../jobs/parsed-job.schema';
import {
  FIELD_MATCH_THRESHOLD,
  FIELD_RELATED_THRESHOLD,
  IN_PROGRESS_CREDIT,
} from './scoring.config';

// Higher number = higher degree
const RANK: Record<string, number> = {
  HIGH_SCHOOL: 1,
  DIPLOMA: 2,
  BACHELOR: 3,
  MASTER: 4,
  DOCTORATE: 5,
};

type ScoreEducationInput = {
  education: ParsedCv['education'];
  degreeLevel: ParsedJob['degreeLevel'];
  degreeOrEquivalentExperience: boolean;
  currentStudiesAccepted: boolean; // the job accepts students who are still studying
  degreeFields: string[];
  // How alike two fields of study are, from 0 to 1 (the embeddings in the real app)
  fieldSimilarity: (jobField: string, cvField: string) => number;
};

// Returns 0 to 1, or null when the job needs no degree
export function scoreEducation(input: ScoreEducationInput): number | null {
  // No degree asked, or experience is accepted instead: the category does not apply
  if (input.degreeLevel === null || input.degreeOrEquivalentExperience) {
    return null;
  }

  const required = RANK[input.degreeLevel];

  // The highest degree finished, and the highest one still in progress
  let bestDone = 0;
  let bestInProgress = 0;
  for (const entry of input.education) {
    const rank = RANK[entry.level] ?? 0;
    if (entry.status === 'COMPLETED') bestDone = Math.max(bestDone, rank);
    else bestInProgress = Math.max(bestInProgress, rank);
  }

  // Part 1: the level of the degree
  let levelRatio = 0;
  if (bestDone >= required) levelRatio = 1;
  else if (bestInProgress >= required) {
    // A student gets full credit when the job accepts current studies
    levelRatio = input.currentStudiesAccepted ? 1 : IN_PROGRESS_CREDIT;
  } else if (Math.max(bestDone, bestInProgress) === required - 1)
    levelRatio = 0.5;

  // Part 2: the field of study (only if the job names fields)
  if (input.degreeFields.length === 0) return levelRatio;

  let bestSimilarity = 0;
  for (const jobField of input.degreeFields) {
    for (const entry of input.education) {
      if (entry.field) {
        bestSimilarity = Math.max(
          bestSimilarity,
          input.fieldSimilarity(jobField, entry.field),
        );
      }
    }
  }

  let fieldRatio = 0;
  if (bestSimilarity >= FIELD_MATCH_THRESHOLD) fieldRatio = 1;
  else if (bestSimilarity >= FIELD_RELATED_THRESHOLD) fieldRatio = 0.5;

  return (levelRatio + fieldRatio) / 2;
}
