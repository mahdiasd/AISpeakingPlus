import type { CSSProperties, ReactNode } from 'react';
import type { DictionaryEntry } from '@aispeaking/domain/models/dictionary';
import { GameButton } from '../components/GameButton.js';
import { GameSheet } from '../components/GameSheet.js';
import { GameText } from '../components/GameText.js';
import { AppLoadingIndicator } from '../components/AppLoadingIndicator.js';
import { AlertCircleIcon, CloseIcon, RefreshIcon, VolumeIcon } from '../icons/Icons.js';
import { ArchiveIcon, PauseIcon, SpellCheckIcon } from '../icons/ChatIcons.js';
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
  borderRadius: '18px',
  border: '1px solid var(--game-stroke)',
  background: 'var(--game-panel-raised)',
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
          padding: '14px 20px 18px',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              aria-hidden="true"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '32px',
                height: '32px',
                borderRadius: '9999px',
                background: 'color-mix(in srgb, #0A84FF 15%, transparent)',
                color: ChatColor.primaryAzure,
              }}
            >
              <SpellCheckIcon style={{ width: '16px', height: '16px' }} />
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <GameText size={16} bold>
                دیکشنری هوشمند
              </GameText>
              <GameText size={12} color="var(--game-text-secondary)">
                تحلیل واژه بر اساس بافت جمله
              </GameText>
            </div>
          </div>
          <button
            type="button"
            aria-label="بستن"
            onClick={onDismiss}
            className="ai-pressable"
            style={closeButtonStyle}
          >
            <CloseIcon style={{ width: '14px', height: '14px' }} />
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

  return (
    <>
      {/* Hero: headword + phonetic + pronunciation */}
      <div style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }} dir="ltr">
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
              {entry.partOfSpeech && entry.partOfSpeech.trim().length > 0 ? (
                <span
                  dir="ltr"
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    color: ChatColor.primaryAzure,
                    background: 'color-mix(in srgb, #0A84FF 15%, transparent)',
                    border: '0.8px solid color-mix(in srgb, #0A84FF 40%, transparent)',
                    borderRadius: '8px',
                    padding: '2px 7px',
                    unicodeBidi: 'isolate',
                  }}
                >
                  {entry.partOfSpeech}
                </span>
              ) : null}
            </div>
            {entry.phonetic && entry.phonetic.trim().length > 0 ? (
              <span
                dir="ltr"
                style={{
                  fontFamily: 'var(--font-latin)',
                  fontSize: '13px',
                  color: 'var(--game-text-secondary)',
                  unicodeBidi: 'isolate',
                }}
              >
                /{entry.phonetic.replace(/^\/+|\/+$/g, '')}/
              </span>
            ) : null}
          </div>

          {audioUrl ? (
            <button
              type="button"
              aria-label="پخش تلفظ"
              className="ai-pressable"
              onClick={() => (isAudioPlaying ? onStopAudio() : onPlayAudio(audioUrl))}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 10px',
                borderRadius: '9999px',
                border: `1px solid ${isAudioPlaying ? ChatColor.primaryAzure : 'var(--game-stroke)'}`,
                background: isAudioPlaying
                  ? 'color-mix(in srgb, #0A84FF 20%, transparent)'
                  : 'var(--game-panel)',
                color: ChatColor.primaryAzure,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              {isAudioPlaying ? (
                <>
                  <PauseIcon style={{ width: '15px', height: '15px' }} />
                  <EqualizerBars />
                </>
              ) : (
                <>
                  <VolumeIcon style={{ width: '15px', height: '15px' }} />
                  <GameText size={12} bold color={ChatColor.primaryAzure}>
                    تلفظ
                  </GameText>
                </>
              )}
            </button>
          ) : null}
        </div>
      </div>

      {/* Contextual meaning */}
      <div
        style={{
          borderRadius: '16px',
          border: `1px solid color-mix(in srgb, ${ChatColor.successCyan} 40%, transparent)`,
          background: 'color-mix(in srgb, #0A84FF 10%, transparent)',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span
            aria-hidden="true"
            style={{ width: '6px', height: '6px', borderRadius: '9999px', background: ChatColor.successCyan }}
          />
          <GameText size={12} bold color={ChatColor.successCyan}>
            معنی در این جمله:
          </GameText>
        </div>
        <GameText size={17} bold>
          {entry.contextMeaningFa}
        </GameText>
      </div>

      {entry.definitionEn && entry.definitionEn.trim().length > 0 ? (
        <InfoCard label="تعریف انگلیسی:">
          <GameText size={13} lineHeight={19} latin dir="ltr">
            {entry.definitionEn}
          </GameText>
        </InfoCard>
      ) : null}

      {entry.otherMeaningsFa.length > 0 ? (
        <InfoCard label="سایر معانی:">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {entry.otherMeaningsFa.map((meaning, index) => (
              <span key={`${meaning}-${index}`} style={meaningChipStyle}>
                <GameText size={12}>{meaning}</GameText>
              </span>
            ))}
          </div>
        </InfoCard>
      ) : null}

      {entry.sampleSentenceEn && entry.sampleSentenceEn.trim().length > 0 ? (
        <InfoCard label="مثال کاربردی:">
          <GameText size={13} lineHeight={19} latin bold dir="ltr">
            {entry.sampleSentenceEn}
          </GameText>
          {entry.sampleSentenceFa && entry.sampleSentenceFa.trim().length > 0 ? (
            <GameText size={12} lineHeight={18} color="var(--game-text-secondary)">
              {entry.sampleSentenceFa}
            </GameText>
          ) : null}
        </InfoCard>
      ) : null}

      {/* Add to Leitner */}
      <div style={{ paddingTop: '4px' }}>
        {isAddedToLeitner ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '12px',
              borderRadius: '14px',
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
          <GameButton
            text={isAddingToLeitner ? 'در حال افزودن...' : '+ افزودن به لایتنر'}
            icon={isAddingToLeitner ? undefined : <ArchiveIcon style={{ width: '18px', height: '18px' }} />}
            loading={isAddingToLeitner}
            fullWidth
            onClick={handleAdd}
          />
        )}
      </div>
    </>
  );
}

function InfoCard({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <div style={{ ...CARD, background: 'var(--game-panel)', border: '1px solid var(--game-stroke)', padding: '14px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
      <GameText size={12} color="var(--game-text-secondary)">
        {label}
      </GameText>
      {children}
    </div>
  );
}

function EqualizerBars() {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', height: '13px' }} aria-hidden="true">
      {[0, 1, 2, 0].map((phase, index) => (
        <span
          key={index}
          className="ai-eq-bar"
          style={{
            display: 'block',
            width: '2px',
            height: '13px',
            borderRadius: '1px',
            background: ChatColor.primaryAzure,
            animationDelay: `${phase * 120}ms`,
          }}
        />
      ))}
    </span>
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
  width: '32px',
  height: '32px',
  borderRadius: '9999px',
  border: '1px solid var(--game-stroke)',
  background: 'var(--game-panel-raised)',
  color: 'var(--game-text-secondary)',
  cursor: 'pointer',
};

const meaningChipStyle: CSSProperties = {
  borderRadius: '8px',
  border: '0.8px solid var(--game-stroke)',
  background: 'var(--game-surface-item-bg)',
  padding: '4px 9px',
};
