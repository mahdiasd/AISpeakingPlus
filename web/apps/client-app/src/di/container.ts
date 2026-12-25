import {
  AnnouncementApi,
  AnnouncementRepositoryImpl,
  AuthApi,
  AuthRepositoryImpl,
  BrowserStorageAdapter,
  ChatApi,
  ChatRepositoryImpl,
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
  NotificationApi,
  NotificationRepositoryImpl,
  OnDeviceSttClient,
  PlacementApi,
  PlacementTestRepositoryImpl,
  StageApi,
  StageProgressRepositoryImpl,
  StageRepositoryImpl,
  SttRepositoryImpl,
  StorageKeys,
  SubscriptionApi,
  SubscriptionRepositoryImpl,
  ThemeRepositoryImpl,
  TtsApi,
  TtsRepositoryImpl,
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
  GetPlacementQuestionsUseCase,
  GetStageDetailUseCase,
  GetStagesPageUseCase,
  GetSttEngineUseCase,
  GetSubscriptionPlansUseCase,
  GetThemeModeUseCase,
  GetTtsVoicesUseCase,
  GetUserProfileUseCase,
  HasSeenIntroVideoUseCase,
  LogoutUseCase,
  LookupDictionaryUseCase,
  RegisterPushTokenUseCase,
  RequestStageHintUseCase,
  ReviewLeitnerCardUseCase,
  SaveLocalGuestProgressUseCase,
  SaveSttEngineUseCase,
  SendOtpUseCase,
  SendStageChatMessageStreamUseCase,
  SendStageChatMessageUseCase,
  SetHasSeenIntroVideoUseCase,
  SetLeitnerReminderUseCase,
  SetThemeModeUseCase,
  SubmitPlacementTestUseCase,
  SubmitStageEvaluationUseCase,
  SuppressAnnouncementUseCase,
  SyncGuestProgressUseCase,
  SynthesizeTtsUseCase,
  UpdateUserProfileUseCase,
  ValidatePromoCodeUseCase,
  VerifyMarketPurchaseUseCase,
  VerifyOtpUseCase,
  type AuthRepository,
  type BillingGateway,
  type ChatRepository,
  type DictionaryRepository,
  type GuideRepository,
  type LeaderboardRepository,
  type LeitnerRepository,
  type PlacementTestRepository,
  type StageProgressRepository,
  type StageRepository,
  type SttRepository,
  type SubscriptionRepository,
  type ThemeRepository,
  type TtsRepository,
  type UserProfileRepository,
} from '@aispeaking/domain';
import { SESSION_EXPIRED_EVENT, createUnauthorizedHandler } from '../auth/sessionExpiry.js';
import { getApiBaseUrl, getDistributionChannel, resolveServerUrl } from '../config/distribution.js';
import { CapacitorMarketBillingGateway } from '../billing/CapacitorMarketBillingGateway.js';
import { DirectWebBillingGateway } from '../billing/DirectWebBillingGateway.js';
import { recordError } from '../telemetry/telemetry.js';

