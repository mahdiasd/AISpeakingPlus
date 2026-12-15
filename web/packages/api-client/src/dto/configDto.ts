export interface ConfigRequestDto {
  readonly deviceName?: string;
  readonly androidVersion?: string;
  readonly firebaseToken?: string;
  readonly appVersion?: string;
  readonly versionCode?: number;
}

export interface UpdateResponseDto {
  readonly force_version: number;
  readonly last_version: number;
  readonly suggest_version: number;
  readonly link: string;
  readonly message: string;
}

export interface WelcomeMessageResponseDto {
  readonly id: string;
  readonly message: string;
  readonly title: string;
  readonly imageUrl: string;
  readonly isReadByUser: boolean;
}

export interface ConfigResponseDto {
  readonly update: UpdateResponseDto;
  readonly welcomeMessage?: WelcomeMessageResponseDto | null;
  readonly tokenAlive: boolean;
  readonly isNonIranIp?: boolean;
}
