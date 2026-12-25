import { useCallback, useEffect, useRef, useState } from 'react';
import type { AnnouncementAction } from '@aispeaking/domain/models/announcement';
import type { User } from '@aispeaking/domain/models/user';
import type {
  GetActiveAnnouncementUseCase,
  SuppressAnnouncementUseCase,
} from '@aispeaking/domain/usecases/announcementUseCases';
import type {
  CheckAuthStatusUseCase,
  HasSeenIntroVideoUseCase,
} from '@aispeaking/domain/usecases/authUseCases';
import type { GetAppConfigUseCase } from '@aispeaking/domain/usecases/configUseCases';
import {
  INITIAL_SPLASH_UI_STATE,
  type SplashEffect,
  type SplashIntent,
  type SplashUiState,
} from './splashContract.js';

export interface SplashDependencies {
  readonly getAppConfigUseCase: GetAppConfigUseCase;
  readonly checkAuthStatusUseCase: CheckAuthStatusUseCase;
  readonly hasSeenIntroVideoUseCase: HasSeenIntroVideoUseCase;
  readonly getActiveAnnouncementUseCase: GetActiveAnnouncementUseCase;
  readonly suppressAnnouncementUseCase: SuppressAnnouncementUseCase;
  readonly splashDelayMs?: number;
  readonly appVersionCode?: number;
  readonly marketStoreUrl?: string;
  readonly onEffect: (effect: SplashEffect) => void;
  readonly onAnalyticsEvent?: (
    name: string,
    params?: Readonly<Record<string, string | number | boolean>>,
  ) => void;
}

const DEFAULT_SPLASH_DELAY_MS = 1200;

