import type {
  AccessTier,
  HomeStagesWindow,
  Stage,
  StageCatalogPage,
  StageLockStatus,
  StageProgress,
} from '@aispeaking/domain/models/stage';
import type { PagingMetaDto } from '../dto/networkResponse.js';
import type {
  HomeStagesResponseDto,
  StageCatalogResponseDto,
  StageDetailResponseDto,
  StageProgressResponseDto,
  StageSummaryResponseDto,
  SyncProgressItemResultDto,
} from '../dto/stageDto.js';

const DEFAULT_SEASON_TITLE_FA = 'فصل اول: روزهای آغازین در لندن';
const DEFAULT_PHASE_TITLE_FA = 'فاز ۱: ورود و استقرار اولیه';

export function mapAccessTier(raw: string | undefined): AccessTier {
  switch (raw?.toUpperCase()) {
    case 'SUBSCRIBER':
      return 'SUBSCRIBER';
    case 'REGISTERED_FREE':
      return 'REGISTERED_FREE';
    default:
      return 'GUEST';
  }
}

export function mapStageLockStatus(raw: string | undefined): StageLockStatus {
  switch (raw?.toUpperCase()) {
    case 'LOCKED_PREVIOUS_STAGE':
      return 'LOCKED_PREVIOUS_STAGE';
    case 'LOCKED_REGISTRATION':
      return 'LOCKED_REGISTRATION';
    case 'LOCKED_SUBSCRIPTION':
      return 'LOCKED_SUBSCRIPTION';
    default:
      return 'UNLOCKED';
  }
}

export function mapStageProgressDtoToDomain(
  stageId: string,
  dto: StageProgressResponseDto,
): StageProgress {
  return {
    id: stageId,
    userId: '',
    stageId,
    stars: dto.stars,
    bestScore: dto.bestScore,
    repeatCount: dto.repeatCount ?? 1,
    completedAt: dto.completedAt,
    updatedAt: dto.completedAt,
  };
}

export function mapSyncProgressItemResultDtoToDomain(
  dto: SyncProgressItemResultDto,
): StageProgress {
  return {
    id: dto.stageId,
    userId: '',
    stageId: dto.stageId,
    stars: dto.stars,
    bestScore: dto.bestScore,
    repeatCount: dto.repeatCount,
    completedAt: dto.completedAt,
    updatedAt: dto.updatedAt,
  };
}

export function mapStageSummaryDtoToDomain(dto: StageSummaryResponseDto): Stage {
  return {
    id: dto.id,
    orderIndex: dto.orderIndex,
    seasonNumber: dto.seasonNumber ?? 1,
    seasonTitleFa: dto.seasonTitleFa ?? DEFAULT_SEASON_TITLE_FA,
    phaseNumber: dto.phaseNumber ?? 1,
    phaseTitleFa: dto.phaseTitleFa ?? DEFAULT_PHASE_TITLE_FA,
    title: dto.title,
    titleFa: dto.titleFa,
    briefing: '',
    briefingFa: dto.briefingFa,
    targetObjective: '',
    targetObjectiveFa: dto.targetObjectiveFa ?? '',
    characterBehavior: null,
    backgroundUrl: dto.backgroundUrl,
    characterName: dto.characterName,
    characterAvatarUrl: dto.characterAvatarUrl ?? null,
    characterGender: dto.characterGender ?? 'Woman',
    voiceId: null,
    initialSpeaker: dto.initialSpeaker ?? 'Model',
    maxTurns: dto.maxTurns ?? 12,
    lockStatus: mapStageLockStatus(dto.lockStatus),
    userProgress: dto.progress ? mapStageProgressDtoToDomain(dto.id, dto.progress) : null,
  };
}

export function mapStageDetailDtoToDomain(dto: StageDetailResponseDto): Stage {
  return {
    id: dto.id,
    orderIndex: dto.orderIndex,
    seasonNumber: dto.seasonNumber ?? 1,
    seasonTitleFa: dto.seasonTitleFa ?? DEFAULT_SEASON_TITLE_FA,
    phaseNumber: dto.phaseNumber ?? 1,
    phaseTitleFa: dto.phaseTitleFa ?? DEFAULT_PHASE_TITLE_FA,
    title: dto.title,
    titleFa: dto.titleFa,
    briefing: dto.briefing,
    briefingFa: dto.briefingFa,
    targetObjective: dto.targetObjective,
    targetObjectiveFa: dto.targetObjectiveFa,
    characterBehavior: dto.characterBehavior ?? null,
    backgroundUrl: dto.backgroundUrl,
    characterName: dto.characterName,
    characterAvatarUrl: dto.characterAvatarUrl ?? null,
    characterGender: dto.characterGender ?? 'Woman',
    voiceId: dto.voiceId ?? null,
    initialSpeaker: dto.initialSpeaker ?? 'Model',
    maxTurns: dto.maxTurns ?? 12,
    lockStatus: mapStageLockStatus(dto.lockStatus),
    userProgress: dto.progress ? mapStageProgressDtoToDomain(dto.id, dto.progress) : null,
  };
}

export function mapHomeStagesDtoToDomain(dto: HomeStagesResponseDto): HomeStagesWindow {
  return {
    currentTier: mapAccessTier(dto.currentTier),
    totalStages: dto.totalStages,
    completedStagesCount: dto.completedStagesCount,
    totalStarsEarned: dto.totalStarsEarned,
    hasMoreUpcoming: dto.hasMoreUpcoming,
    stages: dto.stages.map(mapStageSummaryDtoToDomain),
  };
}

export function mapStageCatalogPageDtoToDomain(
  dto: StageCatalogResponseDto,
  pagingMeta: PagingMetaDto | null = null,
  fallbackPage = 1,
): StageCatalogPage {
  const stages = dto.stages
    .map(mapStageSummaryDtoToDomain)
    .sort((a, b) => a.orderIndex - b.orderIndex);
  const page = Math.max(1, pagingMeta?.page ?? fallbackPage);
  const totalPages = Math.max(1, pagingMeta?.totalPages ?? 1);
  const totalItems = pagingMeta?.totalItems ?? dto.totalStages ?? stages.length;
  const totalStages = dto.totalStages ?? pagingMeta?.totalItems ?? stages.length;
  const completedStagesCount =
    dto.completedStagesCount ??
    stages.filter((stage) => (stage.userProgress?.stars ?? 0) > 0).length;
  const totalStarsEarned =
    dto.totalStarsEarned ??
    stages.reduce((sum, stage) => sum + (stage.userProgress?.stars ?? 0), 0);

  let activeStageOrderIndex: number | null;
  if (dto.activeStageOrderIndex !== undefined) {
    activeStageOrderIndex = dto.activeStageOrderIndex;
  } else if (stages.length === 0) {
    activeStageOrderIndex = null;
  } else {
    const firstUncompleted = stages.find((stage) => (stage.userProgress?.stars ?? 0) === 0);
    activeStageOrderIndex = (firstUncompleted ?? stages[stages.length - 1]!).orderIndex;
  }

  return {
    currentTier: mapAccessTier(dto.currentTier),
    stages,
    totalStages,
    completedStagesCount,
    totalStarsEarned,
    activeStageOrderIndex,
    page,
    totalPages,
    totalItems,
    hasMore: page < totalPages,
  };
}
