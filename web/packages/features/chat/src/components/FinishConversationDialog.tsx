import { useEffect, useState, type ReactNode } from 'react';
import type { EvaluationSession } from '@aispeaking/domain';
import {
  AlertCircleIcon,
  AppBackButton,
  CheckedIcon,
  CloseIcon,
  GameButton,
  GameModal,
  GameStars,
  GameText,
  LampIcon,
  SpellCheckIcon,
  StarIcon,
  toFaDigits,
} from '@aispeaking/ui';

export interface FinishConversationDialogProps {
  readonly visible: boolean;
  readonly evaluation: EvaluationSession;
  readonly onContinueChatting: () => void;
  readonly onReplayStage: () => void;
  readonly onConfirmAndNext: () => void;
  readonly onDismissRequest: () => void;
  readonly onExitWithoutSave?: () => void;
}

/**
 * 2026 Apple Liquid Glass finish & evaluation modal with an animated summary and an
 * interactive grammar-error inspection subview.
 */
export function FinishConversationDialog({
  visible,
  evaluation,
  onContinueChatting,
  onReplayStage,
  onConfirmAndNext,
  onDismissRequest,
  onExitWithoutSave,
}: FinishConversationDialogProps) {
  const [viewingErrors, setViewingErrors] = useState(false);

  useEffect(() => {
    if (visible) setViewingErrors(false);
  }, [visible, evaluation]);

  if (!visible) return null;

  return (
    <GameModal visible={visible} onDismiss={onDismissRequest} ariaLabel="کارنامه مرحله">
      {viewingErrors ? (
        <GrammarErrorsDetailView errors={evaluation.grammarErrors} onBack={() => setViewingErrors(false)} />
      ) : (
        <EvaluationSummaryView
          evaluation={evaluation}
          onViewGrammarErrors={() => setViewingErrors(true)}
          onContinueChatting={onContinueChatting}
          onReplayStage={onReplayStage}
          onConfirmAndNext={onConfirmAndNext}
          onDismiss={onDismissRequest}
          onExitWithoutSave={onExitWithoutSave ?? onDismissRequest}
        />
      )}
    </GameModal>
  );
}

