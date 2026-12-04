export type { AppError, NetworkErrorKind } from './models/error.js';
export { createAppError } from './models/error.js';

export type { DataResult } from './models/dataResult.js';
export { errResult, okResult } from './models/dataResult.js';

export type { AuthStatus, User } from './models/user.js';
export type {
  AppConfig,
  AppUpdateConfig,
  ConfigRequest,
  WelcomeMessage,
} from './models/config.js';
export type {
  Announcement,
  AnnouncementAction,
  AnnouncementType,
} from './models/announcement.js';
export type {
  AccessTier,
  HomeStagesWindow,
  LocalGuestProgress,
  Stage,
  StageCatalogPage,
  StageLockStatus,
  StageProgress,
} from './models/stage.js';
export type { SubscriptionStatus } from './models/subscription.js';
export type {
  DirectCheckoutResult,
  PaymentResultParams,
  PaymentResultStatus,
  SubscriptionPlan,
  ValidatePromoResult,
} from './models/subscription.js';
export {
  calculateDiscountedPrice,
  calculateMonthlyEquivalent,
  DEFAULT_SELECTED_PLAN_ID,
  DEFAULT_SUBSCRIPTION_PLANS,
  formatTomansFa,
  isPlanCurrentlyActive,
  PLAN_ACCENT_EMERALD,
  PLAN_ACCENT_PEACH,
  PLAN_ACCENT_SKY,
  resolveActivePlanTitle,
  resolveDiscountPercent,
  resolveMarketLabel,
  resolvePaymentErrorMessage,
  resolvePaymentResultStatus,
  resolvePlanAccentColor,
  resolvePlanSubtitle,
  SUBSCRIPTION_PLAN_FEATURES,
} from './models/subscription.js';
export type {
  DetailedUserProfile,
  SubscriptionSummary,
  ThemeMode,
  UpdateProfileInput,
} from './models/userProfile.js';
export {
  NICKNAME_MAX_LENGTH,
  NICKNAME_MIN_LENGTH,
  NICKNAME_VALIDATION_MESSAGE,
  resolveProfileDisplayName,
} from './models/userProfile.js';
export type {
  JourneyLeaderboard,
  LeaderboardEntry,
} from './models/leaderboard.js';
export type { LeitnerDueSummary, LeitnerStats } from './models/leitner.js';
export type {
  DictionaryEntry,
  DictionaryValidationResult,
} from './models/dictionary.js';
export {
  DICTIONARY_QUERY_MAX_LENGTH,
  DICTIONARY_QUERY_MAX_WORDS,
  validateDictionaryQuery,
} from './models/dictionary.js';
export type {
  AddLeitnerCardInput,
  LeitnerBox,
  LeitnerCard,
  LeitnerCardsQuery,
  LeitnerReminder,
  SetLeitnerReminderInput,
} from './models/leitner.js';
export {
  formatLeitnerTime,
  isLeitnerCardDue,
  LEITNER_BOX_INTERVALS,
  LEITNER_BOX_MAX,
  LEITNER_BOX_MIN,
  parseLeitnerTime,
  resolveLeitnerBox,
} from './models/leitner.js';

export type { AuthRepository } from './repositories/authRepository.js';
export type { ConfigRepository } from './repositories/configRepository.js';
export type { AnnouncementRepository } from './repositories/announcementRepository.js';
export type { StageRepository } from './repositories/stageRepository.js';
export type {
  StageProgressRepository,
  StageProgressSummary,
} from './repositories/stageProgressRepository.js';
export type { SubscriptionRepository } from './repositories/subscriptionRepository.js';
export type { LeaderboardRepository } from './repositories/leaderboardRepository.js';
export type { LeitnerRepository } from './repositories/leitnerRepository.js';
export type { DictionaryRepository } from './repositories/dictionaryRepository.js';
export type { GuideRepository } from './repositories/guideRepository.js';
export type { UserProfileRepository } from './repositories/userProfileRepository.js';
export type { ThemeRepository } from './repositories/themeRepository.js';

export {
  CheckAuthStatusUseCase,
  HasSeenIntroVideoUseCase,
  LogoutUseCase,
  SendOtpUseCase,
  SetHasSeenIntroVideoUseCase,
  VerifyOtpUseCase,
} from './usecases/authUseCases.js';
export { GetAppConfigUseCase } from './usecases/configUseCases.js';
export {
  GetActiveAnnouncementUseCase,
  SuppressAnnouncementUseCase,
} from './usecases/announcementUseCases.js';
export {
  GetHomeStagesUseCase,
  GetStageDetailUseCase,
  GetStagesPageUseCase,
  SyncGuestProgressUseCase,
} from './usecases/stageUseCases.js';
export {
  CheckSubscriptionStatusUseCase,
  CreateDirectCheckoutUseCase,
  GetCurrentAccessTierUseCase,
  GetSubscriptionPlansUseCase,
  ValidatePromoCodeUseCase,
} from './usecases/subscriptionUseCases.js';
export { GetJourneyLeaderboardUseCase } from './usecases/leaderboardUseCases.js';
export {
  AddLeitnerCardUseCase,
  DeleteLeitnerCardUseCase,
  GetDueCardsCountUseCase,
  GetLeitnerCardsUseCase,
  GetLeitnerReminderUseCase,
  GetLeitnerStatsUseCase,
  isLatinLeitnerWord,
  LEITNER_MEANING_VALIDATION_MESSAGE,
  LEITNER_WORD_MAX_LENGTH,
  LEITNER_WORD_VALIDATION_MESSAGE,
  ReviewLeitnerCardUseCase,
  SetLeitnerReminderUseCase,
} from './usecases/leitnerUseCases.js';
export { LookupDictionaryUseCase } from './usecases/dictionaryUseCases.js';
export {
  GetThemeModeUseCase,
  GetUserProfileUseCase,
  SetThemeModeUseCase,
  UpdateUserProfileUseCase,
  type ThemeApplier,
} from './usecases/profileUseCases.js';

export {
  filterNumericInput,
  isValidIranianMobile,
  normalizeDigits,
} from './utils/phoneUtils.js';
