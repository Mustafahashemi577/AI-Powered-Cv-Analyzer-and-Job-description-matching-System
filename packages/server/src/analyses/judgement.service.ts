import { Injectable } from '@nestjs/common';
import type { ParsedJob } from '../jobs/parsed-job.schema';
import { OpenAiService } from '../openai/openai.service';
import { JUDGEMENT_INSTRUCTIONS } from './judgement-instructions';
import { JudgementSchema, type Judgement } from './judgement.schema';
import type { SkillMatch } from './scoring/skills';

type JudgeInput = {
  cleanedCvText: string;
  jobTitle: string;
  company: string | null;
  jobDescription: string;
  job: ParsedJob;
  skillMatches: SkillMatch[];
};

// Lower case with single spaces, so a quote can be compared with the CV text
const squash = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').trim();

// Keeps a quote only if it really appears in the CV (the model must not invent evidence)
function verifiedQuote(quote: string | null, cvText: string) {
  if (!quote || quote.trim().length < 8) return null;
  return squash(cvText).includes(squash(quote)) ? quote : null;
}

// The text we send: the job, our own skill results, and the CV
function buildInput(input: JudgeInput) {
  const missing = input.skillMatches
    .filter((match) => match.result === 'MISSING')
    .map(
      (match) =>
        `${match.skill} (${match.importance === 'MUST_HAVE' ? 'must-have' : 'nice-to-have'})`,
    );
  const related = input.skillMatches
    .filter((match) => match.result === 'RELATED')
    .map((match) => `${match.skill} (the CV has ${match.matchedWith})`);

  return [
    '=== JOB ===',
    `Title: ${input.jobTitle}`,
    input.company ? `Company: ${input.company}` : '',
    `Requirements (structured): ${JSON.stringify(input.job)}`,
    `Posting text:\n${input.jobDescription}`,
    '',
    '=== SKILL RESULTS (our own matching) ===',
    `Missing: ${missing.join(', ') || 'none'}`,
    `Related only: ${related.join(', ') || 'none'}`,
    '',
    '=== CV (personal details removed) ===',
    input.cleanedCvText,
  ].join('\n');
}

@Injectable()
export class JudgementService {
  constructor(private readonly openai: OpenAiService) {}

  async judge(input: JudgeInput) {
    const { data, tokensUsed } = await this.openai.askForJson({
      schema: JudgementSchema,
      schemaName: 'cv_judgement',
      instructions: JUDGEMENT_INSTRUCTIONS,
      input: buildInput(input),
    });

    // Drop any quote that is not really in the CV
    const checked = (rating: Judgement['projects']) => ({
      ...rating,
      evidence: verifiedQuote(rating.evidence, input.cleanedCvText),
    });

    return {
      judgement: {
        ...data,
        experienceRelevance: checked(data.experienceRelevance),
        projects: checked(data.projects),
        certifications: checked(data.certifications),
        extras: checked(data.extras),
      },
      tokensUsed,
    };
  }
}
