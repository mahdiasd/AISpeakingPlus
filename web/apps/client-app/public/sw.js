/* AI Speaking Plus service worker (scope /app/).
 *
 * Receives FCM web pushes directly through the standard `push` event (no gstatic scripts), so
 * it works without reaching Google CDNs. Payload shape sent by the backend / Firebase console:
 *   { notification?: {title, body, icon, tag, ...}, data?: {title, body, screen, stage_id, url, tag},
 *     fcmOptions?: {link} }
 * Keep route mapping in sync with src/notifications/pushDeepLink.ts.
 */
const BASE = '/app';
const DEFAULT_ICON = BASE + '/android-chrome-192x192.png';
const DEFAULT_BADGE = BASE + '/favicon-32x32.png';

const SCREEN_ROUTES = {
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
const HASH_ROUTES = {
  subscription: '/subscription',
  profile: '/profile',
  stages: '/stages',
  main: '/home',
  leitner: '/leitner',
};

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function routeFromUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  let parsed;
  try {
    parsed = new URL(rawUrl.trim(), self.location.origin + BASE + '/');
  } catch (e) {
    return null;
  }
  if (parsed.origin !== self.location.origin) return null;
  const hash = parsed.hash.replace(/^#\/?/, '');
  if (hash) {
    const parts = hash.split('?');
    const name = parts[0] || '';
    if (name === 'chat') {
      const stageId = new URLSearchParams(parts[1] || '').get('stageId');
      if (stageId) return '/chat/' + encodeURIComponent(stageId);
    }
    if (HASH_ROUTES[name]) return HASH_ROUTES[name];
  }
  const path = parsed.pathname.replace(/^\/app(?=\/|$)/, '') || '/';
  return path + parsed.search;
}

function resolveRoute(data, fcmLink) {
  const fromLink = routeFromUrl(data.url) || routeFromUrl(fcmLink);
  if (fromLink) return fromLink;
  const stageId = data.stage_id || data.stageId;
  const screen = String(data.screen || '').trim().toLowerCase();
  if (stageId) return '/chat/' + encodeURIComponent(stageId);
  if (!screen || screen === 'none') return null;
  return SCREEN_ROUTES[screen] || '/home';
}

function parsePayload(event) {
  if (!event.data) return {};
  try {
    return event.data.json() || {};
  } catch (e) {
    return { notification: { body: event.data.text() } };
  }
}

self.addEventListener('push', (event) => {
  const payload = parsePayload(event);
  const notification = payload.notification || {};
  const data = payload.data || {};
  const fcmLink = payload.fcmOptions && payload.fcmOptions.link;

  const title = notification.title || data.title || payload.title || 'AI Speaking Plus';
  const body = notification.body || data.body || data.message || payload.body || '';
  const route = resolveRoute(data, fcmLink || payload.url);
  const tag = notification.tag || data.tag || undefined;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const focused = windows.find((client) => client.visibilityState === 'visible');
      if (focused) {
        // The app is on screen: show the in-app banner instead of a system notification.
        focused.postMessage({ type: 'AISPEAKING_PUSH_RECEIVED', title, body, path: route });
        return undefined;
      }
      const options = {
        body,
        icon: notification.icon || data.icon || DEFAULT_ICON,
        badge: DEFAULT_BADGE,
        dir: 'rtl',
        lang: 'fa',
        data: { route },
      };
      if (tag) options.tag = tag;
      const image = notification.image || data.image;
      if (image) options.image = image;
      return self.registration.showNotification(title, options);
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const route = event.notification.data && event.notification.data.route;
  const targetPath = route || '/';
  const targetUrl = new URL(BASE + (targetPath === '/' ? '/' : targetPath), self.location.origin).href;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const existing = windows.find((client) => client.url.startsWith(self.location.origin + BASE));
      if (existing) {
        await existing.focus();
        existing.postMessage({ type: 'AISPEAKING_PUSH_NAVIGATE', path: targetPath });
        return undefined;
      }
      return self.clients.openWindow ? self.clients.openWindow(targetUrl) : undefined;
    })(),
  );
});
