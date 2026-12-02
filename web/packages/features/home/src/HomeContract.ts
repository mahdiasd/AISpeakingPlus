import type { JourneyLeaderboard } from '@aispeaking/domain/models/leaderboard';
import type { AccessTier, Stage } from '@aispeaking/domain/models/stage';

export interface HomeUiState {
  readonly isLoading: boolean;
  readonly errorMessage: string | null;
  readonly stagesBuffer: readonly Stage[];
  readonly totalStages: number;
  readonly completedStagesCount: number;
  readonly totalStarsEarned: number;
  readonly hasMoreUpcoming: boolean;
  readonly currentTier: AccessTier;
  readonly remainingDays: number;
  readonly userAvatarUrl: string | null;
  readonly dueLeitnerCardsCount: number;
  readonly viewingStage: Stage | null;
  readonly currentStage: Stage | null;
  readonly isViewingPastStage: boolean;
  readonly isAllStagesCompleted: boolean;
  readonly selectedStageForBriefing: Stage | null;
  readonly selectedStageForRegister: Stage | null;
  readonly isRegisterLoading: boolean;
  readonly registerStep: 1 | 2;
  readonly registerError: string | null;
  readonly showLeaderboardSheet: boolean;
  readonly isLeaderboardLoading: boolean;
  readonly leaderboard: JourneyLeaderboard | null;
  readonly snackbarMessage: string | null;
  readonly showGuide: boolean;
  readonly guideStepIndex: number;
}

export type HomeIntent =
  | { readonly type: 'REFRESH_HOME' }
  | { readonly type: 'START_CURRENT_STAGE' }
  | { readonly type: 'STAGE_CLICKED'; readonly stage: Stage }
  | { readonly type: 'OPEN_STAGES_LIST' }
  | { readonly type: 'OPEN_PROFILE' }
  | { readonly type: 'OPEN_SUBSCRIPTION' }
  | { readonly type: 'OPEN_LEADERBOARD' }
  | { readonly type: 'OPEN_LEITNER' }
  | { readonly type: 'DISMISS_BRIEFING' }
  | { readonly type: 'START_MISSION'; readonly stageId: string }
  | { readonly type: 'DISMISS_REGISTER' }
  | { readonly type: 'SEND_REGISTER_OTP'; readonly phone: string }
  | { readonly type: 'VERIFY_REGISTER_OTP'; readonly phone: string; readonly otp: string }
  | { readonly type: 'RESET_REGISTER_STEP' }
  | { readonly type: 'DISMISS_LEADERBOARD' }
  | { readonly type: 'RESET_TO_ACTIVE_STAGE' }
  | { readonly type: 'DISMISS_SNACKBAR' }
  | { readonly type: 'NEXT_GUIDE_STEP' }
  | { readonly type: 'PREV_GUIDE_STEP' }
  | { readonly type: 'MARK_GUIDE_COMPLETED' }
  | { readonly type: 'PREVIEW_PAST_STAGE'; readonly stageId: string }
  | { readonly type: 'COMPLETE_STAGE_LOCALLY'; readonly stageId: string; readonly stars: number };

export type HomeEffect =
  | { readonly type: 'NAVIGATE_TO_CHAT'; readonly stageId: string }
  | { readonly type: 'NAVIGATE_TO_STAGES_LIST' }
  | { readonly type: 'NAVIGATE_TO_PROFILE' }
  | { readonly type: 'NAVIGATE_TO_SUBSCRIPTION' }
  | { readonly type: 'NAVIGATE_TO_LEITNER' };