export interface AppContainer {
  readonly authRepository: AuthRepository;
  readonly stageRepository: StageRepository;
  readonly stageProgressRepository: StageProgressRepository;
  readonly subscriptionRepository: SubscriptionRepository;
  readonly userProfileRepository: UserProfileRepository;
  readonly themeRepository: ThemeRepository;
  readonly leaderboardRepository: LeaderboardRepository;
  readonly leitnerRepository: LeitnerRepository;
  readonly placementTestRepository: PlacementTestRepository;
  readonly dictionaryRepository: DictionaryRepository;
  readonly chatRepository: ChatRepository;
  readonly sttRepository: SttRepository;
  readonly ttsRepository: TtsRepository;
  readonly guideRepository: GuideRepository;
  readonly getAppConfigUseCase: GetAppConfigUseCase;
  readonly checkAuthStatusUseCase: CheckAuthStatusUseCase;
  readonly hasSeenIntroVideoUseCase: HasSeenIntroVideoUseCase;
  readonly setHasSeenIntroVideoUseCase: SetHasSeenIntroVideoUseCase;
  readonly sendOtpUseCase: SendOtpUseCase;
  readonly verifyOtpUseCase: VerifyOtpUseCase;
  readonly logoutUseCase: LogoutUseCase;
  readonly syncGuestProgressUseCase: SyncGuestProgressUseCase;
  readonly saveLocalGuestProgressUseCase: SaveLocalGuestProgressUseCase;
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
  readonly verifyMarketPurchaseUseCase: VerifyMarketPurchaseUseCase;
  readonly billingGateway: BillingGateway;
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
  readonly getPlacementQuestionsUseCase: GetPlacementQuestionsUseCase;
  readonly submitPlacementTestUseCase: SubmitPlacementTestUseCase;
  readonly sendStageChatMessageStreamUseCase: SendStageChatMessageStreamUseCase;
  readonly sendStageChatMessageUseCase: SendStageChatMessageUseCase;
  readonly requestStageHintUseCase: RequestStageHintUseCase;
  readonly submitStageEvaluationUseCase: SubmitStageEvaluationUseCase;
  readonly getSttEngineUseCase: GetSttEngineUseCase;
  readonly saveSttEngineUseCase: SaveSttEngineUseCase;
  readonly getTtsVoicesUseCase: GetTtsVoicesUseCase;
  readonly synthesizeTtsUseCase: SynthesizeTtsUseCase;
  readonly getUserProfileUseCase: GetUserProfileUseCase;
  readonly updateUserProfileUseCase: UpdateUserProfileUseCase;
  readonly getThemeModeUseCase: GetThemeModeUseCase;
  readonly setThemeModeUseCase: SetThemeModeUseCase;
  readonly registerPushTokenUseCase: RegisterPushTokenUseCase;
}

