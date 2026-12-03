import type { DataResult } from '../models/dataResult.js';
import { errResult } from '../models/dataResult.js';
import { createAppError } from '../models/error.js';
import {
  NICKNAME_MAX_LENGTH,
  NICKNAME_MIN_LENGTH,
  NICKNAME_VALIDATION_MESSAGE,
  type DetailedUserProfile,
  type ThemeMode,
  type UpdateProfileInput,
} from '../models/userProfile.js';
import type { ThemeRepository } from '../repositories/themeRepository.js';
import type { UserProfileRepository } from '../repositories/userProfileRepository.js';

export class GetUserProfileUseCase {
  constructor(private readonly userProfileRepository: UserProfileRepository) {}

  async execute(): Promise<DataResult<DetailedUserProfile>> {
    return this.userProfileRepository.getProfile();
  }
}

/**
 * Validates the trimmed nickname length (2–50 characters) before any network call,
 * then delegates to `UserProfileRepository.updateProfile`.
 */
export class UpdateUserProfileUseCase {
  constructor(private readonly userProfileRepository: UserProfileRepository) {}

  async execute(input: UpdateProfileInput): Promise<DataResult<DetailedUserProfile>> {
    if (input.nickName !== undefined) {
      const trimmed = input.nickName.trim();
      if (trimmed.length < NICKNAME_MIN_LENGTH || trimmed.length > NICKNAME_MAX_LENGTH) {
        return errResult(createAppError('BAD_REQUEST', NICKNAME_VALIDATION_MESSAGE, 400));
      }
      return this.userProfileRepository.updateProfile({ ...input, nickName: trimmed });
    }
    return this.userProfileRepository.updateProfile(input);
  }
}

/** Retrieval callback invoked by `SetThemeModeUseCase` to apply the mode to the platform. */
export type ThemeApplier = (mode: ThemeMode) => void;

export class GetThemeModeUseCase {
  constructor(private readonly themeRepository: ThemeRepository) {}

  execute(): ThemeMode {
    return this.themeRepository.getThemeMode();
  }
}

/**
 * Persists the selected `ThemeMode` and (optionally) applies it immediately through the
 * injected `applyTheme` callback so the DOM/OS-synced appearance updates without a reload.
 */
export class SetThemeModeUseCase {
  constructor(
    private readonly themeRepository: ThemeRepository,
    private readonly applyTheme?: ThemeApplier,
  ) {}

  execute(mode: ThemeMode): void {
    this.themeRepository.saveThemeMode(mode);
    this.applyTheme?.(mode);
  }
}
