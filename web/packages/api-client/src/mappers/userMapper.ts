import type { User } from '@aispeaking/domain/models/user';
import type { UserProfileDto } from '../dto/authDto.js';

export function mapUserProfileDtoToDomain(dto: UserProfileDto): User {
  return {
    uid: dto.id,
    nickName: dto.nickName ?? '',
    firstName: dto.firstName ?? '',
    lastName: dto.lastName ?? '',
    mobile: dto.phoneNumber,
    gender: null,
    languageLevel: dto.languageLevel ?? '',
    score: dto.score ?? 0,
    avatar: dto.avatar ?? '',
  };
}
