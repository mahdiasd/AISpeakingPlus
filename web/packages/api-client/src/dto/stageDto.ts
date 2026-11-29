export interface StageProgressResponseDto {
  readonly stars: number;
  readonly bestScore: number;
  readonly repeatCount?: number;
  readonly completedAt: string;
}

export interface StageSummaryResponseDto {
  readonly id: string;
  readonly orderIndex: number;
  readonly seasonNumber?: number;
  readonly seasonTitleFa?: string;
  readonly phaseNumber?: number;
  readonly phaseTitleFa?: string;
  readonly title: string;
  readonly titleFa: string;
  readonly briefingFa: string;
  readonly targetObjectiveFa?: string | null;
  readonly backgroundUrl: string;
  readonly characterName: string;
  readonly characterAvatarUrl?: string | null;
  readonly characterGender?: string;
  readonly initialSpeaker?: string;
  readonly maxTurns?: number;
  readonly lockStatus?: string;
  readonly progress?: StageProgressResponseDto | null;
}

export interface StageDetailResponseDto {
  readonly id: string;
  readonly orderIndex: number;
  readonly seasonNumber?: number;
  readonly seasonTitleFa?: string;
  readonly phaseNumber?: number;
  readonly phaseTitleFa?: string;
  readonly title: string;
  readonly titleFa: string;
  readonly briefing: string;
  readonly briefingFa: string;
  readonly targetObjective: string;
  readonly targetObjectiveFa: string;
  readonly characterBehavior?: string | null;
  readonly backgroundUrl: string;
  readonly characterName: string;
  readonly characterAvatarUrl?: string | null;
  readonly characterGender?: string;
  readonly voiceId?: string | null;
  readonly initialSpeaker?: string;
  readonly maxTurns?: number;
  readonly lockStatus?: string;
  readonly progress?: StageProgressResponseDto | null;
}

export interface StageCatalogResponseDto {
  readonly currentTier: string;
  readonly stages: readonly StageSummaryResponseDto[];
  readonly totalStages?: number;
  readonly completedStagesCount?: number;
  readonly totalStarsEarned?: number;
  readonly activeStageOrderIndex?: number | null;
}

export interface HomeStagesResponseDto {
  readonly currentTier: string;
  readonly totalStages: number;
  readonly completedStagesCount: number;
  readonly totalStarsEarned: number;
  readonly hasMoreUpcoming: boolean;
  readonly stages: readonly StageSummaryResponseDto[];
}

export interface SyncProgressItemDto {
  readonly stageId: string;
  readonly stars: number;
  readonly bestScore: number;
  readonly completedAt: string;
}

export interface SyncProgressRequestDto {
  readonly items: readonly SyncProgressItemDto[];
}

export interface SyncProgressItemResultDto {
  readonly stageId: string;
  readonly stars: number;
  readonly bestScore: number;
  readonly repeatCount: number;
  readonly completedAt: string;
  readonly updatedAt: string;
}

export interface SyncProgressResponseDto {
  readonly syncedItems: readonly SyncProgressItemResultDto[];
}
