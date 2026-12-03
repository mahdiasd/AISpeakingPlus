import type { DetailedUserProfile } from '@aispeaking/domain/models/userProfile';
import { resolveProfileDisplayName } from '@aispeaking/domain/models/userProfile';
import { EditIcon, GameText, GlassPanel, resolveProfileAvatarUrl, toFaDigits } from '@aispeaking/ui';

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
  background: 'transparent',
  cursor: 'pointer',
  flexShrink: 0,
};

const iconButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '30px',
  height: '30px',
  borderRadius: '50%',
  background: 'var(--game-panel-raised)',
  border: '1px solid var(--game-stroke)',
  color: 'var(--game-text-secondary)',
  cursor: 'pointer',
  padding: 0,
  flexShrink: 0,
};

const pillBase = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '5px',
  padding: '4px 8px',
  borderRadius: '8px',
  fontSize: '11px',
  lineHeight: '16px',
} as const;

export function ProfileHeaderCard({ profile, onAvatarClick, onEditNameClick }: ProfileHeaderCardProps) {
  return (
    <GlassPanel variant="solid" borderRadius={26} style={{ padding: '18px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <GameText size={19} bold maxLines={1}>
              {resolveProfileDisplayName(profile)}
            </GameText>
            <button
              type="button"
              aria-label="ویرایش نام"
              onClick={onEditNameClick}
              style={iconButtonStyle}
              className="ai-pressable ai-pressable-hover"
            >
              <EditIcon style={{ width: '14px', height: '14px' }} />
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            {!profile.isGuest && profile.phoneNumber.trim().length > 0 ? (
              <span
                style={{
                  ...pillBase,
                  background: 'var(--game-panel-raised)',
                  border: '1px solid var(--game-stroke)',
                  color: 'var(--game-text-secondary)',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'var(--game-blue)' }}
                />
                <GameText size={11} color="var(--game-text-secondary)" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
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
                <span
                  aria-hidden="true"
                  style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'var(--game-gold)' }}
                />
                <GameText size={11} bold color="var(--game-gold)">
                  حالت مهمان
                </GameText>
              </span>
            )}

            {profile.languageLevel.trim().length > 0 ? (
              <span
                style={{
                  ...pillBase,
                  minWidth: '56px',
                  justifyContent: 'center',
                  background: 'color-mix(in srgb, var(--game-violet) 15%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--game-violet) 35%, transparent)',
                }}
              >
                <GameText size={11} bold color="var(--game-violet)">
                  {`سطح ${profile.languageLevel}`}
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
          className="ai-pressable ai-pressable-hover"
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '76px',
              height: '76px',
              borderRadius: '50%',
              overflow: 'hidden',
              background: 'var(--game-panel-raised)',
              border: '2px solid var(--game-stroke-strong)',
            }}
          >
            <img
              src={resolveProfileAvatarUrl(profile.avatar)}
              alt="تصویر کاربر"
              style={{ width: '72px', height: '72px', objectFit: 'cover', display: 'block' }}
            />
          </span>
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              insetBlockEnd: '0px',
              insetInlineStart: '0px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '26px',
              height: '26px',
              borderRadius: '50%',
              background: 'linear-gradient(180deg, var(--game-blue) 0%, var(--game-blue-deep) 100%)',
              border: '2px solid var(--game-panel-solid)',
            }}
          />
        </button>
      </div>
    </GlassPanel>
  );
}
