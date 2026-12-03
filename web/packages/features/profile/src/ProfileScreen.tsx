import {
  AppBackButton,
  AppLoadingIndicator,
  GameButton,
  GameText,
  GlassPanel,
  NoiseBg,
  SignOutIcon,
  SupportDialog,
} from '@aispeaking/ui';
import type { ProfileIntent, ProfileUiState } from './ProfileContract.js';
import { AchievementStatsCard } from './components/AchievementStatsCard.js';
import { AvatarPickerDialog } from './components/AvatarPickerDialog.js';
import { EditNickNameDialog } from './components/EditNickNameDialog.js';
import { GuestBannerCard } from './components/GuestBannerCard.js';
import { LevelPickerBottomSheet } from './components/LevelPickerBottomSheet.js';
import { PlacementTestCard } from './components/PlacementTestCard.js';
import { PlacementTestIntroDialog } from './components/PlacementTestIntroDialog.js';
import { ProfileHeaderCard } from './components/ProfileHeaderCard.js';
import { SignOutConfirmDialog } from './components/SignOutConfirmDialog.js';
import { StoryVideoCard } from './components/StoryVideoCard.js';
import { SubscriptionCard } from './components/SubscriptionCard.js';
import { SupportCard } from './components/SupportCard.js';
import { ThemeSelectionCard } from './components/ThemeSelectionCard.js';
import './ProfileScreen.css';

export interface ProfileScreenProps {
  readonly uiState: ProfileUiState;
  readonly onIntent: (intent: ProfileIntent) => void;
}

/** Apple-style destructive sign-out button (authenticated users only). */
function AppleSignOutButton({ onClick }: { readonly onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="ai-pressable ai-pressable-hover"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        width: '100%',
        height: '52px',
        marginTop: '4px',
        borderRadius: '18px',
        background: 'color-mix(in srgb, var(--game-coral) 13%, transparent)',
        border: '1px solid color-mix(in srgb, var(--game-coral) 32%, transparent)',
        color: 'var(--game-coral)',
        cursor: 'pointer',
      }}
    >
      <SignOutIcon style={{ width: '18px', height: '18px' }} />
      <GameText size={14} bold color="var(--game-coral)">
        خروج از حساب کاربری
      </GameText>
    </button>
  );
}

