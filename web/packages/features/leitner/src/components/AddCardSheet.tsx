import { useEffect, useState } from 'react';
import type { DictionaryEntry } from '@aispeaking/domain/models/dictionary';
import { DICTIONARY_QUERY_MAX_LENGTH } from '@aispeaking/domain/models/dictionary';
import { AlertCircleIcon, CloseIcon, GameText, PlusIcon } from '@aispeaking/ui';
import { LeitnerAudioButton } from './LeitnerAudioButton.js';

export interface AddCardSheetProps {
  readonly visible: boolean;
  readonly isLookingUp: boolean;
  readonly isSubmitting: boolean;
  readonly lookupError: string | null;
  readonly lookupEntry: DictionaryEntry | null;
  readonly errorMessage: string | null;
  readonly onDismiss: () => void;
  readonly onLookup: (query: string) => void;
  readonly onResetLookup: () => void;
  readonly onAddLexiconCard: (lexiconId: string) => void;
}

/**
 * Two-step bottom sheet / centered dialog for adding a word, phrase, or sentence to Leitner:
 * 1. User enters an English word/sentence and taps «مشاهده معنی و مثال» (`POST /api/v2/dictionary/lookup`).
 * 2. Sheet renders the fetched meaning, phonetic, examples, and audio, and lets the user
 *    optionally save it to Box 1 (`POST /api/v2/leitner/cards` with `lexiconId`).
 */
