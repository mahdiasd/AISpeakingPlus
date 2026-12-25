import { registerPlugin } from '@capacitor/core';

export interface FirebaseTelemetryPluginContract {
  recordException(options: {
    readonly message: string;
    readonly stack?: string;
    readonly source?: string;
    readonly screenName?: string;
    readonly fatal?: boolean;
  }): Promise<void>;
  logScreenView(options: {
    readonly screenName: string;
    readonly screenPath: string;
    readonly screenClass?: string;
    readonly platform?: string;
    readonly distributionChannel?: string;
  }): Promise<void>;
  logEvent(options: {
    readonly name: string;
    readonly params?: Readonly<Record<string, string | number | boolean>>;
  }): Promise<void>;
  logBreadcrumb(options: { readonly message: string }): Promise<void>;
  setCustomKey(options: { readonly key: string; readonly value: string }): Promise<void>;
  setUserProperty(options: { readonly name: string; readonly value: string | null }): Promise<void>;
  setUserId(options: { readonly userId: string }): Promise<void>;
}

export const FirebaseTelemetry =
  registerPlugin<FirebaseTelemetryPluginContract>('FirebaseTelemetry');
