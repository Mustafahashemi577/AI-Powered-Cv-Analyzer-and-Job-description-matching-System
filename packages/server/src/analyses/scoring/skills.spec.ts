import { countMissingMustHaves, normalizeSkill, scoreSkills } from './skills';

const noSimilarity = () => 0;

describe('normalizeSkill', () => {
  it('treats different spellings as the same skill', () => {
    expect(normalizeSkill('Node.js')).toBe(normalizeSkill('nodejs'));
    expect(normalizeSkill('Postgres')).toBe(normalizeSkill('PostgreSQL'));
    expect(normalizeSkill('REST APIs')).toBe(normalizeSkill('RESTful API'));
  });

  it('keeps C++ and C# apart', () => {
    expect(normalizeSkill('C++')).not.toBe(normalizeSkill('C#'));
  });
});

describe('scoreSkills', () => {
  it('gives full credit for an exact match', () => {
    const result = scoreSkills({
      mustHave: ['Node.js'],
      niceToHave: [],
      cvSkills: ['nodejs'],
      similarity: noSimilarity,
    });
    expect(result.ratio).toBe(1);
    expect(result.matches[0].result).toBe('EXACT');
  });

  it('gives half credit for a related skill', () => {
    const result = scoreSkills({
      mustHave: ['MySQL'],
      niceToHave: [],
      cvSkills: ['PostgreSQL'],
      similarity: () => 0.9,
    });
    expect(result.ratio).toBe(0.5);
    expect(result.matches[0].result).toBe('RELATED');
  });

  it('gives nothing for a missing skill', () => {
    const result = scoreSkills({
      mustHave: ['Kubernetes'],
      niceToHave: [],
      cvSkills: ['Node.js'],
      similarity: noSimilarity,
    });
    expect(result.ratio).toBe(0);
    expect(countMissingMustHaves(result.matches)).toBe(1);
  });

  it('counts a must-have twice as much as a nice-to-have', () => {
    const result = scoreSkills({
      mustHave: ['Node.js'], // found: 2 points
      niceToHave: ['Docker'], // missing: 0 of 1 point
      cvSkills: ['Node.js'],
      similarity: noSimilarity,
    });
    expect(result.ratio).toBeCloseTo(2 / 3);
  });

  it('does not apply when the job lists no skills', () => {
    const result = scoreSkills({
      mustHave: [],
      niceToHave: [],
      cvSkills: ['Node.js'],
      similarity: noSimilarity,
    });
    expect(result.ratio).toBeNull();
  });
});
