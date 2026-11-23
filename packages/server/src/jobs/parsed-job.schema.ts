import { z } from 'zod';

const LanguageSchema = z.object({
  name: z.string().describe('A spoken language, e.g. "English"'),
  level: z.enum(['BASIC', 'INTERMEDIATE', 'ADVANCED', 'NATIVE', 'UNKNOWN']),
});

export const ParsedJobSchema = z.object({
  seniority: z.enum([
    'INTERN',
    'JUNIOR',
    'MID',
    'SENIOR',
    'LEAD',
    'UNSPECIFIED',
  ]),
  mustHaveSkills: z.array(z.string()),
  niceToHaveSkills: z.array(z.string()),
  requiredYears: z
    .number()
    .nullable()
    .describe(
      'Minimum years of experience asked. 0 if the posting says no experience is needed. null if experience is not mentioned.',
    ),
  degreeLevel: z
    .enum(['HIGH_SCHOOL', 'DIPLOMA', 'BACHELOR', 'MASTER', 'DOCTORATE'])
    .nullable()
    .describe('The degree level asked for. null if no degree is mentioned.'),
  degreeFields: z
    .array(z.string())
    .describe('Accepted fields of study, e.g. ["Computer Science"]'),
  currentStudiesAccepted: z
    .boolean()
    .describe(
      'true if the posting accepts candidates who are still studying for the degree',
    ),
  degreeOrEquivalentExperience: z
    .boolean()
    .describe('true if the posting accepts experience instead of a degree'),
  languages: z.array(LanguageSchema),
  certifications: z.array(z.string()),
  extras: z
    .array(z.string())
    .describe(
      'Other requirements: a place the candidate must work from, availability, specific domain knowledge',
    ),
});

export type ParsedJob = z.infer<typeof ParsedJobSchema>;
