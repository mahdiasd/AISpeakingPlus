import { GameText, GlassCard, toFaDigits } from '@aispeaking/ui';

export interface LeitnerStatsSummaryProps {
  readonly totalCards: number;
  readonly dueCards: number;
  readonly masteredCards: number;
}

interface StatItem {
  readonly label: string;
  readonly value: number;
  readonly accent: string;
}

/** Compact three-up stat strip: total cards, cards due today, and mastered (Box 5) cards. */
export function LeitnerStatsSummary({
  totalCards,
  dueCards,
  masteredCards,
}: LeitnerStatsSummaryProps) {
  const items: readonly StatItem[] = [
    { label: 'کل کارت‌ها', value: totalCards, accent: 'var(--game-text-primary)' },
    { label: 'آماده مرور', value: dueCards, accent: 'var(--game-sky)' },
    { label: 'تسلط‌یافته', value: masteredCards, accent: 'var(--game-gold)' },
  ];

  return (
    <GlassCard
      as="section"
      tone="slate"
      borderRadius={22}
      className="leitner-stats-card"
      contentClassName="leitner-stats-content"
      aria-label="آمار جعبه لایتنر"
    >
      {items.map((item) => (
        <div key={item.label} className="leitner-stat">
          <span className="leitner-stat-value" style={{ color: item.accent }}>
            {toFaDigits(item.value)}
          </span>
          <GameText size={11} lineHeight={16} color="var(--game-text-secondary)" align="center">
            {item.label}
          </GameText>
        </div>
      ))}
    </GlassCard>
  );
}
