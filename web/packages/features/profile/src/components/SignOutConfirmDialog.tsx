import { GameButton, GameModal, GameText, SignOutIcon } from '@aispeaking/ui';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface SignOutConfirmDialogProps {
  readonly visible: boolean;
  readonly onConfirm: () => void;
  readonly onDismiss: () => void;
}

export function SignOutConfirmDialog({ visible, onConfirm, onDismiss }: SignOutConfirmDialogProps) {
  return (
    <GameModal visible={visible} onDismiss={onDismiss} ariaLabel="خروج از حساب">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '14px',
          padding: '24px',
        }}
      >
        <ProfileIconBadge
          accent="var(--game-coral)"
          size={54}
          radius={16}
          backgroundMix={14}
          borderMix={35}
        >
          <SignOutIcon style={{ width: '26px', height: '26px' }} />
        </ProfileIconBadge>

        <GameText size={18} bold align="center">
          می‌خوای از حساب خارج بشی؟
        </GameText>

        <GameText size={13} lineHeight={21} color="var(--game-text-secondary)" align="center">
          اگه خارج بشی، برای برگشتن دوباره باید با شماره موبایلت وارد برنامه بشی.
        </GameText>

        <GameButton text="آره، خارج شو" variant="danger" height={48} fullWidth onClick={onConfirm} />
        <GameButton
          text="نه، می‌مونم"
          variant="glass"
          height={46}
          textSize={14}
          fullWidth
          onClick={onDismiss}
        />
      </div>
    </GameModal>
  );
}
