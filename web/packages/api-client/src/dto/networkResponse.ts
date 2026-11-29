export interface PagingMetaDto {
  readonly totalPages: number;
  readonly totalItems: number;
  readonly page: number;
}

export interface NetworkResponseDto<T> {
  readonly data?: T | null;
  readonly message?: string | null;
  readonly pagingMeta?: PagingMetaDto | null;
  readonly errorMessage?: string | null;
  readonly errorCode?: number | null;
}
