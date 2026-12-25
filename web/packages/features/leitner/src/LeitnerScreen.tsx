import { useEffect, useMemo, useState } from 'react';
import {
  AppBackButton,
  AppGuideHost,
  AppLoadingView,
  BellIcon,
  GameButton,
  GameText,
  NoiseBg,
  PlusIcon,
  toFaDigits,
} from '@aispeaking/ui';
import type { LeitnerCard } from '@aispeaking/domain/models/leitner';
import { isLeitnerCardDue } from '@aispeaking/domain/models/leitner';
import {
  buildLeitnerFilterTabs,
  LEITNER_GUIDE_STEPS,
  leitnerMasteredCount,
  LEITNER_TITLE,
  selectVisibleLeitnerCards,
  type LeitnerIntent,
  type LeitnerUiState,
} from './LeitnerContract.js';
import { AddCardSheet } from './components/AddCardSheet.js';
import { LeitnerBoxTabs } from './components/LeitnerBoxTabs.js';
import { LeitnerCardDetailModal } from './components/LeitnerCardDetailModal.js';
import { LeitnerCardTile } from './components/LeitnerCardTile.js';
import { LeitnerGuestPrompt } from './components/LeitnerGuestPrompt.js';
import { LeitnerStatsSummary } from './components/LeitnerStatsSummary.js';
import { ReminderSheet, type NotificationAccessResult } from './components/ReminderSheet.js';
import { ReviewSession } from './components/ReviewSession.js';
import './LeitnerScreen.css';

export interface LeitnerScreenProps {
  readonly uiState: LeitnerUiState;
  readonly onIntent: (intent: LeitnerIntent) => void;
  /** Asks the host app for notification access (dialogs + browser permission). */
  readonly onRequestNotificationAccess?: () => Promise<NotificationAccessResult>;
  readonly showInstallHint?: boolean;
  readonly onInstallApp?: () => void;
}

const MUTATION_TOAST_DISMISS_MS = 4200;

/**
 * Standalone `/leitner` deck screen: RTL sticky glass header, box filter tabs with live
 * counts, responsive card grid with per-box ambient glow, focused card flip inspection,
 * custom-card creation, the full-screen coverflow review session, and the daily reminder
 * sheet. Guests get a clean login prompt instead of a `401`.
 */
