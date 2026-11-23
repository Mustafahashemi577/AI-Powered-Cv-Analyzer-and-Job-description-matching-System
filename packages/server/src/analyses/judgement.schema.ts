import { z } from 'zod';

const RatingSchema = z.object({
  level: z.number().int().describe('A whole number from 0 to 4'),
  reason: z.string().describe('One or two sentences explaining the rating'),
  evidence: z
    .string()
    .nullable()
    .describe(
      'A short phrase copied word for word from the CV that supports the rating, or null',
    ),
});

const SkillReviewSchema = z.object({
  skill: z
    .string()
    .describe('The skill exactly as listed under UNMATCHED SKILLS'),
  verdict: z.enum(['EXACT', 'RELATED', 'MISSING']),
  evidence: z
    .string()
    .nullable()
    .describe(
      'The line or sentence of the CV that shows the skill, copied word for word, or null',
    ),
});

const RecommendationSchema = z.object({
  severity: z.enum(['HIGH', 'MEDIUM', 'LOW']),
  category: z.enum([
    'EXPERIENCE',
    'SKILLS',
    'EDUCATION',
    'PROJECTS',
    'JOB_MATCHING',
    'FORMATTING',
  ]),
  title: z.string(),
  problem: z
    .string()
    .describe('What is missing or weak, in one or two sentences'),
  suggestion: z.string().describe('What the candidate can do about it'),
});

export const JudgementSchema = z.object({
  // First: the model reviews the skills that the spelling check did not find
  skillReview: z.array(SkillReviewSchema),
  experienceRelevance: RatingSchema,
  projects: RatingSchema,
  certifications: RatingSchema,
  extras: RatingSchema,
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  recommendations: z.array(RecommendationSchema),
  summary: z.string(),
});

export type Judgement = z.infer<typeof JudgementSchema>;
