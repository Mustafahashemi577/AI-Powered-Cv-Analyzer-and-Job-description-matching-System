import type { ParsedCv } from '../../cvs/parsed-cv.schema';
import { scoreEducation } from './education';

type Entry = ParsedCv['education'][number];

const sameField = (a: string, b: string) => (a === b ? 1 : 0);

const degree = (
  level: Entry['level'],
  status: Entry['status'] = 'COMPLETED',
  field: string | null = 'Computer Science',
): Entry => ({ level, field, status });

const base = {
  degreeOrEquivalentExperience: false,
  degreeFields: [],
  fieldSimilarity: sameField,
};

describe('scoreEducation', () => {
  it('does not apply when the job asks for no degree', () => {
    const result = scoreEducation({
      ...base,
      education: [degree('BACHELOR')],
      degreeLevel: null,
    });
    expect(result).toBeNull();
  });

  it('does not apply when experience is accepted instead of a degree', () => {
    const result = scoreEducation({
      ...base,
      education: [],
      degreeLevel: 'BACHELOR',
      degreeOrEquivalentExperience: true,
    });
    expect(result).toBeNull();
  });

  it('gives full credit when the degree level is reached', () => {
    const result = scoreEducation({
      ...base,
      education: [degree('MASTER')],
      degreeLevel: 'BACHELOR',
    });
    expect(result).toBe(1);
  });

  it('gives 0.75 for a degree still in progress', () => {
    const result = scoreEducation({
      ...base,
      education: [degree('BACHELOR', 'IN_PROGRESS')],
      degreeLevel: 'BACHELOR',
    });
    expect(result).toBe(0.75);
  });

  it('gives half credit one level below', () => {
    const result = scoreEducation({
      ...base,
      education: [degree('DIPLOMA')],
      degreeLevel: 'BACHELOR',
    });
    expect(result).toBe(0.5);
  });

  it('also looks at the field of study', () => {
    const match = scoreEducation({
      ...base,
      education: [degree('BACHELOR')],
      degreeLevel: 'BACHELOR',
      degreeFields: ['Computer Science'],
    });
    const other = scoreEducation({
      ...base,
      education: [degree('BACHELOR', 'COMPLETED', 'Law')],
      degreeLevel: 'BACHELOR',
      degreeFields: ['Computer Science'],
    });
    expect(match).toBe(1);
    expect(other).toBe(0.5); // level 1, field 0, average 0.5
  });
});
