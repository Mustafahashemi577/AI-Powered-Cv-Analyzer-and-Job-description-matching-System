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
function verifiedQuote(quote: string | null, cvText: string, minLength = 8) {
  if (!quote || quote.trim().length < minLength) return null;
  return squash(cvText).includes(squash(quote)) ? quote : null;
}

// The text we send: the job, the skills still to review, and the CV
function buildInput(input: JudgeInput) {
  const unmatched = input.skillMatches
    .filter((match) => match.result !== 'EXACT')
    .map((match) => {
      const importance =
        match.importance === 'MUST_HAVE' ? 'must-have' : 'nice-to-have';
      const hint = match.closest
        ? `closest skill in the CV list: ${match.closest} (${(match.similarity ?? 0).toFixed(2)})`
        : 'no similar skill in the CV list';
      return `- ${match.skill} (${importance}; ${hint})`;
    });

  return [
    '=== JOB ===',
    `Title: ${input.jobTitle}`,
    input.company ? `Company: ${input.company}` : '',
    `Requirements (structured): ${JSON.stringify(input.job)}`,
    `Posting text:\n${input.jobDescription}`,
    '',
    '=== UNMATCHED SKILLS (to review) ===',
    unmatched.length > 0 ? unmatched.join('\n') : 'none',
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
        skillReview: data.skillReview.map((review) => ({
          ...review,
          evidence: verifiedQuote(review.evidence, input.cleanedCvText, 4),
        })),
        experienceRelevance: checked(data.experienceRelevance),
        projects: checked(data.projects),
        certifications: checked(data.certifications),
        extras: checked(data.extras),
      },
      tokensUsed,
    };
  }
}
