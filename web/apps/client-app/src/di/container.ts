import {
  AnnouncementApi,
  AnnouncementRepositoryImpl,
  AuthApi,
  AuthRepositoryImpl,
  BrowserStorageAdapter,
  ConfigApi,
  ConfigRepositoryImpl,
  DictionaryApi,
  DictionaryRepositoryImpl,
  GuideRepositoryImpl,
  HttpClient,
  LeaderboardApi,
  LeaderboardRepositoryImpl,
  LeitnerApi,
  LeitnerRepositoryImpl,
  StageApi,
  StageProgressRepositoryImpl,
  StageRepositoryImpl,
  StorageKeys,
  SubscriptionApi,
  SubscriptionRepositoryImpl,
  ThemeRepositoryImpl,
  UserProfileApi,
  UserProfileRepositoryImpl,
} from '@aispeaking/api';
import { notifyThemeChange } from '../theme/useThemeMode.js';
import {
  CheckAuthStatusUseCase,
  CheckSubscriptionStatusUseCase,
  CreateDirectCheckoutUseCase,
  AddLeitnerCardUseCase,
  DeleteLeitnerCardUseCase,
  GetActiveAnnouncementUseCase,
  GetAppConfigUseCase,
  GetCurrentAccessTierUseCase,
  GetDueCardsCountUseCase,
  GetHomeStagesUseCase,
  GetJourneyLeaderboardUseCase,
  GetLeitnerCardsUseCase,
  GetLeitnerReminderUseCase,
  GetLeitnerStatsUseCase,
  GetStageDetailUseCase,
  GetStagesPageUseCase,
  GetSubscriptionPlansUseCase,
  GetThemeModeUseCase,
  GetUserProfileUseCase,
  HasSeenIntroVideoUseCase,
  LogoutUseCase,
  LookupDictionaryUseCase,
  ReviewLeitnerCardUseCase,
  SendOtpUseCase,
  SetHasSeenIntroVideoUseCase,
  SetLeitnerReminderUseCase,
  SetThemeModeUseCase,
  SuppressAnnouncementUseCase,
  SyncGuestProgressUseCase,
  UpdateUserProfileUseCase,
  ValidatePromoCodeUseCase,
  VerifyOtpUseCase,
  type AuthRepository,
  type DictionaryRepository,
  type GuideRepository,
  type LeaderboardRepository,
  type LeitnerRepository,
  type StageProgressRepository,
  type StageRepository,
  type SubscriptionRepository,
  type ThemeRepository,
  type UserProfileRepository,
} from '@aispeaking/domain';

export interface AppContainer {
  readonly authRepository: AuthRepository;
  readonly stageRepository: StageRepository;
  readonly stageProgressRepository: StageProgressRepository;
  readonly subscriptionRepository: SubscriptionRepository;
  readonly userProfileRepository: UserProfileRepository;
  readonly themeRepository: ThemeRepository;
  readonly leaderboardRepository: LeaderboardRepository;
  readonly leitnerRepository: LeitnerRepository;
  readonly dictionaryRepository: DictionaryRepository;
  readonly guideRepository: GuideRepository;
  readonly getAppConfigUseCase: GetAppConfigUseCase;
  readonly checkAuthStatusUseCase: CheckAuthStatusUseCase;
  readonly hasSeenIntroVideoUseCase: HasSeenIntroVideoUseCase;
  readonly setHasSeenIntroVideoUseCase: SetHasSeenIntroVideoUseCase;
  readonly sendOtpUseCase: SendOtpUseCase;
  readonly verifyOtpUseCase: VerifyOtpUseCase;
  readonly logoutUseCase: LogoutUseCase;
  readonly syncGuestProgressUseCase: SyncGuestProgressUseCase;
  readonly getActiveAnnouncementUseCase: GetActiveAnnouncementUseCase;
  readonly suppressAnnouncementUseCase: SuppressAnnouncementUseCase;
  readonly getHomeStagesUseCase: GetHomeStagesUseCase;
  readonly getStagesPageUseCase: GetStagesPageUseCase;
  readonly getStageDetailUseCase: GetStageDetailUseCase;
  readonly getCurrentAccessTierUseCase: GetCurrentAccessTierUseCase;
  readonly checkSubscriptionStatusUseCase: CheckSubscriptionStatusUseCase;
  readonly getSubscriptionPlansUseCase: GetSubscriptionPlansUseCase;
  readonly validatePromoCodeUseCase: ValidatePromoCodeUseCase;
  readonly createDirectCheckoutUseCase: CreateDirectCheckoutUseCase;
  readonly getJourneyLeaderboardUseCase: GetJourneyLeaderboardUseCase;
  readonly getDueCardsCountUseCase: GetDueCardsCountUseCase;
  readonly getLeitnerStatsUseCase: GetLeitnerStatsUseCase;
  readonly getLeitnerCardsUseCase: GetLeitnerCardsUseCase;
  readonly lookupDictionaryUseCase: LookupDictionaryUseCase;
  readonly addLeitnerCardUseCase: AddLeitnerCardUseCase;
  readonly deleteLeitnerCardUseCase: DeleteLeitnerCardUseCase;
  readonly reviewLeitnerCardUseCase: ReviewLeitnerCardUseCase;
  readonly getLeitnerReminderUseCase: GetLeitnerReminderUseCase;
  readonly setLeitnerReminderUseCase: SetLeitnerReminderUseCase;
  readonly getUserProfileUseCase: GetUserProfileUseCase;
  readonly updateUserProfileUseCase: UpdateUserProfileUseCase;
  readonly getThemeModeUseCase: GetThemeModeUseCase;
  readonly setThemeModeUseCase: SetThemeModeUseCase;
}

