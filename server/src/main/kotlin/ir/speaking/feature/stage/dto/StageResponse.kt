package ir.speaking.feature.stage.dto

import kotlinx.serialization.Serializable

@Serializable
data class StageCatalogResponse(
    val currentTier: String,
    val stages: List<StageSummaryResponse>,
    val totalStages: Int = stages.size,
    val completedStagesCount: Int = 0,
    val totalStarsEarned: Int = 0,
    val activeStageOrderIndex: Int? = null
)

@Serializable
data class HomeStagesResponse(
    val currentTier: String,
    val totalStages: Int,
    val completedStagesCount: Int,
    val totalStarsEarned: Int,
    val hasMoreUpcoming: Boolean,
    val stages: List<StageSummaryResponse>
)

@Serializable
data class StageSummaryResponse(
    val id: String,
    val orderIndex: Int,
    val seasonNumber: Int = 1,
    val seasonTitleFa: String = "فصل اول: روزهای آغازین در لندن",
    val phaseNumber: Int = 1,
    val phaseTitleFa: String = "فاز ۱: ورود و استقرار اولیه",
    val title: String,
    val titleFa: String,
    val briefingFa: String,
    val targetObjectiveFa: String? = null,
    val backgroundUrl: String,
    val characterName: String,
    val characterAvatarUrl: String? = null,
    val characterGender: String = "Woman",
    val initialSpeaker: String = "Model",
    val maxTurns: Int = 12,
    val lockStatus: String = "UNLOCKED",
    val progress: StageProgressResponse? = null
)

@Serializable
data class StageDetailResponse(
    val id: String,
    val orderIndex: Int,
    val seasonNumber: Int = 1,
    val seasonTitleFa: String = "فصل اول: روزهای آغازین در لندن",
    val phaseNumber: Int = 1,
    val phaseTitleFa: String = "فاز ۱: ورود و استقرار اولیه",
    val title: String,
    val titleFa: String,
    val briefing: String,
    val briefingFa: String,
    val targetObjective: String,
    val targetObjectiveFa: String,
    val characterBehavior: String? = null,
    val backgroundUrl: String,
    val characterName: String,
    val characterAvatarUrl: String? = null,
    val characterGender: String = "Woman",
    val voiceId: String? = null,
    val initialSpeaker: String = "Model",
    val maxTurns: Int = 12,
    val lockStatus: String = "UNLOCKED",
    val progress: StageProgressResponse? = null
)

@Serializable
data class StageProgressResponse(
    val stars: Int,
    val bestScore: Int,
    val repeatCount: Int = 1,
    val completedAt: String
)
