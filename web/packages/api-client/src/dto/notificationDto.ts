export interface RegisterTokenRequestDto {
  readonly token: string;
  readonly platform?: string;
  readonly topic?: string;
}

export interface RegisterTokenResponseDto {
  readonly success: boolean;
  readonly message: string;
}
