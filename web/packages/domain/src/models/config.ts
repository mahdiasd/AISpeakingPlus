export interface ConfigRequest {
  readonly deviceName?: string;
  readonly appVersion?: string;
  readonly versionCode?: number;
  readonly firebaseToken?: string;
}

export interface AppUpdateConfig {
  readonly forceVersion: number;
  readonly lastVersion: number;
  readonly suggestVersion: number;
  readonly link: string;
  readonly message: string;
}

export interface WelcomeMessage {
  readonly id: string;
  readonly message: string;
  readonly title: string;
  readonly imageUrl: string;
  readonly isReadByUser: boolean;
}

export interface AppConfig {
  readonly update: AppUpdateConfig;
  readonly welcomeMessage: WelcomeMessage | null;
  readonly tokenAlive: boolean;
  readonly isNonIranIp?: boolean;
}
