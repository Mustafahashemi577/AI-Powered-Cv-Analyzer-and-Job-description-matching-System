import {
  BAND_GOOD,
  BAND_PARTIAL,
  BAND_STRONG,
  BASE_WEIGHTS,
  CAP_ONE_MISSING,
  CAP_TWO_OR_MORE_MISSING,
  type Category,
} from './scoring.config';

export type Band = 'STRONG' | 'GOOD' | 'PARTIAL' | 'WEAK';

// For each category: how well the CV did (0 to 1),
// or null if the category does not apply to this job
export type CategoryRatios = Record<Category, number | null>;

export function getBand(total: number): Band {
  if (total >= BAND_STRONG) return 'STRONG';
  if (total >= BAND_GOOD) return 'GOOD';
  if (total >= BAND_PARTIAL) return 'PARTIAL';
  return 'WEAK';
}

export function combineScores(
  ratios: CategoryRatios,
  missingMustHaves: number,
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

  // 5. Missing must-have skills limit the total
  let cap: number | null = null;
  if (missingMustHaves >= 2) cap = CAP_TWO_OR_MORE_MISSING;
  else if (missingMustHaves === 1) cap = CAP_ONE_MISSING;

  let warning: string | null = null;
  if (cap !== null && total > cap) {
    total = cap;
    const reason =
      missingMustHaves === 1
        ? 'a must-have skill is missing'
        : `${missingMustHaves} must-have skills are missing`;
    warning = `Score limited to ${cap} because ${reason}.`;
  }

  return { categories, total, band: getBand(total), warning };
}