function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function useSplashController(deps: SplashDependencies) {
  const [uiState, setUiState] = useState<SplashUiState>(INITIAL_SPLASH_UI_STATE);
  const pendingDestinationRef = useRef<SplashEffect | null>(null);
  const runIdRef = useRef(0);

  const depsRef = useRef(deps);
  depsRef.current = deps;

  const dispatchPendingNavigation = useCallback(() => {
    const next = pendingDestinationRef.current;
    if (next) {
      pendingDestinationRef.current = null;
      depsRef.current.onEffect(next);
    }
  }, []);

  const runInitialization = useCallback(async () => {
    const currentRunId = ++runIdRef.current;
    pendingDestinationRef.current = null;

    setUiState((prev) => ({
      ...prev,
      isLoading: true,
      errorMessage: null,
    }));

    const delayMs = depsRef.current.splashDelayMs ?? DEFAULT_SPLASH_DELAY_MS;

    try {
      const [configResult, authStatus, announcement] = await Promise.all([
        depsRef.current.getAppConfigUseCase.execute(),
        depsRef.current.checkAuthStatusUseCase.execute(),
        depsRef.current.getActiveAnnouncementUseCase.execute(),
        sleep(delayMs),
      ]);

      if (runIdRef.current !== currentRunId) return;

      if (!configResult.ok) {
        setUiState((prev) => ({
          ...prev,
          isLoading: false,
          errorMessage:
            configResult.error.message || 'خطا در برقراری ارتباط با سرور',
        }));
        return;
      }

      const hasSeenIntro = depsRef.current.hasSeenIntroVideoUseCase.execute();
      const user: User | null =
        authStatus.status === 'authenticated' ? authStatus.user : null;

      const destination: SplashEffect = !hasSeenIntro
        ? { type: 'NAVIGATE_TO_INTRO_VIDEO' }
        : { type: 'NAVIGATE_TO_MAIN', user };

      const versionCode = depsRef.current.appVersionCode;
      const { forceVersion, suggestVersion } = configResult.data.update;
      if (versionCode != null) {
        if (forceVersion > 0 && versionCode < forceVersion) {
          setUiState({
            isLoading: false,
            errorMessage: null,
            activeAnnouncement: null,
            showAnnouncementDialog: false,
            updateConfig: configResult.data.update,
            showUpdateDialog: 'force',
          });
          return;
        }
        if (suggestVersion > 0 && versionCode < suggestVersion) {
          pendingDestinationRef.current = destination;
          setUiState({
            isLoading: false,
            errorMessage: null,
            activeAnnouncement: announcement,
            showAnnouncementDialog: false,
            updateConfig: configResult.data.update,
            showUpdateDialog: 'suggest',
          });
          return;
        }
      }

      if (announcement !== null) {
        pendingDestinationRef.current = destination;
        depsRef.current.onAnalyticsEvent?.('announcement_viewed', {
          announcement_id: String(announcement.id),
        });
        setUiState({
          isLoading: false,
          errorMessage: null,
          activeAnnouncement: announcement,
          showAnnouncementDialog: true,
          updateConfig: configResult.data.update,
          showUpdateDialog: null,
        });
        return;
      }

      setUiState({
        isLoading: false,
        errorMessage: null,
        activeAnnouncement: null,
        showAnnouncementDialog: false,
        updateConfig: configResult.data.update,
        showUpdateDialog: null,
      });
      depsRef.current.onEffect(destination);
    } catch (error: unknown) {
      if (runIdRef.current !== currentRunId) return;
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'خطا در برقراری ارتباط با سرور';
      setUiState((prev) => ({
        ...prev,
        isLoading: false,
        errorMessage: message,
      }));
    }
  }, []);

  useEffect(() => {
    void runInitialization();
  }, [runInitialization]);

  const handleAnnouncementAction = useCallback(
    (action: AnnouncementAction | null, value: string | null) => {
      const current = uiState.activeAnnouncement;
      const isBlocking = current?.isBlocking ?? false;

      switch (action) {
        case 'OPEN_URL':
          if (value && value.trim().length > 0) {
            depsRef.current.onEffect({ type: 'OPEN_URL', url: value });
          }
          if (!isBlocking) {
            setUiState((prev) => ({ ...prev, showAnnouncementDialog: false }));
            dispatchPendingNavigation();
          }
          break;
        case 'NAVIGATE':
          if (!isBlocking) {
            setUiState((prev) => ({ ...prev, showAnnouncementDialog: false }));
          }
          if (value && value.trim().length > 0) {
            depsRef.current.onEffect({
              type: 'NAVIGATE_ROUTE',
              route: value.trim().toLowerCase(),
            });
          } else if (!isBlocking) {
            dispatchPendingNavigation();
          }
          break;
        case 'RELOAD':
          setUiState((prev) => ({ ...prev, showAnnouncementDialog: false }));
          void runInitialization();
          break;
        case 'EXIT_APP':
          setUiState((prev) => ({ ...prev, showAnnouncementDialog: false }));
          depsRef.current.onEffect({ type: 'OPEN_URL', url: '/' });
          break;
        case 'CLOSE':
        default:
          if (!isBlocking) {
            setUiState((prev) => ({ ...prev, showAnnouncementDialog: false }));
            dispatchPendingNavigation();
          }
          break;
      }
    },
    [dispatchPendingNavigation, runInitialization, uiState.activeAnnouncement],
  );

  const processIntent = useCallback(
    (intent: SplashIntent) => {
      switch (intent.type) {
        case 'CHECK_AUTH':
        case 'RETRY':
          void runInitialization();
          break;
        case 'DISMISS_ANNOUNCEMENT':
          if (!uiState.activeAnnouncement?.isBlocking) {
            if (uiState.activeAnnouncement) {
              depsRef.current.onAnalyticsEvent?.('announcement_dismissed', {
                announcement_id: String(uiState.activeAnnouncement.id),
                dont_show_again: false,
              });
            }
            setUiState((prev) => ({ ...prev, showAnnouncementDialog: false }));
            dispatchPendingNavigation();
          }
          break;
        case 'SUPPRESS_ANNOUNCEMENT':
          depsRef.current.onAnalyticsEvent?.('announcement_dismissed', {
            announcement_id: String(intent.announcementId),
            dont_show_again: true,
          });
          depsRef.current.suppressAnnouncementUseCase.execute(
            intent.announcementId,
            24,
          );
          break;
        case 'ANNOUNCEMENT_PRIMARY_ACTION':
          if (uiState.activeAnnouncement) {
            handleAnnouncementAction(
              uiState.activeAnnouncement.primaryButtonAction,
              uiState.activeAnnouncement.primaryButtonValue,
            );
          }
          break;
        case 'ANNOUNCEMENT_SECONDARY_ACTION':
          if (uiState.activeAnnouncement) {
            handleAnnouncementAction(
              uiState.activeAnnouncement.secondaryButtonAction,
              uiState.activeAnnouncement.secondaryButtonValue,
            );
          }
          break;
        case 'ACCEPT_UPDATE': {
          const targetUrl =
            uiState.updateConfig?.link?.trim() ||
            depsRef.current.marketStoreUrl ||
            'https://cafebazaar.ir/app/ir.aispeaking';
          depsRef.current.onEffect({ type: 'OPEN_URL', url: targetUrl });
          if (uiState.showUpdateDialog === 'suggest') {
            setUiState((prev) => ({ ...prev, showUpdateDialog: null }));
            dispatchPendingNavigation();
          }
          break;
        }
        case 'DISMISS_UPDATE':
          if (uiState.showUpdateDialog === 'suggest') {
            setUiState((prev) => ({ ...prev, showUpdateDialog: null }));
            dispatchPendingNavigation();
          }
          break;
      }
    },
    [
      dispatchPendingNavigation,
      handleAnnouncementAction,
      runInitialization,
      uiState.activeAnnouncement,
      uiState.showUpdateDialog,
      uiState.updateConfig,
    ],
  );

  return {
    uiState,
    processIntent,
  };
}
