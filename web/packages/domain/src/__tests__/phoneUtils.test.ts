import { describe, expect, it } from 'vitest';
import {
  filterNumericInput,
  isValidIranianMobile,
  normalizeDigits,
} from '../utils/phoneUtils.js';

describe('phoneUtils', () => {
  it('normalizes Persian and Arabic-Indic digits to ASCII', () => {
    expect(normalizeDigits('۰۹۱۲۳۴۵۶۷۸۹')).toBe('09123456789');
    expect(normalizeDigits('٠٩١٥٢٤١٣٤٩٨')).toBe('09152413498');
    expect(normalizeDigits('۰9۱2-abc')).toBe('0912-abc');
  });

  it('filters non-digits and truncates to maxLength', () => {
    expect(filterNumericInput('۰۹۱۲-۳۴۵-۶۷۸۹۱۲۳', 11)).toBe('09123456789');
    expect(filterNumericInput('۸۷۷۹۹۹', 5)).toBe('87799');
  });

  it('validates 11-digit Iranian mobile numbers starting with 09', () => {
    expect(isValidIranianMobile('09152413498')).toBe(true);
    expect(isValidIranianMobile('۰۹۱۲۳۴۵۶۷۸۹')).toBe(true);
    expect(isValidIranianMobile('0912345678')).toBe(false);
    expect(isValidIranianMobile('08123456789')).toBe(false);
    expect(isValidIranianMobile('')).toBe(false);
  });
});
