export function resolveMediaUrl(
  path: string | null | undefined,
  baseUrl = '',
): string | null {
  const trimmed = (path ?? '').trim();
  if (!trimmed) return null;
  if (/^(https?:|blob:|data:)/i.test(trimmed)) return trimmed;
  const normalizedBase = baseUrl.trim().replace(/\/+$/, '');
  if (!normalizedBase) return trimmed;
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${normalizedBase}${normalizedPath}`;
}

export function resolveRequiredMediaUrl(path: string, baseUrl = ''): string {
  return resolveMediaUrl(path, baseUrl) ?? path;
}
