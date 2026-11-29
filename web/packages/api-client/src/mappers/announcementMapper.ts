import type {
  Announcement,
  AnnouncementAction,
  AnnouncementType,
} from '@aispeaking/domain/models/announcement';
import type { AnnouncementDto } from '../dto/announcementDto.js';

const VALID_TYPES = new Set<AnnouncementType>(['INFO', 'WARNING', 'ERROR', 'SUCCESS']);
const VALID_ACTIONS = new Set<AnnouncementAction>([
  'CLOSE',
  'OPEN_URL',
  'NAVIGATE',
  'RELOAD',
  'EXIT_APP',
]);

function normalizeType(raw: string): AnnouncementType {
  const upper = raw.trim().toUpperCase();
  if (VALID_TYPES.has(upper as AnnouncementType)) {
    return upper as AnnouncementType;
  }
  return 'INFO';
}

function normalizeAction(raw: string | null | undefined): AnnouncementAction | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase();
  if (upper === 'EXIT' || upper === 'CLOSE_APP') {
    return 'EXIT_APP';
  }
  if (VALID_ACTIONS.has(upper as AnnouncementAction)) {
    return upper as AnnouncementAction;
  }
  return null;
}

export function mapAnnouncementDtoToDomain(dto: AnnouncementDto): Announcement {
  const primaryText = dto.primaryButtonText?.trim();
  return {
    id: dto.id,
    title: dto.title,
    message: dto.message,
    type: normalizeType(dto.type),
    imageUrl: dto.imageUrl ?? null,
    isBlocking: dto.isBlocking ?? false,
    isActive: dto.isActive ?? true,
    primaryButtonText: primaryText && primaryText.length > 0 ? primaryText : 'فهمیدم',
    primaryButtonAction: normalizeAction(dto.primaryButtonAction) ?? 'CLOSE',
    primaryButtonValue: dto.primaryButtonValue ?? null,
    secondaryButtonText: dto.secondaryButtonText ?? null,
    secondaryButtonAction: normalizeAction(dto.secondaryButtonAction),
    secondaryButtonValue: dto.secondaryButtonValue ?? null,
    createdAt: dto.createdAt ?? '',
    updatedAt: dto.updatedAt ?? '',
  };
}
