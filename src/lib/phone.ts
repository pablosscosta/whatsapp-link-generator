const COUNTRY_CODE = '55';

// Brazilian area codes (DDD) in use, per Anatel's numbering plan.
const AREA_CODES = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37, 38, 41, 42, 43,
  44, 45, 46, 47, 48, 49, 51, 53, 54, 55, 61, 62, 63, 64, 65, 66, 67, 68, 69, 71, 73, 74, 75, 77,
  79, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92, 93, 94, 95, 96, 97, 98, 99,
]);

export type PhoneError = 'empty' | 'invalid-length' | 'invalid-area-code' | 'invalid-number';

export type PhoneResult = { ok: true; value: string } | { ok: false; error: PhoneError };

/**
 * Validates a Brazilian phone number typed in any common format
 * ("(11) 90000-0000", "+55 11 90000-0000", "11900000000") and returns it
 * as digits only, prefixed with the country code, as wa.me expects.
 */
export function normalizeBrazilianPhone(input: string): PhoneResult {
  const digits = input.replace(/\D/g, '');
  if (digits === '') {
    return { ok: false, error: 'empty' };
  }

  const national = stripCountryCode(digits);
  if (national.length !== 10 && national.length !== 11) {
    return { ok: false, error: 'invalid-length' };
  }

  if (!AREA_CODES.has(Number(national.slice(0, 2)))) {
    return { ok: false, error: 'invalid-area-code' };
  }

  if (!isValidSubscriberNumber(national.slice(2))) {
    return { ok: false, error: 'invalid-number' };
  }

  return { ok: true, value: COUNTRY_CODE + national };
}

/**
 * Formats a number returned by normalizeBrazilianPhone for display:
 * "5511900000000" becomes "+55 (11) 90000-0000".
 */
export function formatBrazilianPhone(normalized: string): string {
  const national = normalized.slice(COUNTRY_CODE.length);
  const areaCode = national.slice(0, 2);
  const subscriber = national.slice(2);
  const lastFourStart = subscriber.length - 4;
  return `+${COUNTRY_CODE} (${areaCode}) ${subscriber.slice(0, lastFourStart)}-${subscriber.slice(lastFourStart)}`;
}

const NATIONAL_MAX_DIGITS = 11;

/**
 * Formats a phone number while it is typed or pasted: "11900000000" becomes
 * "(11) 90000-0000" and "+5511900000000" becomes "+55 (11) 90000-0000".
 * It only formats and never drops digits: normalizeBrazilianPhone decides
 * whether the number is valid and tells the user what is wrong.
 */
export function maskPhoneInput(input: string): string {
  const digits = input.replace(/\D/g, '');
  // Without "+", only a Brazilian country code turns a long number into an international one.
  const international =
    input.trimStart().startsWith('+') ||
    (digits.length > NATIONAL_MAX_DIGITS && digits.startsWith(COUNTRY_CODE));
  if (!international) {
    return maskNational(digits);
  }
  if (digits.length <= 2) {
    return `+${digits}`;
  }
  return `+${digits.slice(0, 2)} ${maskNational(digits.slice(2))}`;
}

/**
 * Where the caret goes after masking: right after the same number of digits
 * that were before it, so editing in the middle does not jump to the end.
 */
export function caretAfterDigits(masked: string, digitCount: number): number {
  if (digitCount <= 0) {
    return masked.startsWith('+') ? 1 : 0;
  }
  let seen = 0;
  for (let index = 0; index < masked.length; index++) {
    if (/\d/.test(masked.charAt(index))) {
      seen++;
      if (seen === digitCount) return index + 1;
    }
  }
  return masked.length;
}

export function countDigits(text: string): number {
  return text.replace(/\D/g, '').length;
}

/** Removes the first digit at or after `position`; the text is unchanged when there is none. */
export function removeDigitAfter(text: string, position: number): string {
  const offset = text.slice(position).search(/\d/);
  if (offset === -1) return text;
  const index = position + offset;
  return text.slice(0, index) + text.slice(index + 1);
}

// "(11", "(11) 9000", "(11) 9000-0000" (landline) and "(11) 90000-0000" (mobile).
// Extra digits stay after the hyphen, so the user sees them.
function maskNational(digits: string): string {
  if (digits === '') return '';
  const areaCode = digits.slice(0, 2);
  const subscriber = digits.slice(2);
  if (subscriber === '') return `(${areaCode}`;
  if (subscriber.length <= 4) return `(${areaCode}) ${subscriber}`;
  const split = subscriber.length >= 9 ? 5 : 4;
  return `(${areaCode}) ${subscriber.slice(0, split)}-${subscriber.slice(split)}`;
}

// 12 or 13 digits starting with 55 carry the country code. An 11-digit number
// starting with 55 is a national number from area code 55, so it is kept.
function stripCountryCode(digits: string): string {
  const hasCountryCode =
    digits.startsWith(COUNTRY_CODE) && (digits.length === 12 || digits.length === 13);
  return hasCountryCode ? digits.slice(COUNTRY_CODE.length) : digits;
}

// Mobile numbers have 9 digits starting with 9; landlines have 8 digits starting with 2 to 5.
function isValidSubscriberNumber(subscriber: string): boolean {
  if (subscriber.length === 9) {
    return subscriber.startsWith('9');
  }
  return /^[2-5]/.test(subscriber);
}
