import type { ParsedCv } from '../../cvs/parsed-cv.schema';
import {
  MUST_HAVE_UNITS,
  NICE_TO_HAVE_UNITS,
  RELATED_SKILL_CREDIT,
  RELATED_SKILL_THRESHOLD,
} from './scoring.config';

export type SkillMatch = {
  skill: string; // the skill the job asks for
  importance: 'MUST_HAVE' | 'NICE_TO_HAVE';
  result: 'EXACT' | 'RELATED' | 'MISSING';
  matchedWith: string | null; // what in the CV shows it
  closest: string | null; // the CV skill closest in meaning (a hint for the model)
  similarity: number | null; // how close that skill is (kept for tuning)
};

// The model's second look at one skill
export type SkillReview = {
  skill: string;
  verdict: 'EXACT' | 'RELATED' | 'MISSING';
  evidence: string | null; // a quote from the CV, already checked against the CV text
};

// Different ways of writing the same skill (written in their simplified form)
const ALIASES: Record<string, string> = {
  js: 'javascript',
  es6: 'javascript',
  es2015: 'javascript',
  ecmascript: 'javascript',
  ts: 'typescript',
  nodejs: 'node',
  reactjs: 'react',
  vuejs: 'vue',
  expressjs: 'express',
  postgres: 'postgresql',
  k8s: 'kubernetes',
  mongo: 'mongodb',
  golang: 'go',
  dotnet: 'net',
  restapi: 'rest',
  restapis: 'rest',
  restful: 'rest',
  restfulapi: 'rest',
  restfulapis: 'rest',
  restwebservices: 'rest',
  restfulwebservices: 'rest',
  restfulservices: 'rest',
  amazonwebservices: 'aws',
  tailwindcss: 'tailwind',
  sklearn: 'scikitlearn',
};

// Names that end in a number but where the number is not a version
const KEEP_AS_IS = new Set([
  'oauth2',
  'neo4j',
  'log4j',
  'web3',
  'ipv4',
  'ipv6',
]);

// "Node.js", "node js" and "NodeJS" become "node". "HTML5" becomes "html".
// C++ and C# stay different.
export function normalizeSkill(name: string) {
  let simple = name.toLowerCase().replace(/[\s._\-/]+/g, '');

  // A number at the end is a version ("python3", "css3"). Names like "s3" are kept.
  if (!KEEP_AS_IS.has(simple)) {
    simple = simple.replace(/^([a-z+#]{3,})\d+$/, '$1');
  }

  return ALIASES[simple] ?? simple;
}

// All the skills of a CV: the skills list plus the technologies of its projects
export function collectCvSkills(cv: ParsedCv): string[] {
  const names = [
    ...cv.skills.map((skill) => skill.name),
    ...cv.projects.flatMap((project) => project.technologies),
  ];

  const seen = new Set<string>();
  return names.filter((name) => {
    const key = normalizeSkill(name);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const unitsOf = (importance: SkillMatch['importance']) =>
  importance === 'MUST_HAVE' ? MUST_HAVE_UNITS : NICE_TO_HAVE_UNITS;

// points earned / points possible. null when the job lists no skills.
export function skillsRatio(matches: SkillMatch[]): number | null {
  if (matches.length === 0) return null;

  let earned = 0;
  let possible = 0;
  for (const match of matches) {
    const units = unitsOf(match.importance);
    possible += units;
    if (match.result === 'EXACT') earned += units;
    else if (match.result === 'RELATED') earned += units * RELATED_SKILL_CREDIT;
  }

  return earned / possible;
}

type ScoreSkillsInput = {
  mustHave: string[];
  niceToHave: string[];
  cvSkills: string[];
  // How alike two skill names are, from 0 to 1 (the embeddings in the real app)
  similarity: (jobSkill: string, cvSkill: string) => number;
};

// The first look: same skill under another spelling, or a similar meaning
export function scoreSkills(input: ScoreSkillsInput): {
  ratio: number | null;
  matches: SkillMatch[];
} {
  const jobSkills = [
    ...input.mustHave.map((skill) => ({
      skill,
      importance: 'MUST_HAVE' as const,
    })),
    ...input.niceToHave.map((skill) => ({
      skill,
      importance: 'NICE_TO_HAVE' as const,
    })),
  ];

  // The CV skills, found by their normalized name
  const cvByKey = new Map(
    input.cvSkills.map((skill) => [normalizeSkill(skill), skill]),
  );

  const matches: SkillMatch[] = [];

  for (const { skill, importance } of jobSkills) {
    // 1. The same skill, written differently?
    const exact = cvByKey.get(normalizeSkill(skill));
    if (exact) {
      matches.push({
        skill,
        importance,
        result: 'EXACT',
        matchedWith: exact,
        closest: exact,
        similarity: 1,
      });
      continue;
    }

    // 2. The CV skill with the closest meaning
    let closest: string | null = null;
    let bestScore = 0;
    for (const cvSkill of input.cvSkills) {
      const score = input.similarity(skill, cvSkill);
      if (score > bestScore) {
        bestScore = score;
        closest = cvSkill;
      }
    }

    const related = closest !== null && bestScore >= RELATED_SKILL_THRESHOLD;
    matches.push({
      skill,
      importance,
      result: related ? 'RELATED' : 'MISSING',
      matchedWith: related ? closest : null,
      closest,
      similarity: closest ? bestScore : null,
    });
  }

  return { ratio: skillsRatio(matches), matches };
}

// The second look. The model reviewed the skills that the first look did not find.
// A better verdict only counts with a quote from the CV (already checked).
// A skill found by spelling is final: the model cannot change it.
export function applySkillReview(
  matches: SkillMatch[],
  reviews: SkillReview[],
): SkillMatch[] {
  const reviewByKey = new Map(
    reviews.map((review) => [normalizeSkill(review.skill), review]),
  );

  return matches.map((match) => {
    if (match.result === 'EXACT') return match;

    const review = reviewByKey.get(normalizeSkill(match.skill));
    if (!review) return match; // no opinion: keep the first look

    // The model says it is not there (this also corrects a false "related")
    if (review.verdict === 'MISSING') {
      return { ...match, result: 'MISSING', matchedWith: null };
    }

    // A better verdict needs a real quote from the CV
    if (review.evidence) {
      return { ...match, result: review.verdict, matchedWith: review.evidence };
    }

    return match;
  });
}

// How many must-have skills are missing: this decides the cap on the total
export function countMissingMustHaves(matches: SkillMatch[]) {
  return matches.filter(
    (match) => match.importance === 'MUST_HAVE' && match.result === 'MISSING',
  ).length;
}