function EvaluationSummaryView({
  evaluation,
  onViewGrammarErrors,
  onContinueChatting,
  onReplayStage,
  onConfirmAndNext,
  onDismiss,
  onExitWithoutSave,
}: {
  readonly evaluation: EvaluationSession;
  readonly onViewGrammarErrors: () => void;
  readonly onContinueChatting: () => void;
  readonly onReplayStage: () => void;
  readonly onConfirmAndNext: () => void;
  readonly onDismiss: () => void;
  readonly onExitWithoutSave: () => void;
}) {
  const isGoalDone = evaluation.objectiveCompleted;
  const stars = isGoalDone ? evaluation.calculatedStars : 0;
  const isPerfect = stars >= 3 && isGoalDone;
  const starsMessage =
    stars === 3
      ? 'شاهکار! همه ستاره‌ها رو گرفتی 🌟'
      : stars === 2
        ? 'آفرین! خیلی خوب صحبت کردی 👏'
        : stars === 1
          ? 'مرحله با موفقیت کامل شد ✅'
          : 'مرحله با موفقیت کامل شد! 🎯';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px' }}>
        <button
          type="button"
          aria-label="بستن"
          onClick={onDismiss}
          className="ai-pressable"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '32px',
            height: '32px',
            borderRadius: '9999px',
            border: 'none',
            background: 'var(--game-surface-item-bg)',
            color: 'var(--game-text-secondary)',
            cursor: 'pointer',
          }}
        >
          <CloseIcon style={{ width: '15px', height: '15px' }} />
        </button>

        {evaluation.score > 0 ? (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 10px',
              borderRadius: '9999px',
              border: '1px solid color-mix(in srgb, #FFD60A 45%, transparent)',
              background: 'color-mix(in srgb, #FFD60A 14%, transparent)',
              color: '#B45309',
            }}
          >
            <StarIcon style={{ width: '13px', height: '13px' }} />
            <GameText size={12} bold color="#B45309">
              +{toFaDigits(evaluation.score)} امتیاز
            </GameText>
            {evaluation.isHighScore ? (
              <span
                style={{
                  fontSize: '9.5px',
                  fontWeight: 700,
                  color: '#FF453A',
                  background: 'color-mix(in srgb, #FF453A 20%, transparent)',
                  borderRadius: '9999px',
                  padding: '1px 6px',
                }}
              >
                رکورد!
              </span>
            ) : null}
          </div>
        ) : (
          <div style={{ width: '32px' }} />
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '4px 16px' }}>
        {isGoalDone ? (
          <>
            <GameStars stars={stars} total={3} size={44} spacing={8} earnedTint="#FFD60A" />
            <GameText size={17} bold align="center">
              {starsMessage}
            </GameText>
          </>
        ) : (
          <>
            <span
              aria-hidden="true"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '52px',
                height: '52px',
                borderRadius: '9999px',
                color: '#FF453A',
                background: 'color-mix(in srgb, #FF453A 14%, transparent)',
                border: '1.5px solid color-mix(in srgb, #FF453A 50%, transparent)',
              }}
            >
              <AlertCircleIcon style={{ width: '28px', height: '28px' }} />
            </span>
            <GameText size={17} bold align="center" color="#FF453A">
              هدف مرحله هنوز کامل نشده!
            </GameText>
            <GameText size={12} lineHeight={18} align="center" color="var(--game-text-secondary)">
              برای دریافت ستاره، گفتگو را تا برآورده شدن هدف ادامه بده.
            </GameText>
          </>
        )}
      </div>

      <div style={{ display: 'flex', gap: '10px', padding: '10px 16px' }}>
        <MetricCard
          label="خطای گرامری"
          value={toFaDigits(evaluation.grammarErrorsCount)}
          hasErrors={evaluation.grammarErrorsCount > 0}
          onViewErrors={onViewGrammarErrors}
          icon={<SpellCheckIcon style={{ width: '16px', height: '16px' }} />}
        />
        <MetricCard
          label="راهنما استفاده‌شده"
          value={toFaDigits(evaluation.hintsUsedCount)}
          hasErrors={evaluation.hintsUsedCount > 0}
          icon={<LampIcon style={{ width: '16px', height: '16px' }} />}
          hintText={evaluation.hintsUsedCount === 0 ? 'بدون راهنما 💡' : `${toFaDigits(evaluation.hintsUsedCount)} بار`}
        />
      </div>

      {isGoalDone && evaluation.feedbackFa.trim().length > 0 ? (
        <div dir="rtl" style={{ margin: '6px 16px', padding: '10px 12px', borderRadius: '16px', background: 'var(--game-panel-raised)', border: '1px solid var(--game-stroke)', display: 'flex', gap: '8px' }}>
          <LampIcon style={{ width: '16px', height: '16px', color: '#64D2FF', flexShrink: 0, marginTop: '2px' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <GameText size={11} bold color="#64D2FF">
              نظر مربی هوشمند
            </GameText>
            <GameText size={12} lineHeight={18}>
              {evaluation.feedbackFa.trim()}
            </GameText>
          </div>
        </div>
      ) : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '10px 16px 16px' }}>
        {isGoalDone ? (
          <>
            <GameButton text="ثبت نتیجه و ادامه مسیر" variant="primary" onClick={onConfirmAndNext} fullWidth height={46} />
            <div style={{ display: 'flex', gap: '8px' }}>
              {!isPerfect ? (
                <div style={{ flex: 1 }}>
                  <GameButton text="تلاش مجدد" variant="gold" onClick={onReplayStage} fullWidth height={40} textSize={12.5} />
                </div>
              ) : null}
              <div style={{ flex: 1 }}>
                <GameButton text="ادامه گفتگو" variant="glass" onClick={onContinueChatting} fullWidth height={40} textSize={12.5} />
              </div>
            </div>
          </>
        ) : (
          <>
            <GameButton
              text="ادامه گفتگو برای تکمیل هدف"
              variant="primary"
              onClick={onContinueChatting}
              fullWidth
              height={46}
            />
            <div style={{ display: 'flex', gap: '8px' }}>
              <div style={{ flex: 1 }}>
                <GameButton text="تلاش از ابتدا" variant="gold" onClick={onReplayStage} fullWidth height={40} textSize={12.5} />
              </div>
              <div style={{ flex: 1 }}>
                <GameButton text="خروج بدون ثبت" variant="glass" onClick={onExitWithoutSave} fullWidth height={40} textSize={12.5} />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  hasErrors,
  onViewErrors,
  hintText,
  icon,
}: {
  readonly label: string;
  readonly value: string;
  readonly hasErrors: boolean;
  readonly onViewErrors?: () => void;
  readonly hintText?: string;
  readonly icon: ReactNode;
}) {
  const accent = hasErrors && onViewErrors ? '#FF453A' : '#64D2FF';
  return (
    <div
      onClick={hasErrors && onViewErrors ? onViewErrors : undefined}
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '4px',
        padding: '12px 10px',
        borderRadius: '18px',
        background: `color-mix(in srgb, ${accent} 12%, transparent)`,
        border: `1px solid color-mix(in srgb, ${accent} 45%, transparent)`,
        cursor: hasErrors && onViewErrors ? 'pointer' : 'default',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: accent }}>
        {icon}
        <GameText size={12} color="var(--game-text-secondary)">
          {label}
        </GameText>
      </div>
      <GameText size={22} bold color={accent}>
        {value}
      </GameText>
      {hasErrors && onViewErrors ? (
        <span
          style={{
            fontSize: '10.5px',
            fontWeight: 700,
            color: accent,
            background: `color-mix(in srgb, ${accent} 18%, transparent)`,
            borderRadius: '9999px',
            padding: '3px 8px',
          }}
        >
          مشاهده خطاها
        </span>
      ) : (
        <GameText size={11} bold color={accent}>
          {hintText ?? (hasErrors ? '' : 'عالی و بدون خطا ✨')}
        </GameText>
      )}
    </div>
  );
}

