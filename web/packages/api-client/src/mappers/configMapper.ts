import type { AppConfig } from '@aispeaking/domain/models/config';
import type { ConfigResponseDto } from '../dto/configDto.js';

export function mapConfigDtoToDomain(dto: ConfigResponseDto): AppConfig {
  return {
    update: {
      forceVersion: dto.update.force_version,
      lastVersion: dto.update.last_version,
      suggestVersion: dto.update.suggest_version,
      link: dto.update.link,
      message: dto.update.message,
    },
    welcomeMessage: dto.welcomeMessage
      ? {
          id: dto.welcomeMessage.id,
          message: dto.welcomeMessage.message,
          title: dto.welcomeMessage.title,
          imageUrl: dto.welcomeMessage.imageUrl,
          isReadByUser: dto.welcomeMessage.isReadByUser,
        }
      : null,
    tokenAlive: dto.tokenAlive,
    isNonIranIp: dto.isNonIranIp ?? false,
  };
}
