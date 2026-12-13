import type { CSSProperties } from 'react';
import type { DictionaryEntry } from '@aispeaking/domain/models/dictionary';
import { GameButton } from '../components/GameButton.js';
import { GameSheet } from '../components/GameSheet.js';
import { GameText } from '../components/GameText.js';
import { AppLoadingIndicator } from '../components/AppLoadingIndicator.js';
import { AlertCircleIcon, CloseIcon, PlusIcon, RefreshIcon, VolumeIcon } from '../icons/Icons.js';
import { PauseIcon } from '../icons/ChatIcons.js';
import { ChatColor } from '../tokens/chatTokens.js';

export interface DictionaryDetailSheetProps {
  readonly visible: boolean;
  readonly targetWord: string;
  readonly entry?: DictionaryEntry | null;
  readonly isLoading?: boolean;
  readonly errorMessage?: string | null;
  readonly isInvalidWordError?: boolean;
  readonly isAudioPlaying?: boolean;
  readonly isAddedToLeitner?: boolean;
  readonly isAddingToLeitner?: boolean;
  readonly onDismiss: () => void;
  readonly onRetry?: () => void;
  readonly onEditWord?: (() => void) | null;
  readonly onPlayAudio?: (url: string) => void;
  readonly onStopAudio?: () => void;
  readonly onAddToLeitner?: (entry: DictionaryEntry) => void;
}

const CARD: CSSProperties = {
  borderRadius: '20px',
  border: '1px solid var(--glass-card-border)',
  background: 'var(--glass-card-bg)',
  boxShadow: 'inset 0 1px 0 var(--glass-card-inset)',
  padding: '16px',
  boxSizing: 'border-box',
};

/**
 * Pure-presentational Apple Liquid Glass dictionary detail sheet, matching the Compose
 * `SharedDictionaryDetailSheet`. Shared by the chat and Leitner features so no
 * cross-feature imports are required.
 */
