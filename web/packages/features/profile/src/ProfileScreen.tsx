import { useState } from 'react';
import {
  AppBackButton,
  AppLoadingView,
  GameButton,
  GameText,
  GlassPanel,
  NoiseBg,
  ScoringGuideDialog,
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
import { ScoringGuideCard } from './components/ScoringGuideCard.js';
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

/** Destructive sign-out button (authenticated users only). */
function SignOutActionButton({ onClick }: { readonly onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="profile-signout-btn pf-pressable"
    >
      <SignOutIcon style={{ width: '18px', height: '18px' }} aria-hidden="true" />
      <span>خروج از حساب کاربری</span>
    </button>
  );
}

export function ProfileScreen({ uiState, onIntent }: ProfileScreenProps) {
  const { user } = uiState;
  const [showScoringGuide, setShowScoringGuide] = useState(false);

  return (
    <main dir="rtl" className="profile-root">
      <NoiseBg />
      <header className="profile-topbar">
        <div className="profile-topbar-inner">
          <div className="profile-topbar-start">
            <AppBackButton onClick={() => onIntent({ type: 'BACK_CLICKED' })} />
          </div>
          <div className="profile-topbar-title">
            <h1 className="profile-title-pill ai-glass-surface">پروفایل کاربری</h1>
          </div>
          <div className="profile-topbar-end">
            <div style={{ width: '44px', height: '44px' }} aria-hidden="true" />
          </div>
        </div>
      </header>

      {uiState.isLoading && user === null ? (
        <AppLoadingView
          className="profile-center-state"
          live
          text="در حال دریافت اطلاعات کاربر…"
          textSize={13}
          textColor="var(--profile-text-secondary)"
        />
      ) : user !== null ? (
        <div className="profile-body">
          <section className="profile-group" aria-label="هویت و اشتراک">
            <div className="profile-hero-grid">
              <ProfileHeaderCard
                profile={user}
                onAvatarClick={() => onIntent({ type: 'AVATAR_PICKER_OPENED' })}
                onEditNameClick={() => onIntent({ type: 'EDIT_NAME_OPENED' })}
              />

              <SubscriptionCard
                subscription={user.subscription}
                onUpgradeClick={() => onIntent({ type: 'UPGRADE_CLICKED' })}
              />

              {user.isGuest ? (
                <div className="profile-hero-span">
                  <GuestBannerCard onLoginClick={() => onIntent({ type: 'LOGIN_CLICKED' })} />
                </div>
              ) : null}
            </div>
          </section>

          <section className="profile-group" aria-labelledby="profile-progress-heading">
            <h2 id="profile-progress-heading" className="profile-section-heading">
              پیشرفت و سطح زبان
            </h2>
            <AchievementStatsCard
              profile={user}
              onLevelClick={() => onIntent({ type: 'LEVEL_PICKER_OPENED' })}
            />
            <PlacementTestCard
              profile={user}
              onClick={() => onIntent({ type: 'PLACEMENT_CARD_CLICKED' })}
            />
            <ScoringGuideCard onClick={() => setShowScoringGuide(true)} />
          </section>

          <section className="profile-group" aria-labelledby="profile-settings-heading">
            <h2 id="profile-settings-heading" className="profile-section-heading">
              تنظیمات و پشتیبانی
            </h2>
            <ThemeSelectionCard
              currentThemeMode={uiState.themeMode}
              onThemeSelected={(mode) => onIntent({ type: 'THEME_SELECTED', mode })}
            />
            <>
              <StoryVideoCard onPlay={() => onIntent({ type: 'STORY_VIDEO_CLICKED' })} />
              <SupportCard onClick={() => onIntent({ type: 'SUPPORT_CLICKED' })} />
            </>
          </section>

          {!user.isGuest ? (
            <section className="profile-group" aria-label="مدیریت حساب">
              <SignOutActionButton onClick={() => onIntent({ type: 'SIGN_OUT_CLICKED' })} />
            </section>
          ) : null}
        </div>
      ) : uiState.errorMessage !== null ? (
        <div className="profile-center-state" role="alert">
          <GameText size={14} lineHeight={22} color="var(--profile-text-secondary)" align="center">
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

      <ScoringGuideDialog
        visible={showScoringGuide}
        onDismiss={() => setShowScoringGuide(false)}
      />

      {uiState.errorMessage !== null && user !== null ? (
        <button
          type="button"
          role="status"
          aria-live="polite"
          aria-label={`بستن پیام خطا: ${uiState.errorMessage}`}
          className="profile-toast-btn"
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
        </button>
      ) : null}
    </main>
  );
}
