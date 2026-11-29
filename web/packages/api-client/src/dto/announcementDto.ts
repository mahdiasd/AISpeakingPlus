export interface AnnouncementDto {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly type: string;
  readonly imageUrl?: string | null;
  readonly isBlocking?: boolean;
  readonly isActive?: boolean;
  readonly primaryButtonText?: string;
  readonly primaryButtonAction?: string;
  readonly primaryButtonValue?: string | null;
  readonly secondaryButtonText?: string | null;
  readonly secondaryButtonAction?: string | null;
  readonly secondaryButtonValue?: string | null;
  readonly createdAt?: string;
  readonly updatedAt?: string;
}
