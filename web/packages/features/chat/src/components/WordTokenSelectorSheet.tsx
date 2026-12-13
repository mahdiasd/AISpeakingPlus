import { useMemo, useState } from 'react';
import { GameButton, GameSheet, GameText, CloseIcon, SpellCheckIcon } from '@aispeaking/ui';
import { toggleTokenSelection, tokenizeSentence } from '../ChatContract.js';

export interface WordTokenSelectorSheetProps {
  readonly visible: boolean;
  readonly sentence: string;
  readonly onDismiss: () => void;
  readonly onWordSelected: (selectedWord: string, sentenceContext: string) => void;
}

/**
 * Apple Liquid Glass interactive word-token selector: splits an AI sentence into LTR
 * word chips supporting single-word selection and contiguous multi-word range expansion.
 */
export function WordTokenSelectorSheet(props: WordTokenSelectorSheetProps) {
  // `key` resets the selection when the sheet is re-used for another sentence.
  return <WordTokenSelectorSheetContent key={props.sentence} {...props} />;
}

function WordTokenSelectorSheetContent({
  visible,
  sentence,
  onDismiss,
  onWordSelected,
}: WordTokenSelectorSheetProps) {
  const tokens = useMemo(() => tokenizeSentence(sentence), [sentence]);
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());

  const selectedTokens = tokens.filter((token) => selected.has(token.index));
  const selectedPhrase = selectedTokens
    .map((token) => (token.clean.length > 0 ? token.clean : token.raw))
    .join(' ')
    .trim();

  const handleTokenTap = (index: number) => setSelected((prev) => toggleTokenSelection(prev, index));

  return (
    <GameSheet
      visible={visible}
      onDismiss={() => {
        setSelected(new Set());
        onDismiss();
      }}
      ariaLabel="انتخاب کلمه یا عبارت"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '11px', padding: '10px 16px 16px' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              aria-hidden="true"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '28px',
                height: '28px',
                borderRadius: '9999px',
                color: '#0A84FF',
                background: 'color-mix(in srgb, #0A84FF 15%, transparent)',
              }}
            >
              <SpellCheckIcon style={{ width: '15px', height: '15px' }} />
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
              <GameText size={15} bold>
                انتخاب کلمه یا عبارت
              </GameText>
              <GameText size={11} color="var(--game-text-secondary)">
                برای ترجمه و دیکشنری، کلمات مورد نظر را لمس کنید
              </GameText>
            </div>
          </div>

          <button
            type="button"
            aria-label="بستن"
            onClick={() => {
              setSelected(new Set());
              onDismiss();
            }}
            className="ai-pressable"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '28px',
              height: '28px',
              borderRadius: '9999px',
              border: '1px solid var(--game-stroke)',
              background: 'var(--game-panel-raised)',
              color: 'var(--game-text-secondary)',
              cursor: 'pointer',
            }}
          >
            <CloseIcon style={{ width: '13px', height: '13px' }} />
          </button>
        </div>

        {/* Token flow container (LTR) */}
        <div
          dir="ltr"
          data-testid="word-token-container"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '6px',
            padding: '10px 12px',
            borderRadius: '16px',
            background: 'var(--game-panel)',
            border: '1px solid var(--game-stroke)',
          }}
        >
          {tokens.map((token) => {
            const isSelected = selected.has(token.index);
            return (
              <button
                key={token.index}
                type="button"
                onClick={() => handleTokenTap(token.index)}
                className="ai-pressable"
                style={{
                  padding: '6px 10px',
                  borderRadius: '9px',
                  border: `${isSelected ? '1.5px' : '1px'} solid ${
                    isSelected ? '#0A84FF' : 'var(--game-stroke)'
                  }`,
                  background: isSelected
                    ? 'color-mix(in srgb, #0A84FF 22%, transparent)'
                    : 'var(--game-surface-item-bg)',
                  color: isSelected ? '#0A84FF' : 'var(--game-text-primary)',
                  fontFamily: 'var(--font-latin)',
                  fontSize: '13.5px',
                  fontWeight: isSelected ? 700 : 400,
                  cursor: 'pointer',
                  transform: isSelected ? 'scale(1.04)' : 'scale(1)',
                  transition: 'transform 160ms var(--ease-out), background 160ms var(--ease-out)',
                  unicodeBidi: 'isolate',
                }}
              >
                {token.raw}
              </button>
            );
          })}
        </div>

        {/* Selection preview + action */}
        {selectedPhrase.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                padding: '10px 14px',
                borderRadius: '14px',
                background: 'color-mix(in srgb, #0A84FF 8%, transparent)',
                border: '1px solid color-mix(in srgb, #0A84FF 35%, transparent)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <GameText size={11.5} color="var(--game-text-secondary)">
                  عبارت انتخاب‌شده:
                </GameText>
                <button
                  type="button"
                  onClick={() => setSelected(new Set())}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#0A84FF',
                    fontSize: '11px',
                    cursor: 'pointer',
                    padding: '2px 6px',
                  }}
                >
                  پاک کردن انتخاب
                </button>
              </div>
              <span
                dir="ltr"
                style={{
                  fontSize: '17px',
                  fontWeight: 700,
                  color: '#0A84FF',
                  fontFamily: 'var(--font-latin)',
                  unicodeBidi: 'isolate',
                }}
              >
                {selectedPhrase}
              </span>
            </div>

            <GameButton
              text="مشاهده در دیکشنری"
              icon={<SpellCheckIcon style={{ width: '18px', height: '18px' }} />}
              fullWidth
              onClick={() => {
                if (selectedPhrase.length > 0) {
                  onWordSelected(selectedPhrase, sentence);
                  setSelected(new Set());
                  onDismiss();
                }
              }}
            />
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <GameText size={11.5} color="var(--game-text-secondary)">
              یک کلمه را لمس کنید، یا کلمات متوالی را برای انتخاب عبارت انتخاب نمایید
            </GameText>
          </div>
        )}
      </div>
    </GameSheet>
  );
}
