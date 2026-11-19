import { z } from 'zod';

const SkillSchema = z.object({
  name: z.string().describe('The skill as written in the CV, e.g. "Node.js"'),
  evidence: z
    .enum(['USED', 'LISTED'])
    .describe(
      'USED if the CV describes using it in a job, project or course. LISTED if it only appears in a list.',
    ),
});

const RoleSchema = z.object({
  title: z.string(),
  company: z.string().nullable(),
  start: z.string().nullable().describe('YYYY-MM, or null if not stated'),
  end: z
    .string()
    .nullable()
    .describe('YYYY-MM, "present" for a current role, or null if not stated'),
  isInternship: z.boolean(),
  summary: z.string().describe('One sentence about what the person did'),
});

const EducationSchema = z.object({
  level: z.enum([
    'HIGH_SCHOOL',
    'DIPLOMA',
    'BACHELOR',
    'MASTER',
    'DOCTORATE',
    'OTHER',
  ]),
  field: z.string().nullable().describe('For example "Computer Science"'),
  status: z.enum(['COMPLETED', 'IN_PROGRESS']),
});

const ProjectSchema = z.object({
  name: z.string(),
  summary: z.string().describe('One or two sentences about the project'),
  technologies: z.array(z.string()),
});

const CertificationSchema = z.object({
  name: z.string(),
  issuer: z.string().nullable(),
});

const LanguageSchema = z.object({
  name: z.string().describe('A spoken language, e.g. "English"'),
  level: z.enum(['BASIC', 'INTERMEDIATE', 'ADVANCED', 'NATIVE', 'UNKNOWN']),
});

export const ParsedCvSchema = z.object({
  skills: z.array(SkillSchema),
  roles: z.array(RoleSchema),
  education: z.array(EducationSchema),
  projects: z.array(ProjectSchema),
  certifications: z.array(CertificationSchema),
  languages: z.array(LanguageSchema),
  // Whole numbers from 0 to 4 (we make sure of the range in our code)
  quality: z.object({
    structure: z.number().int(),
    clarity: z.number().int(),
    completeness: z.number().int(),
  }),
});

export type ParsedCv = z.infer<typeof ParsedCvSchema>;
