import { describe, expect, it } from 'vitest';
import {
  SUBSCRIPTION_REGISTER_CONFIRM,
  SUBSCRIPTION_REGISTER_SUBTITLE,
  SUBSCRIPTION_REGISTER_TITLE,
  SUBSCRIPTION_SCREEN_TITLE,
} from '../SubscriptionContract.js';

describe('SubscriptionContract constants', () => {
  it('matches the Compose RTL copy exactly', () => {
    expect(SUBSCRIPTION_SCREEN_TITLE).toBe('تعرفه‌های اشتراک');
    expect(SUBSCRIPTION_REGISTER_TITLE).toBe('ورود یا ثبت‌نام برای خرید اشتراک');
    expect(SUBSCRIPTION_REGISTER_SUBTITLE).toContain('اشتراک ویژه');
    expect(SUBSCRIPTION_REGISTER_CONFIRM).toBe('تایید و ادامه خرید');
  });
});
