import type { AccessTier, Stage } from '@aispeaking/domain/models/stage';

export const STAGE_LIST_PAGE_SIZE = 40;

export interface StageListUiState {
  readonly isLoading: boolean;
  readonly isLoadingMore: boolean;
  readonly stages: readonly Stage[];
  readonly currentTier: AccessTier;
  readonly totalStages: number;
  readonly completedStagesCount: number;
  readonly totalStarsEarned: number;
  readonly activeStageOrderIndex: number | null;
  readonly page: number;
  readonly totalPages: number;
  readonly hasMore: boolean;
  readonly errorMessage: string | null;
  readonly loadMoreError: string | null;
  readonly toastMessage: string | null;
}

export type StageListIntent =
  | { readonly type: 'LOAD_INITIAL' }
  | { readonly type: 'LOAD_MORE' }
  | { readonly type: 'REFRESH' }
  | { readonly type: 'STAGE_CLICKED'; readonly stage: Stage }
  | { readonly type: 'BACK_CLICKED' }
  | { readonly type: 'OPEN_LEADERBOARD' }
  | { readonly type: 'DISMISS_TOAST' }
  | { readonly type: 'RETRY_LOAD_MORE' };

export type StageListEffect =
  | { readonly type: 'NAVIGATE_BACK' }
  | { readonly type: 'NAVIGATE_TO_CHAT'; readonly stageId: string }
  | { readonly type: 'NAVIGATE_TO_SUBSCRIPTION' }
  | { readonly type: 'NAVIGATE_TO_LEADERBOARD' }
  | { readonly type: 'NAVIGATE_TO_LOGIN' };

export interface StagePhaseGroup {
  readonly phaseNumber: number;
  readonly phaseTitleFa: string;
  readonly stages: readonly Stage[];
  readonly completedStages: number;
}

/**
 * Resolves the active stage to highlight and scroll to in the timeline.
 * Respects server-computed `activeStageOrderIndex` while falling back cleanly
 * when local guest progress advances past a previously active stage or when
 * the active stage resides on a not-yet-loaded page.
 */
export function resolveActiveStage(
  stages: readonly Stage[],
  activeStageOrderIndex: number | null,
  hasMore: boolean,
): Stage | null {
  if (stages.length === 0) return null;

  const firstUncompleted = stages.find((stage) => (stage.userProgress?.stars ?? 0) === 0);

  if (activeStageOrderIndex !== null) {
    const serverMatch = stages.find((stage) => stage.orderIndex === activeStageOrderIndex);
    if (serverMatch) {
      if ((serverMatch.userProgress?.stars ?? 0) === 0) {
        return serverMatch;
      }
      return firstUncompleted ?? (hasMore ? null : (stages[stages.length - 1] ?? null));
    }
    if (firstUncompleted) {
      return firstUncompleted;
    }
    return hasMore ? null : (stages[stages.length - 1] ?? null);
  }

  return firstUncompleted ?? (hasMore ? null : (stages[stages.length - 1] ?? null));
}

/** Resolves a representative stage whose `backgroundUrl` drives the frosted ambient backdrop. */
export function resolveBackdropStage(
  stages: readonly Stage[],
  activeStage: Stage | null,
): Stage | null {
  if (activeStage) return activeStage;
  return (
    stages.find((stage) => (stage.userProgress?.stars ?? 0) === 0) ??
    stages[stages.length - 1] ??
    stages[0] ??
    null
  );
}

/** Groups accumulated stages by `phaseNumber`, preserving order across page boundaries. */
export function groupStagesByPhase(stages: readonly Stage[]): readonly StagePhaseGroup[] {
  const groups = new Map<number, { titleFa: string; items: Stage[]; completed: number }>();

  for (const stage of stages) {
    const isCompleted = (stage.userProgress?.stars ?? 0) > 0;
    const existing = groups.get(stage.phaseNumber);
    if (existing) {
      existing.items.push(stage);
      if (isCompleted) existing.completed += 1;
    } else {
      groups.set(stage.phaseNumber, {
        titleFa: stage.phaseTitleFa || `فاز ${stage.phaseNumber}`,
        items: [stage],
        completed: isCompleted ? 1 : 0,
      });
    }
  }

  const result: StagePhaseGroup[] = [];
  for (const [phaseNumber, entry] of groups.entries()) {
    result.push({
      phaseNumber,
      phaseTitleFa: entry.titleFa,
      stages: entry.items,
      completedStages: entry.completed,
    });
  }
  return result;
}
