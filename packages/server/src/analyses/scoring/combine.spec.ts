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

  it('limits the total to 59 when the CV has less than half of the required years', () => {
    const result = combineScores(all, 0, {
      candidateYears: 1.5,
      requiredYears: 5,
    });

    expect(result.total).toBe(59);
    expect(result.band).toBe('PARTIAL');
    expect(result.warning).toContain('59');
    expect(result.warning).toContain('1.5 years');
    expect(result.warning).toContain('5 years required');
  });

  it('limits the total to 79 when the CV has at least half of the required years but not all', () => {
    const result = combineScores(all, 0, {
      candidateYears: 3,
      requiredYears: 4,
    });

    expect(result.total).toBe(79);
    expect(result.band).toBe('GOOD');
    expect(result.warning).toContain('79');
    expect(result.warning).toContain('3 years');
    expect(result.warning).toContain('4 years required');
  });

  it('treats exactly half of the required years as the 79 limit, not the 59 limit', () => {
    const result = combineScores(all, 0, {
      candidateYears: 2,
      requiredYears: 4,
    });

    expect(result.total).toBe(79);
    expect(result.band).toBe('GOOD');
  });

  it('does not limit the total when the CV has the required years or more', () => {
    const same = combineScores(all, 0, { candidateYears: 5, requiredYears: 5 });
    const more = combineScores(all, 0, {
      candidateYears: 7.4,
      requiredYears: 5,
    });

    expect(same.total).toBe(100);
    expect(same.warning).toBeNull();
    expect(more.total).toBe(100);
    expect(more.warning).toBeNull();
  });

  it('does not limit the total when the job asks for no years', () => {
    expect(combineScores(all, 0, null).total).toBe(100);
  });

  it('uses the lowest limit and names both reasons when skills and experience both limit the score', () => {
    const result = combineScores(all, 2, {
      candidateYears: 1,
      requiredYears: 5,
    });

    expect(result.total).toBe(59);
    expect(result.warning).toContain('experience');
    expect(result.warning).toContain('2 must-have skills are missing');
  });

  it('names only the limit that really lowers the score', () => {
    // The total is 65: under the skills limit (69), over the experience limit (59)
    const ratios = { ...none, SKILLS: 0.65, PROJECTS: 0.65, CV_QUALITY: 0.65 };
    const result = combineScores(ratios, 3, {
      candidateYears: 1,
      requiredYears: 5,
    });

    expect(result.total).toBe(59);
    expect(result.warning).toContain('experience');
    expect(result.warning).not.toContain('must-have');
  });

  it('names both reasons when a missing skill and a short experience both limit the score to 79', () => {
    const result = combineScores(all, 1, {
      candidateYears: 3,
      requiredYears: 4,
    });

    expect(result.total).toBe(79);
    expect(result.warning).toContain('a must-have skill is missing');
    expect(result.warning).toContain('experience');
  });

  it('does not touch a score under 79 when the experience is a little short', () => {
    const ratios = { ...none, SKILLS: 0.7, PROJECTS: 0.7, CV_QUALITY: 0.7 };
    const result = combineScores(ratios, 0, {
      candidateYears: 3,
      requiredYears: 4,
    });

    expect(result.total).toBe(70);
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