function GrammarErrorsDetailView({
  errors,
  onBack,
}: {
  readonly errors: readonly { original: string; correction: string; explanationFa: string }[];
  readonly onBack: () => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', paddingBottom: '6px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px' }}>
        <AppBackButton onClick={onBack} />
        <GameText size={15} bold align="center">
          بررسی خطاهای گرامری ({toFaDigits(errors.length)})
        </GameText>
        <div style={{ width: '38px' }} aria-hidden="true" />
      </div>

      {errors.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', padding: '32px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '52px',
              height: '52px',
              borderRadius: '9999px',
              color: '#64D2FF',
              background: 'color-mix(in srgb, #64D2FF 16%, transparent)',
            }}
          >
            <CheckedIcon style={{ width: '28px', height: '28px' }} />
          </span>
          <GameText size={14} bold align="center">
            هیچ خطای گرامری ثبت نشده است!
          </GameText>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '380px', overflowY: 'auto', padding: '6px 16px' }}>
          {errors.map((error, index) => (
            <GrammarErrorCard key={index} index={index + 1} error={error} />
          ))}
        </div>
      )}

      <div style={{ padding: '6px 16px' }}>
        <GameButton text="متوجه شدم، بازگشت به کارنامه" variant="primary" onClick={onBack} fullWidth height={44} />
      </div>
    </div>
  );
}

function GrammarErrorCard({
  index,
  error,
}: {
  readonly index: number;
  readonly error: { original: string; correction: string; explanationFa: string };
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '12px', borderRadius: '16px', background: 'var(--game-panel-raised)', border: '1px solid var(--game-stroke)' }}>
      <span
        style={{
          alignSelf: 'flex-start',
          fontSize: '11px',
          fontWeight: 700,
          color: '#FF453A',
          background: 'color-mix(in srgb, #FF453A 16%, transparent)',
          borderRadius: '9999px',
          padding: '2px 8px',
        }}
      >
        خطای شماره {toFaDigits(index)}
      </span>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', padding: '6px 10px', borderRadius: '10px', background: 'color-mix(in srgb, #FF453A 8%, transparent)' }}>
        <GameText size={10.5} color="#FF453A">
          جمله شما (دارای اشکال):
        </GameText>
        <div dir="ltr">
          <GameText size={13} bold latin>
            {error.original}
          </GameText>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', padding: '6px 10px', borderRadius: '10px', background: 'color-mix(in srgb, #64D2FF 10%, transparent)' }}>
        <GameText size={10.5} color="#64D2FF">
          شکل صحیح:
        </GameText>
        <div dir="ltr">
          <GameText size={13} bold latin color="#64D2FF">
            {error.correction}
          </GameText>
        </div>
      </div>

      {error.explanationFa.trim().length > 0 ? (
        <GameText size={11.5} lineHeight={17} color="var(--game-text-secondary)">
          {error.explanationFa}
        </GameText>
      ) : null}
    </div>
  );
}
