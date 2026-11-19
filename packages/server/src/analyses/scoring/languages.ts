import type { ParsedCv } from '../../cvs/parsed-cv.schema';
import type { ParsedJob } from '../../jobs/parsed-job.schema';

// Higher number = better level
const RANK = { BASIC: 1, INTERMEDIATE: 2, ADVANCED: 3, NATIVE: 4 };

// Returns 0 to 1, or null when the job asks for no language
export function scoreLanguages(
  cvLanguages: ParsedCv['languages'],
  jobLanguages: ParsedJob['languages'],
): number | null {
  if (jobLanguages.length === 0) return null;

  const credits = jobLanguages.map((needed): number => {
    const have = cvLanguages.find(
      (language) =>
        language.name.trim().toLowerCase() === needed.name.trim().toLowerCase(),
    );

    if (!have) return 0; // the CV does not mention the language
    if (needed.level === 'UNKNOWN') return 1; // no level asked: knowing it is enough
    if (have.level === 'UNKNOWN') return 0.5; // the CV gives no level: cannot confirm

    const gap = RANK[needed.level] - RANK[have.level];
    if (gap <= 0) return 1; // level reached or higher
    if (gap === 1) return 0.5; // one level below
    return 0;
  });

  return credits.reduce((sum, credit) => sum + credit, 0) / credits.length;
}
