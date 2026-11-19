import { scoreLanguages } from './languages';

type Level = 'BASIC' | 'INTERMEDIATE' | 'ADVANCED' | 'NATIVE' | 'UNKNOWN';
const lang = (name: string, level: Level) => ({ name, level });

describe('scoreLanguages', () => {
  it('does not apply when the job asks for no language', () => {
    expect(scoreLanguages([lang('English', 'NATIVE')], [])).toBeNull();
  });

  it('gives full credit when the level is reached or higher', () => {
    expect(
      scoreLanguages(
        [lang('English', 'NATIVE')],
        [lang('English', 'ADVANCED')],
      ),
    ).toBe(1);
  });

  it('gives half credit one level below', () => {
    expect(
      scoreLanguages(
        [lang('English', 'INTERMEDIATE')],
        [lang('English', 'ADVANCED')],
      ),
    ).toBe(0.5);
  });

  it('gives nothing for a missing language', () => {
    expect(
      scoreLanguages([lang('French', 'ADVANCED')], [lang('English', 'BASIC')]),
    ).toBe(0);
  });

  it('accepts any level when the job names none', () => {
    expect(
      scoreLanguages([lang('English', 'BASIC')], [lang('English', 'UNKNOWN')]),
    ).toBe(1);
  });

  it('averages several languages', () => {
    const cv = [lang('English', 'ADVANCED')];
    const job = [lang('English', 'ADVANCED'), lang('German', 'ADVANCED')];
    expect(scoreLanguages(cv, job)).toBe(0.5);
  });
});
