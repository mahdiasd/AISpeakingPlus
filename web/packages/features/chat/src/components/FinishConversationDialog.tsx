import { useState, type ReactNode } from 'react';
import type { EvaluationSession } from '@aispeaking/domain';
import {
  AppBackButton,
  CheckedIcon,
  CloseIcon,
  GameButton,
  GameModal,
  GameStars,
  GameText,
  LampIcon,
  ScoringGuideDialog,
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
  /** Re-submits an evaluation that could not be saved (offline / server error). */
  readonly onRetrySave?: () => void;
  readonly isRetryingSave?: boolean;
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
  onRetrySave,
  isRetryingSave = false,
}: FinishConversationDialogProps) {
  const [showScoringGuide, setShowScoringGuide] = useState(false);

  if (!visible) return null;

  // A new evaluation result remounts the body (via `key`), which resets the errors sub-view
  // without a state-syncing effect.
  const evaluationKey = [
    evaluation.stageId,
    evaluation.calculatedStars,
    evaluation.score,
    evaluation.grammarErrorsCount,
    evaluation.hintsUsedCount,
    evaluation.isPersisted === false ? 'local' : 'saved',
  ].join(':');

  const handleDismiss = () => {
    setShowScoringGuide(false);
    onDismissRequest();
  };

  return (
    <>
      <GameModal visible={visible} onDismiss={handleDismiss} ariaLabel="کارنامه مرحله">
        <FinishDialogBody
          key={evaluationKey}
          evaluation={evaluation}
          onOpenScoringGuide={() => setShowScoringGuide(true)}
          onContinueChatting={onContinueChatting}
          onReplayStage={onReplayStage}
          onConfirmAndNext={onConfirmAndNext}
          onDismiss={handleDismiss}
          onExitWithoutSave={onExitWithoutSave ?? handleDismiss}
          onRetrySave={onRetrySave}
          isRetryingSave={isRetryingSave}
        />
      </GameModal>
      <ScoringGuideDialog visible={showScoringGuide} onDismiss={() => setShowScoringGuide(false)} />
    </>
  );
}

function FinishDialogBody({
  evaluation,
  onOpenScoringGuide,
  onContinueChatting,
  onReplayStage,
  onConfirmAndNext,
  onDismiss,
  onExitWithoutSave,
  onRetrySave,
  isRetryingSave,
}: {
  readonly evaluation: EvaluationSession;
  readonly onOpenScoringGuide: () => void;
  readonly onContinueChatting: () => void;
  readonly onReplayStage: () => void;
  readonly onConfirmAndNext: () => void;
  readonly onDismiss: () => void;
  readonly onExitWithoutSave: () => void;
  readonly onRetrySave?: () => void;
  readonly isRetryingSave: boolean;
}) {
  const [viewingErrors, setViewingErrors] = useState(false);
  return viewingErrors ? (
    <GrammarErrorsDetailView errors={evaluation.grammarErrors} onBack={() => setViewingErrors(false)} />
  ) : (
    <EvaluationSummaryView
      evaluation={evaluation}
      onViewGrammarErrors={() => setViewingErrors(true)}
      onOpenScoringGuide={onOpenScoringGuide}
      onContinueChatting={onContinueChatting}
      onReplayStage={onReplayStage}
      onConfirmAndNext={onConfirmAndNext}
      onDismiss={onDismiss}
      onExitWithoutSave={onExitWithoutSave}
      onRetrySave={onRetrySave}
      isRetryingSave={isRetryingSave}
    />
  );
}

