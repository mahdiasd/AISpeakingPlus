import { toFaDigits, GameText } from '@aispeaking/ui';

export interface ActiveSubscriberBannerProps {
  readonly activePlanTitle: string;
  readonly remainingDays: number;
}

/** Translucent emerald glass banner shown when the user already has an active subscription. */
export function ActiveSubscriberBanner({
  activePlanTitle,
  remainingDays,
}: ActiveSubscriberBannerProps) {
  return (
    <div className="subscription-active-banner" role="status">
      <GameText size={12.5} lineHeight={19} bold align="center" color="var(--sub-emerald-fg)">
        {`✨ اشتراک فعال: پلن ${activePlanTitle} · ${toFaDigits(remainingDays)} روز باقی‌مانده`}
      </GameText>
    </div>
  );
}
