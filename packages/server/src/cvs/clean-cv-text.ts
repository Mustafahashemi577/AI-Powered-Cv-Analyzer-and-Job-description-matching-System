// Patterns for the details we remove
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const LINK = /(?:https?:\/\/|www\.)\S+|\b(?:linkedin|github)\.com\/\S+/gi;
// Digits with spaces, brackets, dots and dashes between them.
// New lines are not allowed, so a phone number never runs into the dates on the next line.
const PHONE = /\+?\d[\d \t\u00A0().-]{7,}\d/g;

// Characters of a CV we send at most (a normal CV is far shorter)
const MAX_CHARS = 30000;

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// A year such as 2021, and a number the size of a month such as 01 or 12
const isYear = (token: string) => /^(19|20)\d{2}$/.test(token);
const isMonthSized = (token: string) => /^\d{1,2}$/.test(token);

// "2021-01 - 2024-12" and "01.2021 - 12.2024" are date ranges, not phone numbers:
// they have a year, and every number in them is a year or a month-sized number.
function isDateRange(match: string) {
  const numbers = match.split(/\D+/).filter(Boolean);
  return (
    numbers.some(isYear) && numbers.every((n) => isYear(n) || isMonthSized(n))
  );
}

// A phone number has at least 9 digits and is not a date range
function isPhone(match: string) {
  return match.replace(/\D/g, '').length >= 9 && !isDateRange(match);
}

export function cleanCvText(
  text: string,
  owner: { firstName: string; lastName: string },
) {
  // Look for contact details BEFORE removing them
  const hasEmail = new RegExp(EMAIL).test(text);
  const hasPhone = (text.match(PHONE) ?? []).some(isPhone);

  let cleaned = text
    .replace(EMAIL, '[email]')
    .replace(LINK, '[link]')
    .replace(PHONE, (match) => (isPhone(match) ? '[phone]' : match));

  // Remove the owner's name too (it also helps fairness)
  for (const name of [owner.firstName, owner.lastName]) {
    if (name.trim().length >= 2) {
      cleaned = cleaned.replace(
        new RegExp(`\\b${escapeRegExp(name.trim())}\\b`, 'gi'),
        '[name]',
      );
    }
  }

  return { cleanedText: cleaned.slice(0, MAX_CHARS), hasEmail, hasPhone };
}
