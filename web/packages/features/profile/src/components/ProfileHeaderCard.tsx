import type { DetailedUserProfile } from '@aispeaking/domain/models/userProfile';
import { resolveProfileDisplayName } from '@aispeaking/domain/models/userProfile';
import { EditIcon, GameAvatar, GameText, resolveProfileAvatarUrl, toFaDigits } from '@aispeaking/ui';
import { ProfileCard } from './ProfileCard.js';

export interface ProfileHeaderCardProps {
  readonly profile: DetailedUserProfile;
  readonly onAvatarClick: () => void;
  readonly onEditNameClick: () => void;
}

/** Keeps embedded LTR tokens (CEFR codes, phone numbers) isolated inside RTL Persian copy. */
const ltrIsolateStyle = { unicodeBidi: 'isolate', direction: 'ltr' } as const;

export function ProfileHeaderCard({ profile, onAvatarClick, onEditNameClick }: ProfileHeaderCardProps) {
  const displayName = resolveProfileDisplayName(profile);
  const hasPhone = !profile.isGuest && profile.phoneNumber.trim().length > 0;
  const hasLevel = profile.languageLevel.trim().length > 0;

  return (
    <ProfileCard tone="azure" row>
      <button
        type="button"
        aria-label="ویرایش تصویر پروفایل"
        onClick={onAvatarClick}
        className="profile-focusable pf-avatar-btn pf-pressable"
      >
        <GameAvatar
          name={displayName}
          imageUrl={resolveProfileAvatarUrl(profile.avatar)}
          size={64}
          ringColor="var(--pf-azure-border)"
        />
        <span aria-hidden="true" className="pf-avatar-badge">
          <EditIcon style={{ width: '12px', height: '12px' }} />
        </span>
      </button>

      <div className="pf-stack" style={{ flex: 1, gap: '8px' }}>
        <div className="pf-row-between">
          <GameText size={18} bold maxLines={1}>
            {displayName}
          </GameText>
          <button
            type="button"
            aria-label="ویرایش نام"
            onClick={onEditNameClick}
            className="pf-icon-btn pf-pressable"
          >
            <EditIcon style={{ width: '14px', height: '14px' }} aria-hidden="true" />
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
          {hasPhone ? (
            <span className="pf-chip" dir="ltr" style={ltrIsolateStyle}>
              {toFaDigits(profile.phoneNumber)}
            </span>
          ) : (
            <span className="pf-chip" style={{ color: 'var(--pf-amber-text)', borderColor: 'var(--pf-amber-border)' }}>
              حالت مهمان
            </span>
          )}
          {hasLevel ? (
            <span className="pf-chip pf-chip--azure">
              {'سطح '}
              <span dir="ltr" style={ltrIsolateStyle}>
                {profile.languageLevel}
              </span>
            </span>
          ) : null}
        </div>
      </div>
    </ProfileCard>
  );
}
