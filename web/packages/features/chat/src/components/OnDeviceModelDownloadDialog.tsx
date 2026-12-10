import type { OnDeviceSttDownloadState } from '@aispeaking/domain/models/stt';
import { CloseIcon, GameModal, GameText } from '@aispeaking/ui';

export interface OnDeviceModelDownloadDialogProps {
  readonly visible: boolean;
  readonly downloadState: OnDeviceSttDownloadState;
  readonly onStartDownload: () => void;
  readonly onCancel: () => void;
}

/**
 * Minimal Apple Liquid Glass prompt shown before Chat starts when the English
 * on-device speech package is not yet cached. Left side shows the language label,
 * right side shows a compact download trigger that morphs in-place into a tiny
 * circular progress ring.
 */
export function OnDeviceModelDownloadDialog({
  visible,
  downloadState,
  onStartDownload,
  onCancel,
}: OnDeviceModelDownloadDialogProps) {
  const isDownloading = downloadState.status === 'downloading';
  const isReady = downloadState.status === 'ready';
  const isError = downloadState.status === 'error';

  const progressRatio = isReady
    ? 1
    : downloadState.totalBytes > 0
      ? Math.min(1, Math.max(0, downloadState.loadedBytes / downloadState.totalBytes))
      : 0;

  const ringRadius = 11;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);

  return (
    <GameModal
      visible={visible}
      onDismiss={onCancel}
      dismissOnScrimClick={false}
      ariaLabel="آماده‌سازی صدای انگلیسی"
    >
      <div
        dir="rtl"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          padding: '20px 20px 16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <button
            type="button"
            aria-label="بستن"
            onClick={onCancel}
            className="ai-pressable"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '32px',
              height: '32px',
              borderRadius: '9999px',
              border: '1px solid var(--game-stroke)',
              background: 'var(--game-surface-item-bg)',
              color: 'var(--game-text-secondary)',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <CloseIcon style={{ width: '14px', height: '14px' }} />
          </button>

          <GameText size={17} bold align="center">
            آماده‌سازی صدای انگلیسی
          </GameText>

          <div style={{ width: '32px', flexShrink: 0 }} aria-hidden="true" />
        </div>

        <GameText size={13} lineHeight={20} align="center" color="var(--game-text-secondary)">
          برای اینکه صدات سریع‌تر و دقیق‌تر تشخیص داده بشه، بسته زبان انگلیسی فقط یک‌بار روی
          دستگاهت ذخیره می‌شه.
        </GameText>

        {/* Minimal single row: Left = English label, Right = compact download button / circular progress */}
        <div
          dir="ltr"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            borderRadius: '14px',
            background: 'var(--game-surface-item-bg)',
            border: '1px solid var(--game-stroke)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <GameText size={14} bold color="var(--game-text-primary)">
              زبان انگلیسی
            </GameText>
            <GameText size={11} color="var(--game-text-muted)">
              ۱۸٫۴ MB
            </GameText>
          </div>

          {isDownloading || isReady ? (
            <div
              role="progressbar"
              aria-label="پیشرفت دانلود بسته زبان انگلیسی"
              aria-valuenow={Math.round(progressRatio * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              style={{
                position: 'relative',
                width: '30px',
                height: '30px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="30" height="30" viewBox="0 0 30 30" style={{ transform: 'rotate(-90deg)' }}>
                <circle
                  cx="15"
                  cy="15"
                  r={ringRadius}
                  fill="none"
                  stroke="color-mix(in srgb, #0A84FF 20%, transparent)"
                  strokeWidth="2.5"
                />
                <circle
                  cx="15"
                  cy="15"
                  r={ringRadius}
                  fill="none"
                  stroke={isReady ? '#30D158' : '#0A84FF'}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  style={{ transition: 'stroke-dashoffset 0.16s ease-out' }}
                />
              </svg>
              {isReady ? (
                <span style={{ position: 'absolute', fontSize: '11px', fontWeight: 700, color: '#30D158' }}>
                  ✓
                </span>
              ) : null}
            </div>
          ) : (
            <button
              type="button"
              onClick={onStartDownload}
              aria-label="دانلود بسته زبان انگلیسی"
              className="ai-pressable"
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '9999px',
                border: '1px solid color-mix(in srgb, #0A84FF 45%, transparent)',
                background: 'color-mix(in srgb, #0A84FF 16%, transparent)',
                color: '#0A84FF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 4v11" />
                <path d="m7 11 5 5 5-5" />
                <path d="M5 20h14" />
              </svg>
            </button>
          )}
        </div>

        {isError ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'center' }}>
            <GameText size={12} color="#FF453A" align="center">
              دانلود انجام نشد. دوباره روی آیکون دانلود بزن.
            </GameText>
            {downloadState.errorMessage ? (
              <GameText
                size={11}
                color="#FF453A"
                align="center"
                dir="ltr"
                style={{
                  wordBreak: 'break-word',
                  userSelect: 'text',
                  padding: '6px 10px',
                  borderRadius: '8px',
                  background: 'color-mix(in srgb, #FF453A 10%, transparent)',
                  border: '1px solid color-mix(in srgb, #FF453A 30%, transparent)',
                  width: '100%',
                }}
              >
                {downloadState.errorMessage}
              </GameText>
            ) : null}
          </div>
        ) : null}
      </div>
    </GameModal>
  );
}
