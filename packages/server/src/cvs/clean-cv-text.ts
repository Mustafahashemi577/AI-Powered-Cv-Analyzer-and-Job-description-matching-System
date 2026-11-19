// Patterns for the details we remove
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const LINK = /(?:https?:\/\/|www\.)\S+|\b(?:linkedin|github)\.com\/\S+/gi;
const PHONE = /\+?\d[\d\s().-]{7,}\d/g;

// Characters of a CV we send at most (a normal CV is far shorter)
const MAX_CHARS = 30000;

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// A phone number has at least 9 digits. This keeps "2019 - 2023" safe.
function isPhone(match: string) {
  return match.replace(/\D/g, '').length >= 9;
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
