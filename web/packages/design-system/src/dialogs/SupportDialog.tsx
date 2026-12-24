import type { ReactNode } from 'react';
import { GameButton } from '../components/GameButton.js';
import { GameModal } from '../components/GameModal.js';
import { GameText } from '../components/GameText.js';
import { ArrowLeftIcon, InstagramIcon, RubikaIcon, SupportIcon, TelegramIcon } from '../icons/Icons.js';

export const DEFAULT_SUPPORT_TELEGRAM_URL = 'https://t.me/ai_speaking_support';
export const DEFAULT_SUPPORT_RUBIKA_URL = 'https://rubika.ir/ai_speaking_support';
export const DEFAULT_SUPPORT_INSTAGRAM_URL = 'https://instagram.com/aispeaking.ir';

export interface SupportDialogProps {
  readonly visible: boolean;
  readonly onDismiss: () => void;
  readonly telegramUrl?: string;
  readonly rubikaUrl?: string;
  readonly instagramUrl?: string;
  readonly onOpenUrl?: (url: string) => void;
}

interface SupportChannelItemProps {
  readonly title: string;
  readonly subtitle: string;
  readonly icon: ReactNode;
  readonly badgeBackground: string;
  readonly onClick: () => void;
}

function SupportChannelItem({
  title,
  subtitle,
  icon,
  badgeBackground,
  onClick,
}: SupportChannelItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="ai-pressable ai-pressable-hover"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        width: '100%',
        padding: '12px 14px',
        borderRadius: '18px',
        backgroundColor: 'var(--game-surface-item-bg)',
        border: '1px solid var(--game-surface-item-border)',
        cursor: 'pointer',
        textAlign: 'start',
        outline: 'none',
      }}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '44px',
          height: '44px',
          borderRadius: '50%',
          background: badgeBackground,
          flexShrink: 0,
        }}
      >
        {icon}
      </span>

      <span
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
          flex: 1,
          minWidth: 0,
        }}
      >
        <GameText size={15} bold color="var(--game-text-primary)">
          {title}
        </GameText>
        <GameText size={12} latin color="var(--game-text-secondary)">
          {subtitle}
        </GameText>
      </span>

      <ArrowLeftIcon
        style={{
          width: '16px',
          height: '16px',
          color: 'var(--game-text-muted)',
          flexShrink: 0,
        }}
      />
    </button>
  );
}

export function SupportDialog({
  visible,
  onDismiss,
  telegramUrl = DEFAULT_SUPPORT_TELEGRAM_URL,
  rubikaUrl = DEFAULT_SUPPORT_RUBIKA_URL,
  instagramUrl = DEFAULT_SUPPORT_INSTAGRAM_URL,
  onOpenUrl,
}: SupportDialogProps) {
  const openExternal = (url: string) => {
    if (onOpenUrl) {
      onOpenUrl(url);
    } else if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    onDismiss();
  };

  return (
    <GameModal visible={visible} onDismiss={onDismiss} ariaLabel="ارتباط با پشتیبانی">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
          padding: '24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '56px',
            height: '56px',
            borderRadius: '18px',
            backgroundColor: 'var(--game-support-badge-bg)',
            border: '1px solid var(--game-support-badge-border)',
            color: 'var(--game-blue)',
          }}
        >
          <SupportIcon style={{ width: '28px', height: '28px' }} />
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <GameText size={18} bold align="center">
            ارتباط با پشتیبانی
          </GameText>
          <GameText
            size={13}
            lineHeight={21}
            color="var(--game-text-secondary)"
            align="center"
          >
            برای راهنمایی، سوال یا هر مشکلی، خوشحال میشیم بهمون پیام بدی. پیام‌رسان دلخواهت رو
            انتخاب کن:
          </GameText>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            width: '100%',
            paddingTop: '2px',
          }}
        >
          <SupportChannelItem
            title="تلگرام (Telegram)"
            subtitle="@ai_speaking_support"
            icon={<TelegramIcon style={{ width: '28px', height: '28px' }} />}
            badgeBackground="#2AABEE"
            onClick={() => openExternal(telegramUrl)}
          />
          <SupportChannelItem
            title="روبیکا (Rubika)"
            subtitle="@ai_speaking_support"
            icon={<RubikaIcon style={{ width: '28px', height: '28px' }} />}
            badgeBackground="var(--game-rubika-badge-bg)"
            onClick={() => openExternal(rubikaUrl)}
          />
          <SupportChannelItem
            title="اینستاگرام (Instagram)"
            subtitle="@aispeaking.ir"
            icon={<InstagramIcon style={{ width: '24px', height: '24px', color: '#FFFFFF' }} />}
            badgeBackground="linear-gradient(135deg, #F58529 0%, #DD2A7B 50%, #8134AF 100%)"
            onClick={() => openExternal(instagramUrl)}
          />
        </div>

        <div style={{ width: '100%', paddingTop: '4px' }}>
          <GameButton
            text="بستن"
            variant="glass"
            height={46}
            textSize={14}
            fullWidth
            onClick={onDismiss}
          />
        </div>
      </div>
    </GameModal>
  );
}
