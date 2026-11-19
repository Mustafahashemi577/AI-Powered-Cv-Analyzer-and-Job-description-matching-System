import type { ParsedCv } from '../../cvs/parsed-cv.schema';
import { INTERNSHIP_FACTOR } from './scoring.config';

// "2023-06" becomes a month number we can subtract.
// "2023" alone counts as January for a start date and December for an end date.
function toMonth(
  value: string | null,
  isEnd: boolean,
  today: Date,
): number | null {
  if (!value) return null;

  const text = value.trim().toLowerCase();
  if (text === 'present') return today.getFullYear() * 12 + today.getMonth();

  const match = /^(\d{4})(?:-(\d{1,2}))?$/.exec(text);
  if (!match) return null;

  const month = match[2] ? Number(match[2]) : isEnd ? 12 : 1;
  return Number(match[1]) * 12 + (month - 1);
}

// The number of months covered by a list of periods. An overlap is counted once.
function countMonths(periods: Array<[number, number]>) {
  const sorted = [...periods].sort((a, b) => a[0] - b[0]);
  let total = 0;
  let coveredUntil = -Infinity;

  for (const [start, end] of sorted) {
    const from = Math.max(start, coveredUntil + 1);
    if (end >= from) {
      total += end - from + 1;
      coveredUntil = end;
    }
  }

  return total;
}

// The years of experience shown by the roles of a CV
export function calculateYears(roles: ParsedCv['roles'], today = new Date()) {
  const jobs: Array<[number, number]> = [];
  const internships: Array<[number, number]> = [];

  for (const role of roles) {
    const start = toMonth(role.start, false, today);
    const end = toMonth(role.end, true, today);
    if (start === null || end === null) continue; // no usable dates

    (role.isInternship ? internships : jobs).push([start, end]);
  }

  const months =
    countMonths(jobs) + countMonths(internships) * INTERNSHIP_FACTOR;
  return months / 12;
}

// Experience only applies if the job asks for years of experience
export function isExperienceRequired(
  requiredYears: number | null,
): requiredYears is number {
  return requiredYears !== null && requiredYears > 0;
}

// How much of the required experience the candidate has, from 0 to 1.
// Having more than needed is not punished: it stops at 1.
export function yearsRatio(candidateYears: number, requiredYears: number) {
  return Math.min(candidateYears / requiredYears, 1);
}
