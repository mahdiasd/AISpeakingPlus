/**
 * Converts Persian (`۰-۹`) and Arabic-Indic (`٠-٩`) digits to ASCII (`0-9`).
 */
export function normalizeDigits(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code >= 0x06f0 && code <= 0x06f9) {
      out += String.fromCharCode(code - 0x06f0 + 0x30);
    } else if (code >= 0x0660 && code <= 0x0669) {
      out += String.fromCharCode(code - 0x0660 + 0x30);
    } else {
      out += input[i] ?? '';
    }
  }
  return out;
}

/**
 * Normalizes Persian/Arabic digits, strips non-ASCII-digit characters, and truncates to `maxLength`.
 */
export function filterNumericInput(input: string, maxLength: number): string {
  return normalizeDigits(input).replace(/\D/g, '').slice(0, maxLength);
}

/**
 * Validates an 11-digit Iranian mobile number starting with `09`.
 */
export function isValidIranianMobile(phone: string): boolean {
  const normalized = normalizeDigits(phone.trim());
  return /^09\d{9}$/.test(normalized);
}
