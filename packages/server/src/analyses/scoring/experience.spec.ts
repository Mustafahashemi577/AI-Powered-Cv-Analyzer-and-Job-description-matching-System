import type { ParsedCv } from '../../cvs/parsed-cv.schema';
import { calculateYears, isExperienceRequired, yearsRatio } from './experience';

type Role = ParsedCv['roles'][number];

const today = new Date(2026, 10, 16); // 16 November 2026

const role = (
  start: string | null,
  end: string | null,
  isInternship = false,
): Role => ({
  title: 'Developer',
  company: null,
  start,
  end,
  isInternship,
  summary: '',
});

describe('calculateYears', () => {
  it('counts the months of a job', () => {
    expect(calculateYears([role('2024-01', '2024-12')], today)).toBe(1);
  });

  it('counts a current job until today', () => {
    expect(calculateYears([role('2025-11', 'present')], today)).toBeCloseTo(
      13 / 12,
    );
  });

  it('does not count overlapping jobs twice', () => {
    const roles = [role('2023-01', '2023-12'), role('2023-06', '2024-05')];
    expect(calculateYears(roles, today)).toBeCloseTo(17 / 12);
  });

  it('counts an internship as half its length', () => {
    expect(calculateYears([role('2024-01', '2024-12', true)], today)).toBe(0.5);
  });

  it('accepts a year without a month', () => {
    expect(calculateYears([role('2022', '2023')], today)).toBe(2);
  });

  it('ignores roles without usable dates', () => {
    const roles = [role(null, '2024-01'), role('2024-01', null)];
    expect(calculateYears(roles, today)).toBe(0);
  });
});

describe('yearsRatio', () => {
  it('is the share of the required years', () => {
    expect(yearsRatio(2, 4)).toBe(0.5);
  });

  it('does not punish more experience than needed', () => {
    expect(yearsRatio(10, 2)).toBe(1);
  });
});

describe('isExperienceRequired', () => {
  it('is false when the job asks for no years', () => {
    expect(isExperienceRequired(null)).toBe(false);
    expect(isExperienceRequired(0)).toBe(false);
  });

  it('is true when the job asks for years', () => {
    expect(isExperienceRequired(3)).toBe(true);
  });
});