function EvaluationSummaryView({
  evaluation,
  onViewGrammarErrors,
  onOpenScoringGuide,
  onContinueChatting,
  onReplayStage,
  onConfirmAndNext,
  onDismiss,
  onExitWithoutSave,
  onRetrySave,
  isRetryingSave,
}: {
  readonly evaluation: EvaluationSession;
  readonly onRetrySave?: () => void;
  readonly isRetryingSave: boolean;
  readonly onViewGrammarErrors: () => void;
  readonly onOpenScoringGuide: () => void;
  readonly onContinueChatting: () => void;
  readonly onReplayStage: () => void;
  readonly onConfirmAndNext: () => void;
  readonly onDismiss: () => void;
  readonly onExitWithoutSave: () => void;
}) {
  const isGoalDone = evaluation.objectiveCompleted;
  const stars = isGoalDone ? evaluation.calculatedStars : 0;
  const isPerfect = stars >= 3 && isGoalDone;
  const isUnsaved = evaluation.isPersisted === false;
  const starsMessage =
    stars === 3
      ? 'شاهکار! همه ستاره‌ها رو گرفتی'
      : stars === 2
        ? 'آفرین! خیلی خوب صحبت کردی'
        : stars === 1
          ? 'مرحله با موفقیت کامل شد'
          : 'مرحله با موفقیت کامل شد!';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px 4px',
        }}
      >
        <button
          type="button"
          aria-label="بستن"
          onClick={onDismiss}
          className="ai-pressable ai-pressable-hover"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '34px',
            height: '34px',
            borderRadius: '9999px',
            border: '1px solid var(--game-stroke)',
            background: 'var(--game-surface-item-bg)',
            color: 'var(--game-text-secondary)',
            cursor: 'pointer',
          }}
        >
          <CloseIcon style={{ width: '15px', height: '15px' }} />
        </button>

        <button
          type="button"
          aria-label="راهنمای امتیازدهی و ستاره‌ها"
          onClick={onOpenScoringGuide}
          className="ai-pressable ai-pressable-hover"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '30px',
            padding: '0 10px',
            borderRadius: '9999px',
            border: '1px solid var(--game-surface-item-border)',
            backgroundColor: 'var(--game-surface-item-bg)',
            cursor: 'pointer',
          }}
        >
          <GameText size={11.5} bold color="var(--game-text-secondary)">
            راهنمای امتیاز
          </GameText>
        </button>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '8px',
          padding: '4px 16px 10px',
        }}
      >
        {isGoalDone ? (
          <>
            <GameStars stars={stars} total={3} size={44} spacing={8} earnedTint="#FFD60A" />
            <GameText size={17} bold align="center" lineHeight={24}>
              {starsMessage}
            </GameText>
          </>
        ) : (
          <>
            <GameText size={17} bold align="center" color="#FF453A" lineHeight={24}>
              هدف مرحله کامل نشد
            </GameText>
            <GameText size={12.5} lineHeight={19} align="center" color="var(--game-text-secondary)">
              برای گرفتن ستاره، گفتگو رو ادامه بده.
            </GameText>
          </>
        )}

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 14px',
            borderRadius: '9999px',
            border:
              evaluation.score > 0
                ? '1px solid color-mix(in srgb, var(--game-gold) 45%, transparent)'
                : '1px solid var(--game-surface-item-border)',
            background:
              evaluation.score > 0
                ? 'color-mix(in srgb, var(--game-gold) 14%, transparent)'
                : 'var(--game-surface-item-bg)',
            color: evaluation.score > 0 ? 'var(--game-gold)' : 'var(--game-text-secondary)',
          }}
        >
          <StarIcon
            style={{
              width: '15px',
              height: '15px',
              color: evaluation.score > 0 ? 'var(--game-gold)' : 'var(--game-text-secondary)',
            }}
          />
          <GameText
            size={13.5}
            bold
            color={evaluation.score > 0 ? 'var(--game-gold)' : 'var(--game-text-secondary)'}
          >
            {evaluation.score > 0 ? `+${toFaDigits(evaluation.score)} امتیاز` : `${toFaDigits(0)} امتیاز`}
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
      </div>

      <div style={{ display: 'flex', gap: '10px', padding: '4px 16px 10px' }}>
        <MetricCard
          label="خطای گرامری"
          value={toFaDigits(evaluation.grammarErrorsCount)}
          hasErrors={evaluation.grammarErrorsCount > 0}
          onViewErrors={onViewGrammarErrors}
          icon={<SpellCheckIcon style={{ width: '16px', height: '16px' }} />}
        />
        <MetricCard
          label="راهنمایی"
          value={toFaDigits(evaluation.hintsUsedCount)}
          hasErrors={evaluation.hintsUsedCount > 0}
          icon={<LampIcon style={{ width: '16px', height: '16px' }} />}
          hintText={evaluation.hintsUsedCount === 0 ? 'بدون راهنما' : `${toFaDigits(evaluation.hintsUsedCount)} بار`}
        />
      </div>

      {isGoalDone && isUnsaved ? (
        <div
          role="alert"
          dir="rtl"
          style={{
            margin: '0 16px 10px',
            padding: '10px 12px',
            borderRadius: '16px',
            background: 'color-mix(in srgb, #FF9F0A 14%, transparent)',
            border: '1px solid color-mix(in srgb, #FF9F0A 50%, transparent)',
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
          }}
        >
          <GameText size={11.5} bold color="#FF9F0A">
            نتیجه ذخیره نشد
          </GameText>
          <GameText size={12.5} lineHeight={19}>
            {evaluation.feedbackFa.trim()}
          </GameText>
        </div>
      ) : isGoalDone && evaluation.feedbackFa.trim().length > 0 ? (
        <div
          dir="rtl"
          style={{
            margin: '0 16px 10px',
            padding: '10px 12px',
            borderRadius: '16px',
            background: 'var(--game-panel-raised)',
            border: '1px solid var(--game-stroke)',
            display: 'flex',
            gap: '8px',
          }}
        >
          <LampIcon style={{ width: '16px', height: '16px', color: '#64D2FF', flexShrink: 0, marginTop: '2px' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <GameText size={11.5} bold color="#64D2FF">
              نظر مربی هوشمند
            </GameText>
            <GameText size={12.5} lineHeight={19}>
              {evaluation.feedbackFa.trim()}
            </GameText>
          </div>
        </div>
      ) : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '6px 16px 16px' }}>
        {isGoalDone ? (
          <>
            {isUnsaved ? (
              <GameButton
                text={isRetryingSave ? 'در حال ذخیره…' : 'ذخیره دوباره‌ی نتیجه'}
                variant="primary"
                onClick={onRetrySave ?? onConfirmAndNext}
                disabled={isRetryingSave}
                fullWidth
                height={46}
              />
            ) : (
              <GameButton text="ثبت نتیجه و ادامه مسیر" variant="primary" onClick={onConfirmAndNext} fullWidth height={46} />
            )}
            <div style={{ display: 'flex', gap: '8px' }}>
              {!isPerfect ? (
                <div style={{ flex: 1 }}>
                  <GameButton text="تلاش مجدد" variant="gold" onClick={onReplayStage} fullWidth height={42} textSize={13} />
                </div>
              ) : null}
              <div style={{ flex: 1 }}>
                <GameButton text="ادامه گفتگو" variant="glass" onClick={onContinueChatting} fullWidth height={42} textSize={13} />
              </div>
            </div>
          </>
        ) : (
          <>
            <GameButton text="تلاش از ابتدا" variant="gold" onClick={onReplayStage} fullWidth height={44} textSize={13.5} />
            <GameButton text="خروج بدون ثبت امتیاز" variant="glass" onClick={onExitWithoutSave} fullWidth height={42} textSize={13.5} />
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
  const interactive = hasErrors && onViewErrors;
  return (
    <div
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? onViewErrors : undefined}
      onKeyDown={
        interactive
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onViewErrors();
              }
            }
          : undefined
      }
      className={interactive ? 'ai-pressable ai-pressable-hover' : undefined}
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '4px',
        padding: '10px',
        borderRadius: '16px',
        background: `color-mix(in srgb, ${accent} 12%, transparent)`,
        border: `1px solid color-mix(in srgb, ${accent} 40%, transparent)`,
        cursor: interactive ? 'pointer' : 'default',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: accent }}>
        {icon}
        <GameText size={12} color="var(--game-text-secondary)">
          {label}
        </GameText>
      </div>
      <GameText size={24} bold color={accent}>
        {value}
      </GameText>
      {interactive ? (
        <span
          style={{
            fontSize: '10.5px',
            fontWeight: 700,
            color: accent,
            background: `color-mix(in srgb, ${accent} 18%, transparent)`,
            borderRadius: '9999px',
            padding: '3px 10px',
          }}
        >
          مشاهده خطاها
        </span>
      ) : (
        <GameText size={11} bold color={accent}>
          {hintText ?? (hasErrors ? '' : 'عالی و بدون خطا')}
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
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', paddingBottom: '8px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px 10px' }}>
        <AppBackButton onClick={onBack} />
        <GameText size={15} bold align="center">
          بررسی خطاهای گرامری ({toFaDigits(errors.length)})
        </GameText>
        <div style={{ width: '38px' }} aria-hidden="true" />
      </div>

      {errors.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', padding: '36px 24px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '56px',
              height: '56px',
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '380px', overflowY: 'auto', padding: '6px 20px' }}>
          {errors.map((error, index) => (
            <GrammarErrorCard key={index} index={index + 1} error={error} />
          ))}
        </div>
      )}

      <div style={{ padding: '12px 20px 14px' }}>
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
