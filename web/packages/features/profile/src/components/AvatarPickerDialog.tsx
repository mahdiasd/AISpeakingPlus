import {
  DoneIcon,
  GameModal,
  GameText,
  PROFILE_AVATARS,
  resolveProfileAvatar,
} from '@aispeaking/ui';

export interface AvatarPickerDialogProps {
  readonly visible: boolean;
  readonly currentAvatar: string;
  readonly onAvatarSelected: (avatarKey: string) => void;
  readonly onDismiss: () => void;
}

export function AvatarPickerDialog({
  visible,
  currentAvatar,
  onAvatarSelected,
  onDismiss,
}: AvatarPickerDialogProps) {
  const selectedKey = resolveProfileAvatar(currentAvatar).key;

  return (
    <GameModal visible={visible} onDismiss={onDismiss} ariaLabel="انتخاب تصویر پروفایل">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '20px' }}>
        <GameText size={18} bold>
          انتخاب تصویر پروفایل
        </GameText>

        <div
          role="listbox"
          aria-label="تصاویر پروفایل"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: '12px',
            maxHeight: '320px',
            overflowY: 'auto',
            padding: '4px',
          }}
        >
          {PROFILE_AVATARS.map((avatar) => {
            const isSelected = avatar.key === selectedKey;
            return (
              <button
                key={avatar.key}
                type="button"
                role="option"
                aria-selected={isSelected}
                aria-label={avatar.key}
                onClick={() => onAvatarSelected(avatar.storageKey)}
                className="ai-pressable ai-pressable-hover"
                style={{
                  position: 'relative',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  aspectRatio: '1 / 1',
                  padding: 0,
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '100%',
                    height: '100%',
                    borderRadius: '50%',
                    overflow: 'hidden',
                    background: isSelected
                      ? 'color-mix(in srgb, var(--game-blue) 22%, transparent)'
                      : 'var(--game-panel)',
                    border: `${isSelected ? 2.5 : 1}px solid ${
                      isSelected ? 'var(--game-blue)' : 'var(--game-stroke)'
                    }`,
                  }}
                >
                  <img
                    src={avatar.url}
                    alt={avatar.key}
                    loading="lazy"
                    decoding="async"
                    style={{ width: '86%', height: '86%', objectFit: 'cover', borderRadius: '50%' }}
                  />
                </span>
                {isSelected ? (
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      insetBlockEnd: '0px',
                      insetInlineEnd: '0px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      background: 'var(--game-blue)',
                      color: '#FFFFFF',
                    }}
                  >
                    <DoneIcon style={{ width: '12px', height: '12px' }} />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </GameModal>
  );
}
