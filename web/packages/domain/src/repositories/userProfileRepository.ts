import type { DataResult } from '../models/dataResult.js';
import type { DetailedUserProfile, UpdateProfileInput } from '../models/userProfile.js';

export interface UserProfileRepository {
  /**
   * Loads the detailed profile. Implementations MUST return a locally synthesized
   * guest profile without any network call when no active JWT session exists, and
   * MUST fall back to the guest profile when the server rejects the request with `401`.
   */
  getProfile(): Promise<DataResult<DetailedUserProfile>>;
  /** Updates nickname/avatar/name/language level and returns the refreshed profile. */
  updateProfile(input: UpdateProfileInput): Promise<DataResult<DetailedUserProfile>>;
  /** Synthesizes the local guest profile merged with locally stored progress. */
  getGuestProfile(): Promise<DetailedUserProfile>;
}
