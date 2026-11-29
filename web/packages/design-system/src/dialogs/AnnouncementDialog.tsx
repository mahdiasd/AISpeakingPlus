import { useState } from 'react';
import type { Announcement, AnnouncementType } from '@aispeaking/domain/models/announcement';
import { GameButton } from '../components/GameButton.js';
import { GameModal } from '../components/GameModal.js';
import { GameText } from '../components/GameText.js';
import {
  AlertCircleIcon,
  CheckedIcon,
  CloseIcon,
  GemIcon,
  UncheckedIcon,
} from '../icons/Icons.js';

export interface AnnouncementDialogProps {
  readonly visible: boolean;
  readonly announcement: Announcement | null;
  readonly onDismiss: () => void;
  readonly onPrimaryClick: () => void;
  readonly onSecondaryClick?: () => void;
  readonly onSuppressionToggle?: (suppressed: boolean) => void;
}

const TYPE_ACCENT: Record<AnnouncementType, string> = {
  WARNING: '#F59E0B',
  ERROR: '#EF4444',
  SUCCESS: '#10B981',
  INFO: '#06B6D4',
};

export function AnnouncementDialog({
  visible,
  announcement,
  onDismiss,
  onPrimaryClick,
  onSecondaryClick,
  onSuppressionToggle,
}: AnnouncementDialogProps) {
  const [suppressFor24h, setSuppressFor24h] = useState(false);
  const [lastAnnouncementId, setLastAnnouncementId] = useState<string | null>(null);

  if (announcement !== null && announcement.id !== lastAnnouncementId) {
    setLastAnnouncementId(announcement.id);
    setSuppressFor24h(false);
  }

  if (announcement === null) return null;

  const accentColor = TYPE_ACCENT[announcement.type] ?? TYPE_ACCENT.INFO;
  const isError = announcement.type === 'ERROR';

  const commitSuppressionIfChecked = () => {
    if (suppressFor24h && !announcement.isBlocking) {
      onSuppressionToggle?.(true);
    }
  };

  const handleDismiss = () => {
    if (announcement.isBlocking) return;
    commitSuppressionIfChecked();
    onDismiss();
  };

  return (
    <GameModal
      visible={visible}
      onDismiss={handleDismiss}
      dismissOnScrimClick={!announcement.isBlocking}
      ariaLabel={announcement.title}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '20px',
        }}
      >
        {!announcement.isBlocking ? (
          <div style={{ display: 'flex', justifyContent: 'flex-start', width: '100%' }}>
            <button
              type="button"
              aria-label="بستن"
              onClick={handleDismiss}
              className="ai-pressable"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: 'var(--game-panel-raised)',
                border: '1px solid var(--game-stroke)',
                color: 'var(--game-text-muted)',
                cursor: 'pointer',
              }}
            >
              <CloseIcon style={{ width: '16px', height: '16px' }} />
            </button>
          </div>
        ) : null}

        {announcement.imageUrl ? (
          <img
            src={announcement.imageUrl}
            alt={announcement.title}
            style={{
              width: '100%',
              height: '130px',
              objectFit: 'cover',
              borderRadius: '16px',
              marginBottom: '14px',
            }}
          />
        ) : null}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '52px',
            height: '52px',
            borderRadius: '18px',
            backgroundColor: `${accentColor}26`,
            border: `1px solid ${accentColor}59`,
            color: accentColor,
          }}
        >
          {announcement.type === 'SUCCESS' ? (
            <GemIcon style={{ width: '26px', height: '26px' }} />
          ) : (
            <AlertCircleIcon style={{ width: '26px', height: '26px' }} />
          )}
        </div>

        <div style={{ height: '14px' }} />

        <GameText size={18} bold align="center" color="var(--game-text-primary)">
          {announcement.title}
        </GameText>

        <div style={{ height: '10px' }} />

        <div
          style={{
            width: '100%',
            maxHeight: '200px',
            overflowY: 'auto',
            padding: '0 4px',
            overscrollBehavior: 'contain',
          }}
        >
          <GameText
            size={14}
            color="var(--game-text-secondary)"
            align="justify"
            lineHeight={22}
            style={{ display: 'block', width: '100%' }}
          >
            {announcement.message}
          </GameText>
        </div>

        <div style={{ height: '16px' }} />

        {!announcement.isBlocking ? (
          <>
            <button
              type="button"
              role="checkbox"
              aria-checked={suppressFor24h}
              onClick={() => setSuppressFor24h((prev) => !prev)}
              className="ai-pressable"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 8px',
                borderRadius: '10px',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
              }}
            >
              {suppressFor24h ? (
                <CheckedIcon
                  style={{ width: '18px', height: '18px', color: accentColor }}
                />
              ) : (
                <UncheckedIcon
                  style={{ width: '18px', height: '18px', color: 'var(--game-text-muted)' }}
                />
              )}
              <GameText
                size={12}
                color={
                  suppressFor24h ? 'var(--game-text-primary)' : 'var(--game-text-muted)'
                }
              >
                تا ۲۴ ساعت آینده نشون نده
              </GameText>
            </button>
            <div style={{ height: '12px' }} />
          </>
        ) : null}

        <GameButton
          text={announcement.primaryButtonText.trim() || 'فهمیدم'}
          variant={isError ? 'danger' : 'primary'}
          height={46}
          fullWidth
          onClick={() => {
            commitSuppressionIfChecked();
            onPrimaryClick();
          }}
        />

        {announcement.secondaryButtonText ? (
          <div style={{ width: '100%', marginTop: '8px' }}>
            <GameButton
              text={announcement.secondaryButtonText}
              variant="glass"
              height={44}
              fullWidth
              onClick={() => {
                commitSuppressionIfChecked();
                onSecondaryClick?.();
              }}
            />
          </div>
        ) : null}
      </div>
    </GameModal>
  );
}
