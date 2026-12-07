import {
  caretAfterDigits,
  countDigits,
  formatBrazilianPhone,
  maskPhoneInput,
  normalizeBrazilianPhone,
  removeDigitAfter,
} from './phone';

describe('normalizeBrazilianPhone', () => {
  it.each([
    ['(11) 90000-0000', '5511900000000'],
    ['11 90000-0000', '5511900000000'],
    ['11900000000', '5511900000000'],
    ['+55 (11) 90000-0000', '5511900000000'],
    ['5511900000000', '5511900000000'],
    ['(21) 3000-0000', '552130000000'],
    ['+55 21 3000-0000', '552130000000'],
  ])('normalizes %s to %s', (input, expected) => {
    expect(normalizeBrazilianPhone(input)).toEqual({ ok: true, value: expected });
  });

  it('keeps an 11-digit number from area code 55 as a national number', () => {
    expect(normalizeBrazilianPhone('(55) 90000-0000')).toEqual({
      ok: true,
      value: '5555900000000',
    });
  });

  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['abc', 'empty'],
    ['90000-0000', 'invalid-length'],
    ['11 900000-00000', 'invalid-length'],
    ['(20) 90000-0000', 'invalid-area-code'],
    ['(10) 3000-0000', 'invalid-area-code'],
    ['(11) 80000-0000', 'invalid-number'],
    ['(11) 9000-0000', 'invalid-number'],
  ])('rejects %j with %s', (input, error) => {
    expect(normalizeBrazilianPhone(input)).toEqual({ ok: false, error });
  });
});

describe('formatBrazilianPhone', () => {
  it.each([
    ['5511900000000', '+55 (11) 90000-0000'],
    ['552130000000', '+55 (21) 3000-0000'],
  ])('formats %s as %s', (normalized, expected) => {
    expect(formatBrazilianPhone(normalized)).toBe(expected);
  });
});

describe('maskPhoneInput', () => {
  it.each([
    ['', ''],
    ['1', '(1'],
    ['11', '(11'],
    ['119', '(11) 9'],
    ['119000', '(11) 9000'],
    ['1190000', '(11) 9000-0'],
    ['1130000000', '(11) 3000-0000'],
    ['11900000000', '(11) 90000-0000'],
  ])('formats %j as %j while typing', (input, expected) => {
    expect(maskPhoneInput(input)).toBe(expected);
  });

  it.each([
    ['+', '+'],
    ['+5', '+5'],
    ['+55', '+55'],
    ['+551', '+55 (1'],
    ['+55 11 90000-0000', '+55 (11) 90000-0000'],
    ['+5521 3000-0000', '+55 (21) 3000-0000'],
  ])('keeps the country code when it starts with "+" (%j)', (input, expected) => {
    expect(maskPhoneInput(input)).toBe(expected);
  });

  it('treats more than 11 digits as a number with the country code', () => {
    expect(maskPhoneInput('5511900000000')).toBe('+55 (11) 90000-0000');
  });

  it('keeps an 11-digit number from area code 55 as a national number', () => {
    expect(maskPhoneInput('55900000000')).toBe('(55) 90000-0000');
  });

  it('drops letters and symbols', () => {
    expect(maskPhoneInput('tel: 11.90000.0000 (cel)')).toBe('(11) 90000-0000');
  });

  it('keeps extra digits, so the validation can point them out', () => {
    expect(maskPhoneInput('+55 11 90000-00001')).toBe('+55 (11) 90000-00001');
    expect(normalizeBrazilianPhone(maskPhoneInput('+55 11 90000-00001'))).toEqual({
      ok: false,
      error: 'invalid-length',
    });
  });

  it('keeps a long number that does not start with 55 as a national number', () => {
    expect(maskPhoneInput('113980000000')).toBe('(11) 39800-00000');
  });

  it.each(['(11) 90000-0000', '+55 (21) 3000-0000', '(11) 9000'])(
    'leaves an already masked value unchanged (%j)',
    (masked) => {
      expect(maskPhoneInput(masked)).toBe(masked);
    },
  );

  it('produces a value that the validation accepts', () => {
    expect(normalizeBrazilianPhone(maskPhoneInput('11900000000'))).toEqual({
      ok: true,
      value: '5511900000000',
    });
  });
});

describe('caretAfterDigits', () => {
  it('places the caret right after the given digit', () => {
    expect(caretAfterDigits('(11) 90000-0000', 3)).toBe(6);
  });

  it('skips the separators after the digit', () => {
    expect(caretAfterDigits('(11) 90000-0000', 7)).toBe(10);
  });

  it('places the caret at the start when no digit comes before it', () => {
    expect(caretAfterDigits('(11) 90000-0000', 0)).toBe(0);
  });

  it('places the caret after the "+" when no digit comes before it', () => {
    expect(caretAfterDigits('+55 (11) 9', 0)).toBe(1);
  });

  it('places the caret at the end when there are fewer digits than asked', () => {
    expect(caretAfterDigits('(11', 5)).toBe(3);
  });
});

describe('countDigits', () => {
  it('counts only digits', () => {
    expect(countDigits('+55 (11) 9')).toBe(5);
  });
});

describe('removeDigitAfter', () => {
  it('removes the first digit after a separator', () => {
    expect(removeDigitAfter('(11) 90000000', 9)).toBe('(11) 9000000');
  });

  it('removes the digit right at the position', () => {
    expect(removeDigitAfter('(11) 9000', 6)).toBe('(11) 900');
  });

  it('leaves the text unchanged when no digit follows', () => {
    expect(removeDigitAfter('(11) 9000-', 10)).toBe('(11) 9000-');
  });
});
