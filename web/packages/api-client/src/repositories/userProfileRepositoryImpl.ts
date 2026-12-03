import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import { createAppError } from '@aispeaking/domain/models/error';
import type { User } from '@aispeaking/domain/models/user';
import type {
  DetailedUserProfile,
  UpdateProfileInput,
} from '@aispeaking/domain/models/userProfile';
import type { UserProfileRepository } from '@aispeaking/domain/repositories/userProfileRepository';
import type { UserProfileApi } from '../api/userProfileApi.js';
import type { UpdateProfileRequestDto } from '../dto/userProfileDto.js';
import { mapDetailedUserProfileDtoToDomain } from '../mappers/userProfileMapper.js';
import { readLocalGuestProgressList } from '../storage/guestProgressStorage.js';
import type { StorageAdapter } from '../storage/storageAdapter.js';
import { StorageKeys } from '../storage/storageKeys.js';

const GUEST_PROFILE_ID = 'guest';
const DEFAULT_GUEST_AVATAR = 'avatar_g1';
const DEFAULT_GUEST_LANGUAGE_LEVEL = 'A1';
const GUEST_UPDATE_MESSAGE = 'برای ذخیره تغییرات باید وارد حساب کاربری شوید.';

const EMPTY_SUBSCRIPTION = {
  isSubscriber: false,
  planType: null,
  planTitleFa: null,
  startedAt: null,
  expiresAt: null,
  remainingDays: 0,
} as const;

export class UserProfileRepositoryImpl implements UserProfileRepository {
  constructor(
    private readonly userProfileApi: UserProfileApi,
    private readonly storage: StorageAdapter,
  ) {}

  async getProfile(): Promise<DataResult<DetailedUserProfile>> {
    const token = this.storage.getItem(StorageKeys.TOKEN);
    if (!token || token.trim().length === 0) {
      return okResult(await this.getGuestProfile());
    }

    const result = await this.userProfileApi.getProfile();
    if (!result.ok) {
      if (result.error.kind === 'UNAUTHORIZED') {
        this.clearStaleSession();
        return okResult(await this.getGuestProfile());
      }
      return errResult(result.error);
    }

    return okResult(mapDetailedUserProfileDtoToDomain(result.data), result.message);
  }

  async getGuestProfile(): Promise<DetailedUserProfile> {
    const localList = readLocalGuestProgressList(this.storage);
    const totalStars = localList.reduce((sum, item) => sum + item.stars, 0);
    const completedStagesCount = localList.filter((item) => item.stars > 0).length;

    return {
      id: GUEST_PROFILE_ID,
      phoneNumber: '',
      nickName: '',
      firstName: null,
      lastName: null,
      avatar: DEFAULT_GUEST_AVATAR,
      score: 0,
      totalStars,
      completedStagesCount,
      languageLevel: DEFAULT_GUEST_LANGUAGE_LEVEL,
      isGuest: true,
      subscription: { ...EMPTY_SUBSCRIPTION },
    };
  }

  async updateProfile(input: UpdateProfileInput): Promise<DataResult<DetailedUserProfile>> {
    const token = this.storage.getItem(StorageKeys.TOKEN);
    if (!token || token.trim().length === 0) {
      return errResult(createAppError('UNAUTHORIZED', GUEST_UPDATE_MESSAGE, 401));
    }

    const result = await this.userProfileApi.updateProfile(this.toRequestBody(input));
    if (!result.ok) {
      if (result.error.kind === 'UNAUTHORIZED') {
        this.clearStaleSession();
      }
      return errResult(result.error);
    }

    const profile = mapDetailedUserProfileDtoToDomain(result.data);
    this.syncUserStorage(profile);
    return okResult(profile, result.message);
  }

  private toRequestBody(input: UpdateProfileInput): UpdateProfileRequestDto {
    return {
      ...(input.nickName !== undefined ? { nickName: input.nickName } : {}),
      ...(input.avatar !== undefined ? { avatar: input.avatar } : {}),
      ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
      ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
      ...(input.languageLevel !== undefined ? { languageLevel: input.languageLevel } : {}),
    };
  }

  private syncUserStorage(profile: DetailedUserProfile): void {
    const user: User = {
      uid: profile.id,
      nickName: profile.nickName,
      firstName: profile.firstName ?? '',
      lastName: profile.lastName ?? '',
      mobile: profile.phoneNumber,
      gender: null,
      languageLevel: profile.languageLevel,
      score: profile.score,
      avatar: profile.avatar,
    };
    this.storage.setItem(StorageKeys.USER, JSON.stringify(user));
  }

  private clearStaleSession(): void {
    this.storage.removeItem(StorageKeys.TOKEN);
    this.storage.removeItem(StorageKeys.USER);
    this.storage.removeItem(StorageKeys.PENDING_OTP_PHONE);
  }
}
