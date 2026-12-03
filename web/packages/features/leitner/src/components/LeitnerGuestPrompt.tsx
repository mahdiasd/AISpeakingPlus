import { GameButton, GameText, GlassCard, flashcardIconSrc } from '@aispeaking/ui';

export interface LeitnerGuestPromptProps {
  readonly onLogin: () => void;
}

/**
 * Guest prompt shown in place of the deck: the Leitner endpoints require authentication,
 * so guests are invited to sign in instead of triggering a `401` request.
 */
export function LeitnerGuestPrompt({ onLogin }: LeitnerGuestPromptProps) {
  return (
    <div className="leitner-guest">
      <GlassCard
        as="section"
        tone="violet"
        borderRadius={26}
        className="leitner-guest-card"
        contentClassName="leitner-guest-content"
        aria-label="ورود به جعبه لایتنر"
      >
        <img src={flashcardIconSrc} alt="" className="leitner-guest-icon" />
        <GameText size={18} lineHeight={28} bold align="center">
          جعبه لایتنر
        </GameText>
        <GameText size={13} lineHeight={22} color="var(--game-text-secondary)" align="center">
          برای ساخت فلش‌کارت، مرور با فاصله‌های هوشمند و یادآور روزانه، وارد حساب خود شوید.
        </GameText>
        <GameButton text="ورود / ثبت‌نام" fullWidth onClick={onLogin} />
      </GlassCard>
    </div>
  );
}
