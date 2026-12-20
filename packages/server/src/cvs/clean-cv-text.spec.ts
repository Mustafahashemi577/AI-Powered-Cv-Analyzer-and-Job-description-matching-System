import { cleanCvText } from './clean-cv-text';

const owner = { firstName: 'Ahmad', lastName: 'Rahimi' };

describe('cleanCvText', () => {
  it.each([
    '2021-01 - 2024-12',
    '01.2021 - 12.2024',
    '03.2020 - 08.2022',
    '2019 - 2023',
    '2019 2020 2021',
  ])('keeps the date range %s', (dates) => {
    const result = cleanCvText(`Backend Developer ${dates}`, owner);

    expect(result.cleanedText).toContain(dates);
    expect(result.hasPhone).toBe(false);
  });

  it.each([
    '+93 700 123 456',
    '0700123456',
    '(070) 123-4567',
    '+93-70-123-4567',
    '06 12 34 56 78',
  ])('removes the phone number %s', (phone) => {
    const result = cleanCvText(`Call me: ${phone}`, owner);

    expect(result.cleanedText).toContain('[phone]');
    expect(result.cleanedText).not.toContain(phone);
    expect(result.hasPhone).toBe(true);
  });

  it('removes the phone number and keeps the dates in the same CV', () => {
    const text = 'Phone: +93 700 123 456\nBackend Developer 2021-01 - 2024-12';
    const result = cleanCvText(text, owner);

    expect(result.cleanedText).toContain('[phone]');
    expect(result.cleanedText).toContain('2021-01 - 2024-12');
    expect(result.hasPhone).toBe(true);
  });

  it('keeps the dates on the line after a phone number', () => {
    const text = '+93 700 123 456\n2021-01 - 2024-12 Backend Developer';
    const result = cleanCvText(text, owner);

    expect(result.cleanedText).toContain('[phone]');
    expect(result.cleanedText).toContain('2021-01 - 2024-12');
  });

  it('keeps two date ranges on two lines', () => {
    const text = '2021-01 - 2024-12\n2018-01 - 2020-12';
    const result = cleanCvText(text, owner);

    expect(result.cleanedText).toContain('2021-01 - 2024-12');
    expect(result.cleanedText).toContain('2018-01 - 2020-12');
    expect(result.hasPhone).toBe(false);
  });

  it('removes the email, the links and the owner name, and notes the email', () => {
    const text =
      'Ahmad Rahimi\nahmad@example.com\nhttps://github.com/ahmad\nBackend developer';
    const result = cleanCvText(text, owner);

    expect(result.cleanedText).not.toContain('ahmad@example.com');
    expect(result.cleanedText).not.toContain('github.com');
    expect(result.cleanedText).not.toContain('Ahmad');
    expect(result.cleanedText).toContain('[email]');
    expect(result.cleanedText).toContain('[link]');
    expect(result.cleanedText).toContain('[name]');
    expect(result.hasEmail).toBe(true);
    expect(result.hasPhone).toBe(false);
  });
});