export function createAppContainer(): AppContainer {
  const storage = new BrowserStorageAdapter();

  const httpClient = new HttpClient({
    baseUrl: '',
    getToken: () => storage.getItem(StorageKeys.TOKEN),
    onUnauthorized: () => {
      storage.removeItem(StorageKeys.TOKEN);
      storage.removeItem(StorageKeys.USER);
    },
  });

  const configApi = new ConfigApi(httpClient);
  const announcementApi = new AnnouncementApi(httpClient);
  const authApi = new AuthApi(httpClient);
  const stageApi = new StageApi(httpClient);
  const subscriptionApi = new SubscriptionApi(httpClient);
  const leaderboardApi = new LeaderboardApi(httpClient);
  const leitnerApi = new LeitnerApi(httpClient);
  const dictionaryApi = new DictionaryApi(httpClient);
  const userProfileApi = new UserProfileApi(httpClient);

  const configRepository = new ConfigRepositoryImpl(configApi);
  const announcementRepository = new AnnouncementRepositoryImpl(announcementApi, storage);
  const authRepository = new AuthRepositoryImpl(authApi, storage);
  const stageRepository = new StageRepositoryImpl(stageApi, storage);
  const stageProgressRepository = new StageProgressRepositoryImpl(stageApi, storage);
  const subscriptionRepository = new SubscriptionRepositoryImpl(subscriptionApi);
  const leaderboardRepository = new LeaderboardRepositoryImpl(leaderboardApi);
  const leitnerRepository = new LeitnerRepositoryImpl(leitnerApi);
  const dictionaryRepository = new DictionaryRepositoryImpl(dictionaryApi);
  const guideRepository = new GuideRepositoryImpl(storage);
  const userProfileRepository = new UserProfileRepositoryImpl(userProfileApi, storage);
  const themeRepository = new ThemeRepositoryImpl(storage);

  return {
    authRepository,
    stageRepository,
    stageProgressRepository,
    subscriptionRepository,
    userProfileRepository,
    themeRepository,
    leaderboardRepository,
    leitnerRepository,
    dictionaryRepository,
    guideRepository,
    getAppConfigUseCase: new GetAppConfigUseCase(configRepository),
    checkAuthStatusUseCase: new CheckAuthStatusUseCase(authRepository),
    hasSeenIntroVideoUseCase: new HasSeenIntroVideoUseCase(authRepository),
    setHasSeenIntroVideoUseCase: new SetHasSeenIntroVideoUseCase(authRepository),
    sendOtpUseCase: new SendOtpUseCase(authRepository),
    verifyOtpUseCase: new VerifyOtpUseCase(authRepository),
    logoutUseCase: new LogoutUseCase(authRepository),
    syncGuestProgressUseCase: new SyncGuestProgressUseCase(stageProgressRepository),
    getActiveAnnouncementUseCase: new GetActiveAnnouncementUseCase(announcementRepository),
    suppressAnnouncementUseCase: new SuppressAnnouncementUseCase(announcementRepository),
    getHomeStagesUseCase: new GetHomeStagesUseCase(stageRepository),
    getStagesPageUseCase: new GetStagesPageUseCase(stageRepository),
    getStageDetailUseCase: new GetStageDetailUseCase(stageRepository),
    getCurrentAccessTierUseCase: new GetCurrentAccessTierUseCase(
      authRepository,
      subscriptionRepository,
    ),
    checkSubscriptionStatusUseCase: new CheckSubscriptionStatusUseCase(subscriptionRepository),
    getSubscriptionPlansUseCase: new GetSubscriptionPlansUseCase(subscriptionRepository),
    validatePromoCodeUseCase: new ValidatePromoCodeUseCase(subscriptionRepository),
    createDirectCheckoutUseCase: new CreateDirectCheckoutUseCase(subscriptionRepository),
    getJourneyLeaderboardUseCase: new GetJourneyLeaderboardUseCase(leaderboardRepository),
    getDueCardsCountUseCase: new GetDueCardsCountUseCase(leitnerRepository),
    getLeitnerStatsUseCase: new GetLeitnerStatsUseCase(leitnerRepository),
    getLeitnerCardsUseCase: new GetLeitnerCardsUseCase(leitnerRepository),
    lookupDictionaryUseCase: new LookupDictionaryUseCase(dictionaryRepository),
    addLeitnerCardUseCase: new AddLeitnerCardUseCase(leitnerRepository),
    deleteLeitnerCardUseCase: new DeleteLeitnerCardUseCase(leitnerRepository),
    reviewLeitnerCardUseCase: new ReviewLeitnerCardUseCase(leitnerRepository),
    getLeitnerReminderUseCase: new GetLeitnerReminderUseCase(leitnerRepository),
    setLeitnerReminderUseCase: new SetLeitnerReminderUseCase(leitnerRepository),
    getUserProfileUseCase: new GetUserProfileUseCase(userProfileRepository),
    updateUserProfileUseCase: new UpdateUserProfileUseCase(userProfileRepository),
    getThemeModeUseCase: new GetThemeModeUseCase(themeRepository),
    setThemeModeUseCase: new SetThemeModeUseCase(themeRepository, (mode) =>
      notifyThemeChange(mode),
    ),
  };
}

export const appContainer = createAppContainer();
