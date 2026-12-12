import {
  BAND_GOOD,
  BAND_PARTIAL,
  BAND_STRONG,
  BASE_WEIGHTS,
  CAP_BELOW_REQUIRED_YEARS,
  CAP_LOW_EXPERIENCE,
  CAP_ONE_MISSING,
  CAP_TWO_OR_MORE_MISSING,
  EXPERIENCE_CAP_SHARE,
  type Category,
} from './scoring.config';

export type Band = 'STRONG' | 'GOOD' | 'PARTIAL' | 'WEAK';

// For each category: how well the CV did (0 to 1),
// or null if the category does not apply to this job
export type CategoryRatios = Record<Category, number | null>;

// The years in the CV and the years the job asks for.
// Pass null when the job asks for no years.
export type ExperienceGap = {
  candidateYears: number;
  requiredYears: number;
};

// "1 year", "2 years", "1.5 years"
const formatYears = (years: number) =>
  `${years} ${years === 1 ? 'year' : 'years'}`;

export function getBand(total: number): Band {
  if (total >= BAND_STRONG) return 'STRONG';
  if (total >= BAND_GOOD) return 'GOOD';
  if (total >= BAND_PARTIAL) return 'PARTIAL';
  return 'WEAK';
}

export function combineScores(
  ratios: CategoryRatios,
  missingMustHaves: number,
  experienceGap: ExperienceGap | null = null,
) {
  // 1. Keep only the categories that apply to this job
  const applicable = (Object.keys(BASE_WEIGHTS) as Category[]).filter(
    (category) => ratios[category] !== null,
  );
  if (applicable.length === 0) {
    return { categories: [], total: 0, band: getBand(0), warning: null };
  }

  // 2. Share the full 100 points among them, in proportion to their weights
  const applicableWeight = applicable.reduce(
    (sum, category) => sum + BASE_WEIGHTS[category],
    0,
  );

  // 3. Points = weight x how well the CV did
  const categories = applicable.map((category) => {
    const weight = (BASE_WEIGHTS[category] * 100) / applicableWeight;
    const ratio = Math.min(1, Math.max(0, ratios[category] ?? 0));
    return { category, weight, points: weight * ratio };
  });

  // 4. The total
  let total = Math.round(
    categories.reduce((sum, category) => sum + category.points, 0),
  );

  // 5. Some rules limit the total. Each rule has a limit and a reason.
  const limits: { limit: number; reason: string }[] = [];

  // Missing must-have skills
  if (missingMustHaves >= 2) {
    limits.push({
      limit: CAP_TWO_OR_MORE_MISSING,
      reason: `${missingMustHaves} must-have skills are missing`,
    });
  } else if (missingMustHaves === 1) {
    limits.push({
      limit: CAP_ONE_MISSING,
      reason: 'a must-have skill is missing',
    });
  }

  // Fewer years than the job asks for. Less than half is a stronger limit.
  if (
    experienceGap &&
    experienceGap.candidateYears < experienceGap.requiredYears
  ) {
    const candidate = formatYears(
      Number(experienceGap.candidateYears.toFixed(1)),
    );
    const required = formatYears(experienceGap.requiredYears);
    const farBelow =
      experienceGap.candidateYears <
      experienceGap.requiredYears * EXPERIENCE_CAP_SHARE;

    limits.push(
      farBelow
        ? {
            limit: CAP_LOW_EXPERIENCE,
            reason: `the experience in the CV (${candidate}) is well below the ${required} required`,
          }
        : {
            limit: CAP_BELOW_REQUIRED_YEARS,
            reason: `the experience in the CV (${candidate}) is below the ${required} required`,
          },
    );
  }

  // Only the limits that really lower the score count. The lowest one wins.
  const active = limits
    .filter((item) => total > item.limit)
    .sort((a, b) => a.limit - b.limit);

  let warning: string | null = null;
  if (active.length > 0) {
    total = active[0].limit;
    warning = `Score limited to ${total} because ${active
      .map((item) => item.reason)
      .join(' and ')}.`;
  }

  return { categories, total, band: getBand(total), warning };
}