export function LeitnerScreen({
  uiState,
  onIntent,
  onRequestNotificationAccess,
  showInstallHint = false,
  onInstallApp,
}: LeitnerScreenProps) {
  const [installHintDismissed, setInstallHintDismissed] = useState(false);
  const { cards, stats, activeFilter } = uiState;

  const tabs = useMemo(() => buildLeitnerFilterTabs(cards), [cards]);
  const visibleCards = useMemo(
    () => selectVisibleLeitnerCards(cards, activeFilter),
    [cards, activeFilter],
  );
  const dueCount = useMemo(() => cards.filter((card) => isLeitnerCardDue(card)).length, [cards]);
  const masteredCards = leitnerMasteredCount(stats);

  const selectedCard =
    uiState.selectedCardId !== null
      ? (cards.find((card) => card.id === uiState.selectedCardId) ?? null)
      : null;

  const reviewCards = useMemo(
    () =>
      uiState.reviewQueueIds
        .map((id) => cards.find((card) => card.id === id))
        .filter((card): card is LeitnerCard => card !== undefined),
    [uiState.reviewQueueIds, cards],
  );

  // Auto-dismiss the transient mutation toast.
  useEffect(() => {
    if (uiState.mutationError === null) return;
    const timer = setTimeout(() => onIntent({ type: 'DISMISS_MUTATION_ERROR' }), MUTATION_TOAST_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [uiState.mutationError, onIntent]);

  const showLoading = uiState.isLoading && stats === null;
  const showError = stats === null && !uiState.isLoading && uiState.errorMessage !== null;
  const isDeckEmpty = stats !== null && cards.length === 0;

  const handleOpenReminder = () => {
    onIntent({ type: 'REMINDER_OPENED' });
  };

  return (
    <main dir="rtl" className="leitner-root">
      <NoiseBg />

      <header className="leitner-topbar">
        <div className="leitner-topbar-inner">
          <div className="leitner-topbar-start">
            <AppBackButton onClick={() => onIntent({ type: 'BACK_CLICKED' })} />
          </div>

          <div className="leitner-topbar-title">
            <div className="leitner-title-pill ai-glass-surface">
              <GameText size={16} lineHeight={22} bold align="center">
                {LEITNER_TITLE}
              </GameText>
            </div>
          </div>

          <div className="leitner-topbar-end">
            <button
              type="button"
              data-guide-target="leitner_reminder"
              className="leitner-icon-btn ai-glass-surface ai-pressable ai-pressable-hover"
              aria-label="تنظیم یادآور روزانه"
              onClick={() => {
                void handleOpenReminder();
              }}
            >
              <BellIcon className="leitner-icon" />
            </button>
            <button
              type="button"
              data-guide-target="leitner_add"
              className="leitner-icon-btn ai-glass-surface ai-pressable ai-pressable-hover"
              aria-label="افزودن کارت جدید"
              onClick={() => onIntent({ type: 'ADD_CARD_OPENED' })}
            >
              <PlusIcon className="leitner-icon" />
            </button>
          </div>
        </div>
      </header>

      {uiState.isGuest ? (
        <LeitnerGuestPrompt onLogin={() => onIntent({ type: 'LOGIN_CLICKED' })} />
      ) : showLoading ? (
        <AppLoadingView
          className="leitner-center-state"
          text="در حال بارگذاری جعبه لایتنر…"
        />
      ) : showError ? (
        <div className="leitner-center-state">
          <GameText size={14} lineHeight={22} color="var(--game-text-secondary)" align="center">
            {uiState.errorMessage}
          </GameText>
          <GameButton
            text="تلاش دوباره"
            onClick={() => onIntent({ type: 'REFRESH' })}
            style={{ minWidth: '200px' }}
          />
        </div>
      ) : (
        <div className={`leitner-body${dueCount > 0 ? ' has-floating-review' : ''}`}>
          {showInstallHint && !installHintDismissed && onInstallApp ? (
            <div
              className="ai-glass-surface"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                padding: '12px 14px',
                borderRadius: '18px',
                background: 'color-mix(in srgb, var(--game-blue) 10%, var(--game-panel))',
                border: '1px solid color-mix(in srgb, var(--game-blue) 32%, transparent)',
              }}
            >
              <GameText size={12} lineHeight={19} style={{ flex: 1 }}>
                اگر اپلیکیشن را نصب کنی، یادآورهای مرور خیلی راحت‌تر به دستت می‌رسد.
              </GameText>
              <button
                type="button"
                onClick={onInstallApp}
                className="ai-pressable"
                style={{
                  padding: '6px 12px',
                  borderRadius: '9999px',
                  border: '1px solid color-mix(in srgb, var(--game-blue) 45%, transparent)',
                  background: 'var(--game-blue)',
                  color: '#FFFFFF',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                نصب اپ
              </button>
              <button
                type="button"
                aria-label="بستن پیشنهاد نصب"
                onClick={() => setInstallHintDismissed(true)}
                className="ai-pressable"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--game-text-secondary)',
                  fontSize: '16px',
                  lineHeight: 1,
                  padding: '4px',
                  cursor: 'pointer',
                }}
              >
                ×
              </button>
            </div>
          ) : null}

          <LeitnerStatsSummary
            totalCards={stats?.totalCards ?? cards.length}
            dueCards={stats?.dueCards ?? dueCount}
            masteredCards={masteredCards}
          />

          <LeitnerBoxTabs
            tabs={tabs}
            active={activeFilter}
            onSelect={(filter) => onIntent({ type: 'FILTER_CHANGED', filter })}
          />

          {visibleCards.length === 0 ? (
            <div className="leitner-empty">
              <GameText size={14} lineHeight={22} color="var(--game-text-secondary)" align="center">
                {isDeckEmpty
                  ? 'هنوز فلش‌کارتی نداری. با دکمهٔ «افزودن کارت» اولین واژه‌ات را اضافه کن تا از همین امروز مرور شود.'
                  : 'در این جعبه کارتی وجود ندارد.'}
              </GameText>
              {isDeckEmpty ? (
                <GameButton
                  text="افزودن اولین کارت"
                  icon={<PlusIcon className="leitner-btn-icon" />}
                  onClick={() => onIntent({ type: 'ADD_CARD_OPENED' })}
                />
              ) : null}
            </div>
          ) : (
            <div className="leitner-grid">
              {visibleCards.map((card) => (
                <LeitnerCardTile
                  key={card.id}
                  card={card}
                  isDue={isLeitnerCardDue(card)}
                  onOpen={(cardId) => onIntent({ type: 'CARD_OPENED', cardId })}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {!uiState.isGuest && !showLoading && !showError && dueCount > 0 ? (
        <div className="leitner-review-dock">
          <button
            type="button"
            className="leitner-review-fab ai-pressable ai-pressable-hover"
            onClick={() => onIntent({ type: 'REVIEW_STARTED' })}
          >
            <svg
              className="leitner-review-fab-icon"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="5"
                y="4"
                width="12"
                height="15"
                rx="2.5"
                transform="rotate(-8 11 11.5)"
                fill="currentColor"
                fillOpacity="0.35"
              />
              <rect
                x="7"
                y="5"
                width="12"
                height="15"
                rx="2.5"
                fill="currentColor"
              />
            </svg>
            <span>{`شروع مرور امروز (${toFaDigits(dueCount)})`}</span>
          </button>
        </div>
      ) : null}

      {uiState.mutationError !== null ? (
        <div className="leitner-toast" role="status">
          <GameText size={12} lineHeight={18}>
            {uiState.mutationError}
          </GameText>
          <button
            type="button"
            className="leitner-toast-close"
            aria-label="بستن پیام"
            onClick={() => onIntent({ type: 'DISMISS_MUTATION_ERROR' })}
          >
            ×
          </button>
        </div>
      ) : null}

      {selectedCard ? (
        <LeitnerCardDetailModal
          card={selectedCard}
          isDeleting={uiState.isMutating}
          onClose={() => onIntent({ type: 'CARD_DETAIL_CLOSED' })}
          onDelete={(cardId) => onIntent({ type: 'DELETE_CARD', cardId })}
        />
      ) : null}

      <AddCardSheet
        visible={uiState.showAddSheet}
        isLookingUp={uiState.isLookingUp}
        isSubmitting={uiState.isMutating}
        lookupError={uiState.lookupError}
        lookupEntry={uiState.lookupEntry}
        errorMessage={uiState.addError}
        onDismiss={() => onIntent({ type: 'ADD_CARD_DISMISSED' })}
        onLookup={(query) => onIntent({ type: 'LOOKUP_WORD', query })}
        onResetLookup={() => onIntent({ type: 'LOOKUP_RESET' })}
        onAddLexiconCard={(lexiconId) => onIntent({ type: 'ADD_LEXICON_CARD', lexiconId })}
      />

      <ReminderSheet
        visible={uiState.showReminderSheet}
        isSaving={uiState.isMutating}
        errorMessage={uiState.reminderError}
        reminder={uiState.reminder}
        onDismiss={() => onIntent({ type: 'REMINDER_DISMISSED' })}
        onRequestNotificationAccess={onRequestNotificationAccess}
        showInstallHint={showInstallHint}
        onInstallApp={onInstallApp}
        onSave={(hour, minute, enabled) => onIntent({ type: 'REMINDER_SAVED', hour, minute, enabled })}
      />

      {uiState.isReviewOpen ? (
        <ReviewSession
          cards={reviewCards}
          index={uiState.reviewIndex}
          revealed={uiState.reviewRevealed}
          promoted={uiState.reviewPromoted}
          demoted={uiState.reviewDemoted}
          finished={uiState.reviewFinished}
          isBusy={uiState.isMutating}
          onFlip={() => onIntent({ type: 'REVIEW_CARD_FLIPPED' })}
          onAnswer={(remembered) => onIntent({ type: 'REVIEW_CARD_ANSWERED', remembered })}
          onClose={() => onIntent({ type: 'REVIEW_CLOSED' })}
        />
      ) : null}

      <AppGuideHost
        visible={uiState.showGuide}
        steps={LEITNER_GUIDE_STEPS}
        stepIndex={uiState.guideStepIndex}
        onNext={() => onIntent({ type: 'NEXT_GUIDE_STEP' })}
        onPrevious={() => onIntent({ type: 'PREV_GUIDE_STEP' })}
        onSkip={() => onIntent({ type: 'MARK_GUIDE_COMPLETED' })}
      />
    </main>
  );
}
