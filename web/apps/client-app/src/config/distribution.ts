export type DistributionChannel = 'web' | 'cafebazaar' | 'myket';

export function getDistributionChannel(): DistributionChannel {
  const raw = import.meta.env.VITE_DISTRIBUTION_CHANNEL?.trim().toLowerCase();
  if (raw === 'cafebazaar' || raw === 'myket') return raw;
  return 'web';
}

export function isCapacitorDistribution(): boolean {
  const channel = getDistributionChannel();
  return channel === 'cafebazaar' || channel === 'myket';
}

export function getApiBaseUrl(): string {
  return (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
}

export function getRouterBasename(): string {
  return isCapacitorDistribution() ? '/' : '/app';
}

export function resolveServerUrl(path: string): string {
  if (!path) return path;
  if (/^(https?:|blob:|data:)/i.test(path)) return path;
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
}

export function getAndroidVersionCode(): number {
  const parsed = Number.parseInt(import.meta.env.VITE_APP_VERSION_CODE ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 12;
}
