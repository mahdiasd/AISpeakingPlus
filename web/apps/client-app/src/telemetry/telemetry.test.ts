import { describe, expect, it } from 'vitest';
import {
  normalizeError,
  resolveScreenName,
  sanitizeParams,
  stripPathQuery,
} from './telemetry.js';

describe('resolveScreenName', () => {
  it('maps core routes to canonical Firebase screen names', () => {
    expect(resolveScreenName('/')).toBe('splash');
    expect(resolveScreenName('/home')).toBe('home');
    expect(resolveScreenName('/main')).toBe('home');
    expect(resolveScreenName('/stages/')).toBe('stages');
    expect(resolveScreenName('/leaderboard')).toBe('leaderboard');
    expect(resolveScreenName('/leitner')).toBe('leitner');
    expect(resolveScreenName('/profile')).toBe('profile');
    expect(resolveScreenName('/subscription')).toBe('subscription');
    expect(resolveScreenName('/payment-result')).toBe('payment_result');
    expect(resolveScreenName('/placement-test')).toBe('placement_test');
  });

  it('aggregates all dynamic chat stage routes under chat', () => {
    expect(resolveScreenName('/chat/stage-01-intro')).toBe('chat');
    expect(resolveScreenName('/chat/stage-21-ordering-takeaway')).toBe('chat');
  });

  it('strips query strings and hashes from paths', () => {
    expect(stripPathQuery('/payment-result?Authority=SECRET&Status=OK')).toBe('/payment-result');
    expect(resolveScreenName('/payment-result?Authority=SECRET&Status=OK')).toBe('payment_result');
    expect(stripPathQuery('/home#top')).toBe('/home');
  });
});

describe('sanitizeParams', () => {
  it('drops forbidden PII keys and null/undefined values', () => {
    const clean = sanitizeParams({
      stage_id: 'stage-1',
      phone: '09123456789',
      phone_number: '09123456789',
      mobile: '09123456789',
      otp: '12345',
      token: 'jwt-secret',
      jwt: 'jwt-secret',
      access_token: 'secret',
      refresh_token: 'secret',
      fcm_token: 'push-secret',
      password: 'pw',
      email: 'a@b.com',
      authority: 'zarinpal-auth',
      empty: undefined,
      missing: null,
    });
    expect(clean).toEqual({ stage_id: 'stage-1' });
  });

  it('truncates long keys and values and caps parameter count at 25', () => {
    const raw: Record<string, string> = {};
    for (let i = 0; i < 30; i += 1) {
      raw[`param_${i}_${'k'.repeat(50)}`] = 'v'.repeat(150);
    }
    const clean = sanitizeParams(raw);
    const entries = Object.entries(clean);
    expect(entries).toHaveLength(25);
    for (const [k, v] of entries) {
      expect(k.length).toBeLessThanOrEqual(40);
      expect(String(v).length).toBeLessThanOrEqual(100);
    }
  });
});

describe('normalizeError', () => {
  it('extracts message and stack from Error instances', () => {
    const err = new Error('boom');
    const result = normalizeError(err);
    expect(result.message).toBe('boom');
    expect(result.stack).toContain('boom');
  });

  it('handles string and non-Error values safely', () => {
    expect(normalizeError('raw failure').message).toBe('raw failure');
    expect(normalizeError({ code: 500 }).message).toBe('{"code":500}');
  });
});
