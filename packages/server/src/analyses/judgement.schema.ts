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