export function createAppContainer(): AppContainer {
  const storage = new BrowserStorageAdapter();

  // Clears the rejected session and tells the UI (once), so a registered user is sent to login
  // with a message instead of silently turning into a guest.
  const handleUnauthorized = createUnauthorizedHandler(storage, () => {
    window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
  });
  const apiBaseUrl = getApiBaseUrl();
  const httpClient = new HttpClient({
    baseUrl: apiBaseUrl,
    getToken: () => storage.getItem(StorageKeys.TOKEN),
    onUnauthorized: handleUnauthorized,
    onServerError: (status, path) => {
      recordError(new Error(`HTTP ${status} ${path}`), {
        source: 'api_5xx',
        fatal: false,
      });
    },
  });

  const configApi = new ConfigApi(httpClient);
  const announcementApi = new AnnouncementApi(httpClient);
  const authApi = new AuthApi(httpClient);
  const stageApi = new StageApi(httpClient);
  const subscriptionApi = new SubscriptionApi(httpClient);
  const leaderboardApi = new LeaderboardApi(httpClient);
  const leitnerApi = new LeitnerApi(httpClient);
  const notificationApi = new NotificationApi(httpClient);
  const placementApi = new PlacementApi(httpClient);
  const dictionaryApi = new DictionaryApi(httpClient);
  const userProfileApi = new UserProfileApi(httpClient);
  const getToken = () => storage.getItem(StorageKeys.TOKEN);
  const chatApi = new ChatApi(httpClient, { getToken, onUnauthorized: handleUnauthorized });
  const ttsApi = new TtsApi(httpClient);

  const configRepository = new ConfigRepositoryImpl(configApi, apiBaseUrl);
  const announcementRepository = new AnnouncementRepositoryImpl(
    announcementApi,
    storage,
    Date.now,
    apiBaseUrl,
  );
  const authRepository = new AuthRepositoryImpl(authApi, storage);
  const stageRepository = new StageRepositoryImpl(stageApi, storage, apiBaseUrl);
  const stageProgressRepository = new StageProgressRepositoryImpl(stageApi, storage);
  const subscriptionRepository = new SubscriptionRepositoryImpl(subscriptionApi);
  const leaderboardRepository = new LeaderboardRepositoryImpl(leaderboardApi, apiBaseUrl);
  const leitnerRepository = new LeitnerRepositoryImpl(leitnerApi, apiBaseUrl);
  const notificationRepository = new NotificationRepositoryImpl(notificationApi);
  const placementTestRepository = new PlacementTestRepositoryImpl(placementApi);
  const dictionaryRepository = new DictionaryRepositoryImpl(dictionaryApi, apiBaseUrl);
  const chatRepository = new ChatRepositoryImpl(chatApi);
  const sttRepository = new SttRepositoryImpl(
    storage,
    new OnDeviceSttClient(resolveServerUrl('/models/stt')),
  );
  const ttsRepository = new TtsRepositoryImpl(
    ttsApi,
    () => apiBaseUrl || (typeof window !== 'undefined' ? window.location.origin : ''),
  );
  const guideRepository = new GuideRepositoryImpl(storage);
  const userProfileRepository = new UserProfileRepositoryImpl(userProfileApi, storage);
  const themeRepository = new ThemeRepositoryImpl(storage);

  const createDirectCheckoutUseCase = new CreateDirectCheckoutUseCase(subscriptionRepository);
  const verifyMarketPurchaseUseCase = new VerifyMarketPurchaseUseCase(subscriptionRepository);
  const channel = getDistributionChannel();
  const billingGateway: BillingGateway =
    channel === 'cafebazaar'
      ? new CapacitorMarketBillingGateway('CAFE_BAZAAR', verifyMarketPurchaseUseCase)
      : channel === 'myket'
        ? new CapacitorMarketBillingGateway('MYKET', verifyMarketPurchaseUseCase)
        : new DirectWebBillingGateway(createDirectCheckoutUseCase);

  return {
    authRepository,
    stageRepository,
    stageProgressRepository,
    subscriptionRepository,
    userProfileRepository,
    themeRepository,
    leaderboardRepository,
    leitnerRepository,
    placementTestRepository,
    dictionaryRepository,
    chatRepository,
    sttRepository,
    ttsRepository,
    guideRepository,
    getAppConfigUseCase: new GetAppConfigUseCase(configRepository),
    checkAuthStatusUseCase: new CheckAuthStatusUseCase(authRepository),
    hasSeenIntroVideoUseCase: new HasSeenIntroVideoUseCase(authRepository),
    setHasSeenIntroVideoUseCase: new SetHasSeenIntroVideoUseCase(authRepository),
    sendOtpUseCase: new SendOtpUseCase(authRepository),
    verifyOtpUseCase: new VerifyOtpUseCase(authRepository),
    logoutUseCase: new LogoutUseCase(authRepository),
    syncGuestProgressUseCase: new SyncGuestProgressUseCase(stageProgressRepository),
    saveLocalGuestProgressUseCase: new SaveLocalGuestProgressUseCase(stageRepository),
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
    createDirectCheckoutUseCase,
    verifyMarketPurchaseUseCase,
    billingGateway,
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
    getPlacementQuestionsUseCase: new GetPlacementQuestionsUseCase(placementTestRepository),
    submitPlacementTestUseCase: new SubmitPlacementTestUseCase(placementTestRepository),
    sendStageChatMessageStreamUseCase: new SendStageChatMessageStreamUseCase(chatRepository),
    sendStageChatMessageUseCase: new SendStageChatMessageUseCase(chatRepository),
    requestStageHintUseCase: new RequestStageHintUseCase(chatRepository),
    submitStageEvaluationUseCase: new SubmitStageEvaluationUseCase(chatRepository),
    getSttEngineUseCase: new GetSttEngineUseCase(sttRepository),
    saveSttEngineUseCase: new SaveSttEngineUseCase(sttRepository),
    getTtsVoicesUseCase: new GetTtsVoicesUseCase(ttsRepository),
    synthesizeTtsUseCase: new SynthesizeTtsUseCase(ttsRepository),
    getUserProfileUseCase: new GetUserProfileUseCase(userProfileRepository),
    updateUserProfileUseCase: new UpdateUserProfileUseCase(userProfileRepository),
    getThemeModeUseCase: new GetThemeModeUseCase(themeRepository),
    setThemeModeUseCase: new SetThemeModeUseCase(themeRepository, (mode) =>
      notifyThemeChange(mode),
    ),
    registerPushTokenUseCase: new RegisterPushTokenUseCase(notificationRepository),
  };
}

export const appContainer = createAppContainer();