export function DictionaryDetailSheet({
  visible,
  targetWord,
  entry = null,
  isLoading = false,
  errorMessage = null,
  isInvalidWordError = false,
  isAudioPlaying = false,
  isAddedToLeitner = false,
  isAddingToLeitner = false,
  onDismiss,
  onRetry = () => {},
  onEditWord = null,
  onPlayAudio = () => {},
  onStopAudio = () => {},
  onAddToLeitner = () => {},
}: DictionaryDetailSheetProps) {
  const displayHeadword =
    targetWord.trim().length > 0 &&
    (targetWord.includes(' ') ||
      !entry ||
      entry.headword.trim().length === 0 ||
      (entry.headword.length < targetWord.length && !entry.headword.includes(' ')))
      ? targetWord
      : entry?.headword ?? targetWord;

  return (
    <GameSheet visible={visible} onDismiss={onDismiss} ariaLabel="دیکشنری هوشمند">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          padding: '18px 18px 20px',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, minWidth: 0 }}>
            <GameText size={16} bold color="var(--game-text-primary)">
              دیکشنری هوشمند
            </GameText>
            <GameText size={12} lineHeight={19} color="var(--game-text-secondary)">
              تحلیل واژه بر اساس بافت جمله
            </GameText>
          </div>
          <button
            type="button"
            aria-label="بستن"
            onClick={onDismiss}
            className="ai-glass-surface ai-pressable ai-pressable-hover"
            style={closeButtonStyle}
          >
            <CloseIcon style={{ width: '16px', height: '16px' }} />
          </button>
        </div>

        {isLoading ? (
          <div style={{ ...CARD, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', padding: '28px' }}>
            <AppLoadingIndicator size={36} strokeWidth={3} color={ChatColor.primaryAzure} />
            <GameText size={18} bold latin color={ChatColor.primaryAzure} dir="ltr">
              {targetWord}
            </GameText>
            <GameText size={13} color="var(--game-text-secondary)" align="center">
              در حال تحلیل معنای کلمه در متن توسط هوش مصنوعی...
            </GameText>
          </div>
        ) : errorMessage != null ? (
          <div
            style={{
              borderRadius: '18px',
              border: `1px solid color-mix(in srgb, ${ChatColor.coral} 40%, transparent)`,
              background: `color-mix(in srgb, ${ChatColor.coral} 8%, transparent)`,
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <AlertCircleIcon style={{ width: '32px', height: '32px', color: ChatColor.coral }} />
            {isInvalidWordError ? (
              <GameText size={15} bold align="center" color={ChatColor.coral}>
                کلمه نامعتبر
              </GameText>
            ) : null}
            <GameText size={13} align="center">
              {errorMessage}
            </GameText>
            {isInvalidWordError ? (
              <GameButton
                text={onEditWord ? 'وارد کردن کلمه دیگر' : 'متوجه شدم'}
                variant="danger"
                onClick={() => (onEditWord ? onEditWord() : onDismiss())}
              />
            ) : (
              <GameButton
                text="تلاش مجدد"
                variant="danger"
                icon={<RefreshIcon style={{ width: '18px', height: '18px' }} />}
                onClick={onRetry}
              />
            )}
          </div>
        ) : entry ? (
          <DictionaryContent
            entry={entry}
            displayHeadword={displayHeadword}
            isAudioPlaying={isAudioPlaying}
            isAddedToLeitner={isAddedToLeitner}
            isAddingToLeitner={isAddingToLeitner}
            onPlayAudio={onPlayAudio}
            onStopAudio={onStopAudio}
            onAddToLeitner={onAddToLeitner}
          />
        ) : null}
      </div>
    </GameSheet>
  );
}

interface ContentProps {
  readonly entry: DictionaryEntry;
  readonly displayHeadword: string;
  readonly isAudioPlaying: boolean;
  readonly isAddedToLeitner: boolean;
  readonly isAddingToLeitner: boolean;
  readonly onPlayAudio: (url: string) => void;
  readonly onStopAudio: () => void;
  readonly onAddToLeitner: (entry: DictionaryEntry) => void;
}

function DictionaryContent({
  entry,
  displayHeadword,
  isAudioPlaying,
  isAddedToLeitner,
  isAddingToLeitner,
  onPlayAudio,
  onStopAudio,
  onAddToLeitner,
}: ContentProps) {
  const audioUrl =
    entry.audioUrl && entry.audioUrl.trim().length > 0
      ? entry.audioUrl
      : displayHeadword.trim().length > 0
        ? `/api/v2/tts/speak?text=${encodeURIComponent(displayHeadword)}`
        : null;
  const headwordSize = displayHeadword.length > 35 ? 16 : displayHeadword.length > 20 ? 18 : 22;

  const handleAdd = () => {
    if (isAddingToLeitner) return;
    const guaranteedAudio =
      entry.audioUrl && entry.audioUrl.trim().length > 0
        ? entry.audioUrl
        : displayHeadword.trim().length > 0
          ? `/api/v2/tts/speak?text=${encodeURIComponent(displayHeadword)}`
          : null;
    const effectiveEntry: DictionaryEntry =
      displayHeadword.trim().length > 0 && displayHeadword !== entry.headword
        ? { ...entry, headword: displayHeadword, audioUrl: guaranteedAudio }
        : entry.audioUrl == null && guaranteedAudio != null
          ? { ...entry, audioUrl: guaranteedAudio }
          : entry;
    onAddToLeitner(effectiveEntry);
  };

  const hasDefinition = Boolean(entry.definitionEn && entry.definitionEn.trim().length > 0);
  const hasExample = Boolean(entry.sampleSentenceEn && entry.sampleSentenceEn.trim().length > 0);

  return (
    <>
      <div style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Header row: circular audio button + POS / phonetic / headword */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          {audioUrl ? (
            <button
              type="button"
              aria-label="پخش تلفظ"
              className="ai-glass-surface ai-pressable ai-pressable-hover"
              onClick={() => (isAudioPlaying ? onStopAudio() : onPlayAudio(audioUrl))}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '40px',
                height: '40px',
                borderRadius: '9999px',
                border: `1px solid ${isAudioPlaying ? ChatColor.primaryAzure : 'var(--ai-hud-glass-border)'}`,
                background: isAudioPlaying
                  ? 'color-mix(in srgb, #0A84FF 20%, transparent)'
                  : 'var(--ai-hud-glass-bg)',
                color: 'var(--game-sky)',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              {isAudioPlaying ? (
                <PauseIcon style={{ width: '16px', height: '16px' }} />
              ) : (
                <VolumeIcon style={{ width: '18px', height: '18px' }} />
              )}
            </button>
          ) : (
            <span />
          )}

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: '4px',
              minWidth: 0,
              flex: 1,
            }}
            dir="ltr"
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: '8px' }}>
              {entry.partOfSpeech && entry.partOfSpeech.trim().length > 0 ? (
                <span
                  dir="ltr"
                  style={{
                    fontFamily: 'var(--font-latin)',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: 'var(--game-sky)',
                    background: 'rgba(59, 130, 246, 0.16)',
                    border: '1px solid rgba(59, 130, 246, 0.3)',
                    borderRadius: '9999px',
                    padding: '3px 10px',
                    unicodeBidi: 'isolate',
                  }}
                >
                  {entry.partOfSpeech}
                </span>
              ) : null}
              {entry.phonetic && entry.phonetic.trim().length > 0 ? (
                <span
                  dir="ltr"
                  style={{
                    fontFamily: 'var(--font-ipa, var(--font-latin))',
                    fontSize: '12px',
                    color: 'var(--game-text-secondary)',
                    unicodeBidi: 'isolate',
                  }}
                >
                  /{entry.phonetic.replace(/^\/+|\/+$/g, '')}/
                </span>
              ) : null}
            </div>
            <span
              style={{
                fontFamily: 'var(--font-latin)',
                fontWeight: 700,
                fontSize: `${headwordSize}px`,
                lineHeight: 1.25,
                color: 'var(--game-text-primary)',
                unicodeBidi: 'isolate',
                wordBreak: 'break-word',
              }}
            >
              {displayHeadword}
            </span>
          </div>
        </div>

        {/* Persian meaning & other meanings */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <GameText size={15} lineHeight={24} bold color="var(--game-text-primary)">
            {entry.contextMeaningFa}
          </GameText>
          {entry.otherMeaningsFa.length > 0 ? (
            <GameText size={12} lineHeight={20} color="var(--game-text-secondary)">
              {`سایر معانی: ${entry.otherMeaningsFa.join('، ')}`}
            </GameText>
          ) : null}
        </div>

        {/* Nested detail box: English definition & example */}
        {(hasDefinition || hasExample) ? (
          <div style={detailBoxStyle}>
            {hasDefinition ? (
              <p
                dir="ltr"
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-latin)',
                  fontSize: '12px',
                  lineHeight: 1.6,
                  color: 'var(--game-text-secondary)',
                  textAlign: 'left',
                  unicodeBidi: 'isolate',
                }}
              >
                {entry.definitionEn}
              </p>
            ) : null}
            {hasExample ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  ...(hasDefinition
                    ? {
                        paddingTop: '8px',
                        borderTop: '1px solid var(--game-stroke)',
                      }
                    : null),
                }}
              >
                <p
                  dir="ltr"
                  style={{
                    margin: 0,
                    fontFamily: 'var(--font-latin)',
                    fontSize: '12px',
                    lineHeight: 1.5,
                    color: 'var(--game-text-primary)',
                    textAlign: 'left',
                    unicodeBidi: 'isolate',
                  }}
                >
                  {entry.sampleSentenceEn}
                </p>
                {entry.sampleSentenceFa && entry.sampleSentenceFa.trim().length > 0 ? (
                  <GameText size={12} lineHeight={20} color="var(--game-text-secondary)">
                    {entry.sampleSentenceFa}
                  </GameText>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Add to Leitner */}
      <div style={{ paddingTop: '2px' }}>
        {isAddedToLeitner ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              height: '48px',
              padding: '0 16px',
              borderRadius: '9999px',
              border: `1px solid color-mix(in srgb, ${ChatColor.successCyan} 50%, transparent)`,
              background: 'color-mix(in srgb, #64D2FF 15%, transparent)',
            }}
          >
            <CheckMark />
            <GameText size={14} bold color={ChatColor.successCyan}>
              به جعبه لایتنر افزوده شد
            </GameText>
          </div>
        ) : (
          <button
            type="button"
            className="ai-pressable ai-pressable-hover"
            disabled={isAddingToLeitner}
            onClick={handleAdd}
            style={{
              width: '100%',
              height: '48px',
              borderRadius: '9999px',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              background: 'linear-gradient(180deg, #1b91ff 0%, #0a78eb 100%)',
              color: '#ffffff',
              fontFamily: 'var(--font-persian)',
              fontSize: '14px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 10px 24px rgba(10, 120, 235, 0.32)',
              cursor: isAddingToLeitner ? 'default' : 'pointer',
              opacity: isAddingToLeitner ? 0.7 : 1,
            }}
          >
            {isAddingToLeitner ? null : <PlusIcon style={{ width: '17px', height: '17px' }} />}
            <span>{isAddingToLeitner ? 'در حال افزودن...' : 'افزودن به لایتنر'}</span>
          </button>
        )}
      </div>
    </>
  );
}

function CheckMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ width: '18px', height: '18px', color: ChatColor.successCyan }}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8.5 12.2l2.3 2.3 4.7-4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const closeButtonStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '38px',
  height: '38px',
  borderRadius: '9999px',
  border: '1px solid var(--ai-hud-glass-border)',
  background: 'var(--ai-hud-glass-bg)',
  color: 'var(--game-text-primary)',
  cursor: 'pointer',
  flexShrink: 0,
};

const detailBoxStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  padding: '12px 14px',
  borderRadius: '14px',
  background: 'var(--game-surface-item-bg)',
  border: '1px solid var(--game-surface-item-border)',
};
