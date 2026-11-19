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
  matchedWith: string | null; // the CV skill it was matched with
  similarity: number | null; // how alike they are (kept for tuning)
};

// Different ways of writing the same skill (written in their simplified form)
const ALIASES: Record<string, string> = {
  js: 'javascript',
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
  amazonwebservices: 'aws',
  tailwindcss: 'tailwind',
  sklearn: 'scikitlearn',
};

// "Node.js", "node js" and "NodeJS" all become "node". C++ and C# stay different.
export function normalizeSkill(name: string) {
  const simple = name.toLowerCase().replace(/[\s._\-/]+/g, '');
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

type ScoreSkillsInput = {
  mustHave: string[];
  niceToHave: string[];
  cvSkills: string[];
  // How alike two skill names are, from 0 to 1 (the embeddings in the real app)
  similarity: (jobSkill: string, cvSkill: string) => number;
};

// ratio = points earned / points possible. null when the job lists no skills.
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
  if (jobSkills.length === 0) return { ratio: null, matches: [] };

  // The CV skills, found by their normalized name
  const cvByKey = new Map(
    input.cvSkills.map((skill) => [normalizeSkill(skill), skill]),
  );

  const matches: SkillMatch[] = [];
  let earned = 0;
  let possible = 0;

  for (const { skill, importance } of jobSkills) {
    const units =
      importance === 'MUST_HAVE' ? MUST_HAVE_UNITS : NICE_TO_HAVE_UNITS;
    possible += units;

    // 1. The same skill, written differently?
    const exact = cvByKey.get(normalizeSkill(skill));
    if (exact) {
      earned += units;
      matches.push({
        skill,
        importance,
        result: 'EXACT',
        matchedWith: exact,
        similarity: 1,
      });
      continue;
    }

    // 2. A skill with a similar meaning? Find the closest one.
    let bestSkill: string | null = null;
    let bestScore = 0;
    for (const cvSkill of input.cvSkills) {
      const score = input.similarity(skill, cvSkill);
      if (score > bestScore) {
        bestScore = score;
        bestSkill = cvSkill;
      }
    }

    if (bestSkill && bestScore >= RELATED_SKILL_THRESHOLD) {
      earned += units * RELATED_SKILL_CREDIT;
      matches.push({
        skill,
        importance,
        result: 'RELATED',
        matchedWith: bestSkill,
        similarity: bestScore,
      });
      continue;
    }

    // 3. Not found
    matches.push({
      skill,
      importance,
      result: 'MISSING',
      matchedWith: null,
      similarity: bestSkill ? bestScore : null,
    });
  }

  return { ratio: earned / possible, matches };
}

// How many must-have skills are missing: this decides the cap on the total
export function countMissingMustHaves(matches: SkillMatch[]) {
  return matches.filter(
    (match) => match.importance === 'MUST_HAVE' && match.result === 'MISSING',
  ).length;
}
