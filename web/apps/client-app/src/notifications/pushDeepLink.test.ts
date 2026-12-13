import { describe, expect, it } from 'vitest';
import { resolvePushRoute } from './pushDeepLink.js';

const ORIGIN = 'https://staging.aispeaking.ir';

describe('resolvePushRoute', () => {
  it('maps screens to React routes', () => {
    expect(resolvePushRoute({ screen: 'leitner' }, ORIGIN)).toBe('/leitner');
    expect(resolvePushRoute({ screen: 'sub' }, ORIGIN)).toBe('/subscription');
    expect(resolvePushRoute({ screen: 'none' }, ORIGIN)).toBeNull();
    expect(resolvePushRoute({}, ORIGIN)).toBeNull();
  });

  it('maps stage ids to chat routes', () => {
    expect(resolvePushRoute({ screen: 'chat', stage_id: 'stage-01' }, ORIGIN)).toBe('/chat/stage-01');
  });

  it('normalises legacy hash and absolute links', () => {
    expect(resolvePushRoute({ url: '/#chat?stageId=s2' }, ORIGIN)).toBe('/chat/s2');
    expect(resolvePushRoute({ url: '/#subscription' }, ORIGIN)).toBe('/subscription');
    expect(resolvePushRoute({ url: `${ORIGIN}/app/profile` }, ORIGIN)).toBe('/profile');
  });

  it('ignores foreign origins', () => {
    expect(resolvePushRoute({ url: 'https://evil.example/x', screen: 'profile' }, ORIGIN)).toBe('/profile');
  });
});
