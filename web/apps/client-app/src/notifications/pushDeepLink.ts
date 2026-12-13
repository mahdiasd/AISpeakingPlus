/**
 * Resolves the in-app route (relative to the router basename `/app`) a push notification
 * should open. Mirrors the logic inside `public/sw.js`; keep both in sync.
 *
 * Backend payload keys: `url`, `screen`, `stage_id` / `stageId`.
 */
export interface PushLinkData {
  readonly url?: string | null;
  readonly screen?: string | null;
  readonly stage_id?: string | null;
  readonly stageId?: string | null;
}

const SCREEN_ROUTES: Readonly<Record<string, string>> = {
  subscription: '/subscription',
  sub: '/subscription',
  vip: '/subscription',
  profile: '/profile',
  stages: '/stages',
  stages_list: '/stages',
  leitner: '/leitner',
  leaderboard: '/leaderboard',
  main: '/home',
  home: '/home',
  login: '/login',
};

const HASH_ROUTES: Readonly<Record<string, string>> = {
  subscription: '/subscription',
  profile: '/profile',
  stages: '/stages',
  main: '/home',
  leitner: '/leitner',
};

function stripBase(pathname: string): string {
  const withoutBase = pathname.replace(/^\/app(?=\/|$)/, '');
  return withoutBase.length > 0 ? withoutBase : '/';
}

function fromUrl(rawUrl: string, origin: string): string | null {
  const raw = rawUrl.trim();
  if (!raw) return null;
  let parsed: URL;
  try {
    parsed = new URL(raw, `${origin}/app/`);
  } catch {
    return null;
  }
  if (parsed.origin !== origin) return null;

  // Legacy Compose-web hash links: `/#chat?stageId=x`, `/#subscription`.
  const hash = parsed.hash.replace(/^#\/?/, '');
  if (hash) {
    const [name = '', query = ''] = hash.split('?');
    if (name === 'chat') {
      const stageId = new URLSearchParams(query).get('stageId');
      if (stageId) return `/chat/${encodeURIComponent(stageId)}`;
    }
    const mapped = HASH_ROUTES[name];
    if (mapped) return mapped;
  }

  const path = stripBase(parsed.pathname);
  return `${path}${parsed.search}`;
}

export function resolvePushRoute(data: PushLinkData, origin: string): string | null {
  if (data.url) {
    const fromLink = fromUrl(data.url, origin);
    if (fromLink) return fromLink;
  }
  const stageId = data.stage_id ?? data.stageId;
  const screen = (data.screen ?? '').trim().toLowerCase();
  if (stageId) return `/chat/${encodeURIComponent(stageId)}`;
  if (!screen || screen === 'none') return null;
  return SCREEN_ROUTES[screen] ?? '/home';
}
