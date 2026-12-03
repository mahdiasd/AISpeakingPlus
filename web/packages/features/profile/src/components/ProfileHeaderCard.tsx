import type { DetailedUserProfile } from '@aispeaking/domain/models/userProfile';
import { resolveProfileDisplayName } from '@aispeaking/domain/models/userProfile';
import {
  EditIcon,
  GameAvatar,
  GameText,
  GlassCard,
  resolveProfileAvatarUrl,
  toFaDigits,
} from '@aispeaking/ui';

export interface ProfileHeaderCardProps {
  readonly profile: DetailedUserProfile;
  readonly onAvatarClick: () => void;
  readonly onEditNameClick: () => void;
}

const avatarButtonStyle = {
  position: 'relative' as const,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '80px',
  height: '80px',
  padding: 0,
  border: 'none',
  borderRadius: '50%',
  background: 'transparent',
  cursor: 'pointer',
  flexShrink: 0,
};

const editNameButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: '44px',
  minHeight: '44px',
  width: '44px',
  height: '44px',
  borderRadius: '14px',
  background: 'var(--profile-tile-bg)',
  border: '1px solid var(--profile-tile-border)',
  color: 'var(--profile-text-secondary)',
  cursor: 'pointer',
  padding: 0,
  flexShrink: 0,
};

const pillBase = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '5px 10px',
  borderRadius: '10px',
  fontSize: '12px',
  lineHeight: '16px',
} as const;

/** Keeps embedded LTR tokens (CEFR codes, phone numbers) isolated inside RTL Persian copy. */
const ltrIsolateStyle = { unicodeBidi: 'isolate', direction: 'ltr' } as const;

export function ProfileHeaderCard({ profile, onAvatarClick, onEditNameClick }: ProfileHeaderCardProps) {
  return (
    <GlassCard
      as="section"
      tone="blue"
      borderRadius={24}
      style={{ padding: '20px', height: '100%' }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          height: '100%',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <GameText size={20} bold maxLines={1}>
              {resolveProfileDisplayName(profile)}
            </GameText>
            <button
              type="button"
              aria-label="ویرایش نام"
              onClick={onEditNameClick}
              style={editNameButtonStyle}
              className="profile-focusable ai-pressable ai-pressable-hover"
            >
              <EditIcon style={{ width: '16px', height: '16px' }} aria-hidden="true" />
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            {!profile.isGuest && profile.phoneNumber.trim().length > 0 ? (
              <span
                style={{
                  ...pillBase,
                  background: 'var(--profile-tile-bg)',
                  border: '1px solid var(--profile-tile-border)',
                  color: 'var(--profile-text-secondary)',
                }}
              >
                <GameText size={12} color="var(--profile-text-secondary)" dir="ltr" style={ltrIsolateStyle}>
                  {toFaDigits(profile.phoneNumber)}
                </GameText>
              </span>
            ) : (
              <span
                style={{
                  ...pillBase,
                  background: 'color-mix(in srgb, var(--game-gold) 12%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--game-gold) 35%, transparent)',
                }}
              >
                <GameText size={12} bold color="var(--game-gold)">
                  حالت مهمان
                </GameText>
              </span>
            )}

            {profile.languageLevel.trim().length > 0 ? (
              <span
                style={{
                  ...pillBase,
                  minWidth: '58px',
                  justifyContent: 'center',
                  background: 'color-mix(in srgb, var(--game-blue) 14%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--game-blue) 32%, transparent)',
                }}
              >
                <GameText size={12} bold color="var(--game-blue)">
                  {'سطح '}
                  <span dir="ltr" style={ltrIsolateStyle}>
                    {profile.languageLevel}
                  </span>
                </GameText>
              </span>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          aria-label="ویرایش تصویر پروفایل"
          onClick={onAvatarClick}
          style={avatarButtonStyle}
          className="profile-focusable ai-pressable ai-pressable-hover"
        >
          <GameAvatar
            name={resolveProfileDisplayName(profile)}
            imageUrl={resolveProfileAvatarUrl(profile.avatar)}
            size={76}
            ringColor="var(--game-stroke-strong)"
          />
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              insetBlockEnd: '0px',
              insetInlineStart: '0px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              background: 'var(--game-blue)',
              border: '2px solid var(--game-panel-solid)',
            }}
          >
            <EditIcon style={{ width: '13px', height: '13px', color: '#FFFFFF' }} />
          </span>
        </button>
      </div>
    </GlassCard>
  );
}
