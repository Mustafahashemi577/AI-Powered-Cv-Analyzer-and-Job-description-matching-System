import { combineScores, getBand, type CategoryRatios } from './combine';

// No category applies: each test switches on the ones it needs
const none: CategoryRatios = {
  SKILLS: null,
  EXPERIENCE: null,
  EDUCATION: null,
  PROJECTS: null,
  CERTIFICATIONS: null,
  LANGUAGES: null,
  CV_QUALITY: null,
  EXTRAS: null,
};

const all: CategoryRatios = {
  SKILLS: 1,
  EXPERIENCE: 1,
  EDUCATION: 1,
  PROJECTS: 1,
  CERTIFICATIONS: 1,
  LANGUAGES: 1,
  CV_QUALITY: 1,
  EXTRAS: 1,
};

describe('combineScores', () => {
  it('gives 100 when every category is perfect', () => {
    expect(combineScores(all, 0).total).toBe(100);
  });

  it('shares the weight of categories that do not apply (internship)', () => {
    // No experience, degree, certifications, languages or extras are asked
    const ratios = { ...none, SKILLS: 0.9, PROJECTS: 0.75, CV_QUALITY: 0.84 };
    const result = combineScores(ratios, 0);

    expect(result.categories.map((c) => c.category)).toEqual([
      'SKILLS',
      'PROJECTS',
      'CV_QUALITY',
    ]);
    const weights = result.categories.reduce((sum, c) => sum + c.weight, 0);
    expect(weights).toBeCloseTo(100);
    // 40.0 + 25.0 + 18.67 = 83.67
    expect(result.total).toBe(84);
    expect(result.band).toBe('STRONG');
    expect(result.warning).toBeNull();
  });

  it('limits the total to 79 when one must-have skill is missing', () => {
    const ratios = { ...none, SKILLS: 0.9, PROJECTS: 0.75, CV_QUALITY: 0.84 };
    const result = combineScores(ratios, 1);

    expect(result.total).toBe(79);
    expect(result.band).toBe('GOOD');
    expect(result.warning).toContain('79');
  });

  it('limits the total to 69 when two or more must-haves are missing', () => {
    expect(combineScores(all, 2).total).toBe(69);
    expect(combineScores(all, 3).total).toBe(69);
  });

  it('does not touch a score that is already under the limit', () => {
    const ratios = { ...none, SKILLS: 0.5, PROJECTS: 0.5, CV_QUALITY: 0.5 };
    const result = combineScores(ratios, 1);

    expect(result.total).toBe(50);
    expect(result.warning).toBeNull();
  });
});

describe('getBand', () => {
  it('uses the bands of the proposal', () => {
    expect(getBand(80)).toBe('STRONG');
    expect(getBand(79)).toBe('GOOD');
    expect(getBand(60)).toBe('GOOD');
    expect(getBand(59)).toBe('PARTIAL');
    expect(getBand(40)).toBe('PARTIAL');
    expect(getBand(39)).toBe('WEAK');
  });
});
