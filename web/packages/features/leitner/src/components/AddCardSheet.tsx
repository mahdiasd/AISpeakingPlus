import { useEffect, useState } from 'react';
import type { DictionaryEntry } from '@aispeaking/domain/models/dictionary';
import { DICTIONARY_QUERY_MAX_LENGTH } from '@aispeaking/domain/models/dictionary';
import { GameButton, GameSheet, GameText, GameTextField, PlusIcon } from '@aispeaking/ui';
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
    <GameSheet visible={visible} onDismiss={onDismiss} ariaLabel="افزودن واژه یا جمله به لایتنر">
      <form className="leitner-sheet leitner-sheet--add" data-testid="leitner-add-sheet" onSubmit={handleSubmitForm}>
        <div className="leitner-sheet-scroll">
          <GameText size={17} bold align="center" color="var(--game-text-primary)">
            افزودن واژه یا جمله به لایتنر
          </GameText>
          <GameText size={12} lineHeight={20} color="var(--game-text-secondary)" align="center">
          {lookupEntry
            ? 'معنی و مثال دریافت شد. در صورت تمایل آن را به جعبه لایتنر خود اضافه کنید.'
            : 'واژه، اصطلاح یا جمله انگلیسی را بنویسید و دکمه «مشاهده معنی و مثال» را بزنید.'}
        </GameText>

        <div className="leitner-sheet-fields">
          <GameTextField
            value={query}
            onChange={handleQueryChange}
            label="واژه، اصطلاح یا جمله انگلیسی"
            placeholder="e.g. perseverance or break a leg"
            inputMode="text"
            autoComplete="off"
            ltr
            maxLength={DICTIONARY_QUERY_MAX_LENGTH}
            isError={Boolean(activeError)}
          />
        </div>

        {activeError ? (
          <div role="alert">
            <GameText size={12} lineHeight={18} color="var(--game-coral)" align="center">
              {activeError}
            </GameText>
          </div>
        ) : null}

        {lookupEntry ? (
          <div className="leitner-lookup-preview ai-glass-surface" data-testid="leitner-lookup-preview">
            <div className="leitner-lookup-header">
              <div className="leitner-lookup-word-group" dir="ltr">
                <span className="leitner-lookup-headword">{lookupEntry.headword}</span>
                {lookupEntry.phonetic ? (
                  <span className="leitner-lookup-phonetic" dir="ltr">
                    {lookupEntry.phonetic}
                  </span>
                ) : null}
                {lookupEntry.partOfSpeech ? (
                  <span className="leitner-lookup-pos">{lookupEntry.partOfSpeech}</span>
                ) : null}
              </div>
              {lookupEntry.audioUrl ? (
                <LeitnerAudioButton audioUrl={lookupEntry.audioUrl} label="پخش تلفظ واژه" iconSize={18} />
              ) : null}
            </div>

            <div className="leitner-lookup-meaning">
              <GameText size={15} lineHeight={24} bold color="var(--game-sky)">
                {lookupEntry.contextMeaningFa}
              </GameText>
              {lookupEntry.otherMeaningsFa.length > 0 ? (
                <GameText size={12} lineHeight={20} color="var(--game-text-secondary)">
                  {`سایر معانی: ${lookupEntry.otherMeaningsFa.join('، ')}`}
                </GameText>
              ) : null}
            </div>

            {lookupEntry.definitionEn ? (
              <p className="leitner-lookup-definition" dir="ltr">
                {lookupEntry.definitionEn}
              </p>
            ) : null}

            {lookupEntry.sampleSentenceEn ? (
              <div className="leitner-lookup-example">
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
        ) : (
          <GameText size={11} lineHeight={18} color="var(--game-text-secondary)" align="center">
            پس از زدن دکمه، معنی فارسی، تلفظ و مثال از سرور دریافت می‌شود تا پیش از ذخیره بررسی کنید.
          </GameText>
        )}
        </div>

        <div className="leitner-sheet-actions leitner-sheet-actions--pinned">
          {lookupEntry ? (
            <>
              <GameButton
                text="افزودن به لایتنر"
                icon={<PlusIcon className="leitner-btn-icon" />}
                loading={isSubmitting}
                disabled={isSubmitting}
                fullWidth
                onClick={() => onAddLexiconCard(lookupEntry.id)}
              />
              <GameButton
                text="جستجوی عبارت دیگر"
                variant="glass"
                fullWidth
                disabled={isSubmitting}
                onClick={() => {
                  setQuery('');
                  onResetLookup();
                }}
              />
              <GameButton
                text="انصراف"
                variant="glass"
                fullWidth
                disabled={isSubmitting}
                onClick={onDismiss}
              />
            </>
          ) : (
            <>
              <GameButton
                text={isLookingUp ? 'در حال دریافت معنی…' : 'مشاهده معنی و مثال'}
                loading={isLookingUp}
                disabled={!canLookup}
                fullWidth
                onClick={() => onLookup(trimmedQuery)}
              />
              <GameButton text="انصراف" variant="glass" fullWidth onClick={onDismiss} />
            </>
          )}
        </div>
      </form>
    </GameSheet>
  );
}