export function AddCardSheet({
  visible,
  isLookingUp,
  isSubmitting,
  lookupError,
  lookupEntry,
  errorMessage,
  onDismiss,
  onLookup,
  onResetLookup,
  onAddLexiconCard,
}: AddCardSheetProps) {
  const [query, setQuery] = useState('');

  // Clear the input each time the sheet closes so the next open starts fresh.
  useEffect(() => {
    if (visible) return;
    setQuery('');
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible, onDismiss]);

  if (!visible) return null;

  const activeError = errorMessage ?? lookupError;
  const trimmedQuery = query.trim();
  const canLookup = trimmedQuery.length > 0 && !isLookingUp && !isSubmitting;

  const handleQueryChange = (nextValue: string) => {
    setQuery(nextValue);
    if (lookupEntry !== null || lookupError !== null) {
      onResetLookup();
    }
  };

  const handleSubmitForm = (event: React.FormEvent) => {
    event.preventDefault();
    if (lookupEntry !== null) return;
    if (canLookup) {
      onLookup(trimmedQuery);
    }
  };

  return (
    <div
      className="leitner-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="افزودن واژه یا جمله به لایتنر"
    >
      <div
        className="leitner-modal-scrim ai-modal-backdrop"
        aria-hidden="true"
        onClick={onDismiss}
      />

      <form
        className="leitner-modal-panel leitner-add-modal ai-modal-card ai-glass-surface"
        data-testid="leitner-add-sheet"
        onSubmit={handleSubmitForm}
      >
        <div className="leitner-add-header">
          <div className="leitner-add-header-text">
            <GameText size={16} bold color="var(--game-text-primary)">
              افزودن واژه یا جمله به لایتنر
            </GameText>
            <GameText size={12} lineHeight={19} color="var(--game-text-secondary)">
              {lookupEntry
                ? 'معنی و مثال دریافت شد. در صورت تمایل آن را به جعبه لایتنر خود اضافه کنید.'
                : 'واژه، اصطلاح یا جمله انگلیسی را بنویسید و دکمه «مشاهده معنی و مثال» را بزنید.'}
            </GameText>
          </div>
          <button
            type="button"
            className="leitner-icon-btn leitner-add-close ai-glass-surface ai-pressable ai-pressable-hover"
            aria-label="بستن"
            onClick={onDismiss}
          >
            <CloseIcon className="leitner-icon" />
          </button>
        </div>

        <div className="leitner-add-scroll">
          <div className="leitner-add-field">
            <label htmlFor="leitner-add-query-input" className="leitner-add-label">
              واژه، اصطلاح یا جمله انگلیسی
            </label>
            <input
              id="leitner-add-query-input"
              type="text"
              dir="ltr"
              className={`leitner-add-input${activeError ? ' is-error' : ''}`}
              value={query}
              onChange={(event) => handleQueryChange(event.target.value)}
              placeholder="e.g. perseverance or break a leg"
              inputMode="text"
              autoComplete="off"
              maxLength={DICTIONARY_QUERY_MAX_LENGTH}
            />
          </div>

          {activeError ? (
            <div role="alert" className="leitner-add-error">
              <GameText size={12} lineHeight={18} color="var(--game-coral)" align="center">
                {activeError}
              </GameText>
            </div>
          ) : null}

          {lookupEntry ? (
            <div className="leitner-lookup-preview" data-testid="leitner-lookup-preview">
              <div className="leitner-lookup-header">
                {lookupEntry.audioUrl ? (
                  <LeitnerAudioButton audioUrl={lookupEntry.audioUrl} label="پخش تلفظ واژه" iconSize={18} />
                ) : (
                  <span />
                )}
                <div className="leitner-lookup-word-group" dir="ltr">
                  <div className="leitner-lookup-meta-row">
                    {lookupEntry.partOfSpeech ? (
                      <span className="leitner-lookup-pos">{lookupEntry.partOfSpeech}</span>
                    ) : null}
                    {lookupEntry.phonetic ? (
                      <span className="leitner-lookup-phonetic" dir="ltr">
                        {lookupEntry.phonetic}
                      </span>
                    ) : null}
                  </div>
                  <span className="leitner-lookup-headword">{lookupEntry.headword}</span>
                </div>
              </div>

              <div className="leitner-lookup-meaning">
                <GameText size={15} lineHeight={24} bold color="var(--game-text-primary)">
                  {lookupEntry.contextMeaningFa}
                </GameText>
                {lookupEntry.otherMeaningsFa.length > 0 ? (
                  <GameText size={12} lineHeight={20} color="var(--game-text-secondary)">
                    {`سایر معانی: ${lookupEntry.otherMeaningsFa.join('، ')}`}
                  </GameText>
                ) : null}
              </div>

              {(lookupEntry.definitionEn || lookupEntry.sampleSentenceEn) ? (
                <div className="leitner-lookup-detail-box">
                  {lookupEntry.definitionEn ? (
                    <p className="leitner-lookup-definition" dir="ltr">
                      {lookupEntry.definitionEn}
                    </p>
                  ) : null}
                  {lookupEntry.sampleSentenceEn ? (
                    <div className={`leitner-lookup-example${lookupEntry.definitionEn ? ' has-divider' : ''}`}>
                      <p className="leitner-lookup-example-en" dir="ltr">
                        {lookupEntry.sampleSentenceEn}
                      </p>
                      {lookupEntry.sampleSentenceFa ? (
                        <GameText size={12} lineHeight={20} color="var(--game-text-secondary)">
                          {lookupEntry.sampleSentenceFa}
                        </GameText>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="leitner-add-info-box">
              <AlertCircleIcon className="leitner-add-info-icon" />
              <GameText size={11} lineHeight={18} color="var(--game-text-secondary)">
                پس از زدن دکمه، معنی فارسی، تلفظ و مثال از سرور دریافت می‌شود تا پیش از ذخیره بررسی کنید.
              </GameText>
            </div>
          )}
        </div>

        <div className="leitner-add-actions">
          {lookupEntry ? (
            <>
              <button
                type="button"
                className="leitner-add-primary-btn ai-pressable ai-pressable-hover"
                disabled={isSubmitting}
                onClick={() => onAddLexiconCard(lookupEntry.id)}
              >
                <PlusIcon className="leitner-btn-icon" />
                <span>{isSubmitting ? 'در حال افزودن…' : 'افزودن به لایتنر'}</span>
              </button>
              <button
                type="button"
                className="leitner-add-secondary-btn ai-pressable ai-pressable-hover"
                disabled={isSubmitting}
                onClick={() => {
                  setQuery('');
                  onResetLookup();
                }}
              >
                <span>جستجوی عبارت دیگر</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              className={`leitner-add-lookup-btn ai-pressable ai-pressable-hover${canLookup ? ' is-ready' : ''}`}
              disabled={!canLookup}
              onClick={() => onLookup(trimmedQuery)}
            >
              <svg className="leitner-btn-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2" />
                <path d="M16 16l4.2 4.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span>{isLookingUp ? 'در حال دریافت معنی…' : 'مشاهده معنی و مثال'}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
