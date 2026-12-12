// Every number we may want to tune after the pilot run lives here, in one place.

// The weight of each scoring category (points out of 100), from the proposal
export const BASE_WEIGHTS = {
  SKILLS: 20,
  EXPERIENCE: 25,
  EDUCATION: 15,
  PROJECTS: 15,
  CERTIFICATIONS: 5,
  LANGUAGES: 5,
  CV_QUALITY: 10,
  EXTRAS: 5,
} as const;

export type Category = keyof typeof BASE_WEIGHTS;

// Skills: a must-have counts twice as much as a nice-to-have
export const MUST_HAVE_UNITS = 2;
export const NICE_TO_HAVE_UNITS = 1;
// A related skill (similar meaning) earns half credit
export const RELATED_SKILL_CREDIT = 0.5;
// How alike two skill names must be (0 to 1) to count as "related". Starting value.
export const RELATED_SKILL_THRESHOLD = 0.75;

// Experience: an internship counts as half its length
export const INTERNSHIP_FACTOR = 0.5;

// Education
export const IN_PROGRESS_CREDIT = 0.75; // a degree the student is still studying
export const FIELD_MATCH_THRESHOLD = 0.75; // same field of study
export const FIELD_RELATED_THRESHOLD = 0.55; // related field: half credit

// The cap when must-have skills are missing
export const CAP_ONE_MISSING = 79;
export const CAP_TWO_OR_MORE_MISSING = 69;

// Score bands
export const BAND_STRONG = 80;
export const BAND_GOOD = 60;
export const BAND_PARTIAL = 40;

// The caps when the experience is below the years the job asks for.
// Fewer years than required: the total can never be Strong.
export const CAP_BELOW_REQUIRED_YEARS = BAND_STRONG - 1;
// Far fewer years: the CV has less than this share of the required years (0.5 = less than half)
export const EXPERIENCE_CAP_SHARE = 0.5;
// ...and then the total can never be Good, so it is Partial at most
export const CAP_LOW_EXPERIENCE = BAND_GOOD - 1;
