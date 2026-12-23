import { GameButton } from '../components/GameButton.js';
import { GameModal } from '../components/GameModal.js';
import { GameStars } from '../components/GameStars.js';
import { GameText } from '../components/GameText.js';
import { StarIcon } from '../icons/Icons.js';
import { toFaDigits } from '../utils/faDigits.js';

export interface ScoringGuideDialogProps {
  readonly visible: boolean;
  readonly onDismiss: () => void;
}

interface RubricRow {
  readonly condition: string;
  readonly stars: number;
  readonly score: number;
}

const RUBRIC_ROWS: readonly RubricRow[] = [
  { condition: 'هدف کامل نشده', stars: 0, score: 0 },
  { condition: '۰ جریمه', stars: 3, score: 100 },
  { condition: '۱ جریمه', stars: 2, score: 85 },
  { condition: '۲ جریمه', stars: 1, score: 70 },
  { condition: '۳ جریمه یا بیشتر', stars: 0, score: 50 },
];

/**
 * Shared Apple Liquid Glass dialog matching `SupportDialog` / `AnnouncementDialog`
 * tokens and structure, explaining how stars and stage scores are calculated.
 */
export function ScoringGuideDialog({ visible, onDismiss }: ScoringGuideDialogProps) {
  return (
    <GameModal visible={visible} onDismiss={onDismiss} ariaLabel="راهنمای امتیازدهی و ستاره‌ها">
      <div
        dir="rtl"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
          padding: '24px',
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '56px',
            height: '56px',
            borderRadius: '18px',
            backgroundColor: 'color-mix(in srgb, var(--game-gold) 15%, transparent)',
            border: '1px solid color-mix(in srgb, var(--game-gold) 35%, transparent)',
            color: 'var(--game-gold)',
          }}
        >
          <StarIcon style={{ width: '28px', height: '28px' }} />
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <GameText size={18} bold align="center" color="var(--game-text-primary)">
            راهنمای امتیازدهی و ستاره‌ها
          </GameText>
          <GameText size={13} lineHeight={21} color="var(--game-text-secondary)" align="center">
            تعداد جریمه‌ها از جمع خطاهای گرامری و راهنماهای استفاده‌شده به دست میاد:
          </GameText>
        </div>

        <div
          style={{
            width: '100%',
            padding: '10px 14px',
            borderRadius: '14px',
            backgroundColor: 'var(--game-support-badge-bg)',
            border: '1px solid var(--game-support-badge-border)',
            textAlign: 'center',
            boxSizing: 'border-box',
          }}
        >
          <GameText size={13} bold color="var(--game-blue)" align="center">
            جریمه‌ها = خطای گرامری + تعداد راهنما
          </GameText>
        </div>

        <div
          style={{
            width: '100%',
            borderRadius: '18px',
            overflow: 'hidden',
            backgroundColor: 'var(--game-surface-item-bg)',
            border: '1px solid var(--game-surface-item-border)',
            boxSizing: 'border-box',
          }}
        >
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              tableLayout: 'fixed',
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: 'var(--game-panel-raised)',
                  borderBottom: '1px solid var(--game-surface-item-border)',
                }}
              >
                <th style={{ padding: '10px 14px', textAlign: 'start', width: '44%' }}>
                  <GameText size={12} bold color="var(--game-text-secondary)">
                    شرایط
                  </GameText>
                </th>
                <th style={{ padding: '10px 8px', textAlign: 'center', width: '34%' }}>
                  <GameText size={12} bold color="var(--game-text-secondary)">
                    ستاره
                  </GameText>
                </th>
                <th style={{ padding: '10px 14px', textAlign: 'center', width: '22%' }}>
                  <GameText size={12} bold color="var(--game-text-secondary)">
                    امتیاز
                  </GameText>
                </th>
              </tr>
            </thead>
            <tbody>
              {RUBRIC_ROWS.map((row, index) => (
                <tr
                  key={row.condition}
                  style={{
                    borderBottom:
                      index < RUBRIC_ROWS.length - 1
                        ? '1px solid var(--game-surface-item-border)'
                        : 'none',
                  }}
                >
                  <td style={{ padding: '11px 14px', textAlign: 'start' }}>
                    <GameText size={12.5} color="var(--game-text-primary)">
                      {row.condition}
                    </GameText>
                  </td>
                  <td style={{ padding: '11px 8px', textAlign: 'center' }}>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <GameStars
                        stars={row.stars}
                        total={3}
                        size={16}
                        spacing={2}
                        earnedTint="#FFD60A"
                      />
                    </div>
                  </td>
                  <td style={{ padding: '11px 14px', textAlign: 'center' }}>
                    <GameText
                      size={13}
                      bold
                      color={row.score >= 85 ? 'var(--game-gold)' : 'var(--game-text-primary)'}
                    >
                      {toFaDigits(row.score)}
                    </GameText>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <GameText size={12} lineHeight={19} color="var(--game-text-secondary)" align="center">
          برای ثبت امتیاز و باز شدن مرحله بعدی، حتماً هدف مرحله رو کامل کن.
        </GameText>

        <div style={{ width: '100%', paddingTop: '2px' }}>
          <GameButton
            text="بستن"
            variant="glass"
            height={46}
            textSize={14}
            fullWidth
            onClick={onDismiss}
          />
        </div>
      </div>
    </GameModal>
  );
}