export function ProfileScreen({ uiState, onIntent }: ProfileScreenProps) {
  const { user } = uiState;

  return (
    <main dir="rtl" className="profile-root">
      <NoiseBg />
      <header className="profile-topbar">
        <div className="profile-topbar-inner">
          <div className="profile-topbar-start">
            <AppBackButton onClick={() => onIntent({ type: 'BACK_CLICKED' })} />
          </div>
          <div className="profile-topbar-title">
            <GameText size={18} bold align="center">
              پروفایل کاربری
            </GameText>
          </div>
          <div className="profile-topbar-end">
            <div style={{ width: '38px', height: '38px' }} aria-hidden="true" />
          </div>
        </div>
      </header>

      {uiState.isLoading && user === null ? (
        <div className="profile-center-state">
          <AppLoadingIndicator size={38} color="var(--game-blue)" />
          <GameText size={13} color="var(--game-text-secondary)" align="center">
            در حال دریافت اطلاعات کاربر…
          </GameText>
        </div>
      ) : user !== null ? (
        <div className="profile-body">
          <ProfileHeaderCard
            profile={user}
            onAvatarClick={() => onIntent({ type: 'AVATAR_PICKER_OPENED' })}
            onEditNameClick={() => onIntent({ type: 'EDIT_NAME_OPENED' })}
          />

          {user.isGuest ? (
            <GuestBannerCard onLoginClick={() => onIntent({ type: 'LOGIN_CLICKED' })} />
          ) : null}

          <SubscriptionCard
            subscription={user.subscription}
            onUpgradeClick={() => onIntent({ type: 'UPGRADE_CLICKED' })}
          />

          <AchievementStatsCard
            profile={user}
            onLevelClick={() => onIntent({ type: 'LEVEL_PICKER_OPENED' })}
          />

          <PlacementTestCard
            profile={user}
            onClick={() => onIntent({ type: 'PLACEMENT_CARD_CLICKED' })}
          />

          <ThemeSelectionCard
            currentThemeMode={uiState.themeMode}
            onThemeSelected={(mode) => onIntent({ type: 'THEME_SELECTED', mode })}
          />

          <StoryVideoCard onPlay={() => onIntent({ type: 'STORY_VIDEO_CLICKED' })} />

          <SupportCard onClick={() => onIntent({ type: 'SUPPORT_CLICKED' })} />

          {!user.isGuest ? (
            <AppleSignOutButton onClick={() => onIntent({ type: 'SIGN_OUT_CLICKED' })} />
          ) : null}
        </div>
      ) : uiState.errorMessage !== null ? (
        <div className="profile-center-state">
          <GameText size={14} lineHeight={22} color="var(--game-text-secondary)" align="center">
            {uiState.errorMessage}
          </GameText>
          <GameButton
            text="تلاش دوباره"
            onClick={() => onIntent({ type: 'REFRESH' })}
            style={{ width: '200px' }}
          />
          <GameButton
            text="ارتباط با پشتیبانی"
            variant="glass"
            onClick={() => onIntent({ type: 'SUPPORT_CLICKED' })}
            style={{ width: '200px' }}
          />
        </div>
      ) : null}

      <AvatarPickerDialog
        visible={uiState.showAvatarPicker}
        currentAvatar={user?.avatar ?? 'avatar_g1'}
        onAvatarSelected={(avatarKey) => onIntent({ type: 'AVATAR_SELECTED', avatarKey })}
        onDismiss={() => onIntent({ type: 'DISMISS_DIALOGS' })}
      />

      <EditNickNameDialog
        visible={uiState.showEditNameDialog}
        currentNickName={user?.nickName ?? ''}
        errorMessage={uiState.editNameError}
        onTextChanged={() => onIntent({ type: 'EDIT_NAME_CLEARED' })}
        onSave={(nickName) => onIntent({ type: 'SAVE_NICKNAME', nickName })}
        onDismiss={() => onIntent({ type: 'DISMISS_DIALOGS' })}
      />

      <LevelPickerBottomSheet
        visible={uiState.showLevelPicker}
        currentLevel={user?.languageLevel ?? null}
        onLevelSelected={(level) => onIntent({ type: 'SELECT_LEVEL', level })}
        onDismiss={() => onIntent({ type: 'DISMISS_DIALOGS' })}
      />

      <PlacementTestIntroDialog
        visible={uiState.showPlacementIntroDialog}
        onStart={() => onIntent({ type: 'PLACEMENT_CONFIRM' })}
        onDismiss={() => onIntent({ type: 'DISMISS_DIALOGS' })}
      />

      <SignOutConfirmDialog
        visible={uiState.showSignOutDialog}
        onConfirm={() => onIntent({ type: 'SIGN_OUT_CONFIRMED' })}
        onDismiss={() => onIntent({ type: 'DISMISS_DIALOGS' })}
      />

      <SupportDialog
        visible={uiState.showSupportDialog}
        onDismiss={() => onIntent({ type: 'DISMISS_DIALOGS' })}
      />

      {uiState.errorMessage !== null && user !== null ? (
        <div
          role="status"
          aria-live="polite"
          className="profile-toast"
          onClick={() => onIntent({ type: 'DISMISS_ERROR' })}
        >
          <GlassPanel
            variant="solid"
            borderRadius={18}
            borderColor="color-mix(in srgb, var(--game-coral) 60%, transparent)"
            style={{ padding: '12px 16px' }}
          >
            <GameText size={13} lineHeight={20} color="var(--game-coral)">
              {uiState.errorMessage}
            </GameText>
          </GlassPanel>
        </div>
      ) : null}
    </main>
  );
}
