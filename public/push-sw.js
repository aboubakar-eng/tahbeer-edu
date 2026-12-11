/* eslint-disable no-restricted-globals */
/**
 * Tahbeer 2.0 Web Push Service Worker Handler
 * يعمل بشكل مستقل في بيئة التطوير، ويُدمج تلقائياً داخل Workbox SW عبر importScripts في الإنتاج.
 * يدعم إشعارات الخلفية والعداد الأحمر على أيقونة التطبيق الخارجية (App Icon Badge) في iOS / Android.
 */

async function updateSwAppBadge(count) {
  try {
    const nav = self.navigator;
    if (!nav) return;
    if (typeof count === 'number' && count > 0 && typeof nav.setAppBadge === 'function') {
      await nav.setAppBadge(count);
    } else if ((!count || count <= 0) && typeof nav.clearAppBadge === 'function') {
      await nav.clearAppBadge();
    }
  } catch {
    // Ignore if platform does not support Badging API
  }
}

self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      let payload = {
        title: 'إشعار جديد من تحبير',
        body: 'لديك رسالة جديدة في شات تحبير',
        icon: '/logo.png',
        badge: '/logo.png',
        tag: 'tahbeer-notification',
        channel: 'announcements',
        notificationId: null,
        priority: 'normal',
        unreadCount: 1,
        url: '/?openBell=announcements',
      };

      if (event.data) {
        try {
          const parsed = event.data.json();
          if (parsed && typeof parsed === 'object') {
            payload = { ...payload, ...parsed };
          }
        } catch {
          try {
            const text = event.data.text();
            if (text) payload.body = text;
          } catch {
            // Keep defaults
          }
        }
      }

      // Update the red app icon badge on iOS / Android home screen
      const badgeCount =
        typeof payload.unreadCount === 'number' && payload.unreadCount > 0
          ? payload.unreadCount
          : 1;
      await updateSwAppBadge(badgeCount);

      // Skip OS push banner if user is actively focused inside the app tab (in-app toast handles it)
      try {
        const windowClients = await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true,
        });
        const hasFocusedVisibleClient = windowClients.some(
          (client) => client.focused && client.visibilityState === 'visible'
        );
        if (hasFocusedVisibleClient) {
          return;
        }
      } catch {
        // Proceed to show notification if clients check fails
      }

      const safeUrl =
        typeof payload.url === 'string' && payload.url.startsWith('/')
          ? payload.url
          : '/?openBell=announcements';

      const vibratePattern =
        payload.priority === 'urgent'
          ? [220, 100, 220, 100, 220]
          : [160, 80, 160];

      await self.registration.showNotification(String(payload.title || 'تحبير'), {
        body: String(payload.body || ''),
        icon: payload.icon || '/logo.png',
        badge: payload.badge || '/logo.png',
        tag: String(payload.tag || 'tahbeer-notification'),
        renotify: true,
        dir: 'rtl',
        lang: 'ar',
        vibrate: vibratePattern,
        data: {
          url: safeUrl,
          channel: payload.channel === 'general_chat' ? 'general_chat' : 'announcements',
          notificationId: payload.notificationId || null,
        },
      });
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const data = (event.notification && event.notification.data) || {};
  const channel = data.channel === 'general_chat' ? 'general_chat' : 'announcements';
  const notificationId = data.notificationId || null;
  const safeUrl =
    typeof data.url === 'string' && data.url.startsWith('/')
      ? data.url
      : `/?openBell=${channel}`;

  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const client of windowClients) {
        try {
          if (client.url && new URL(client.url).origin === self.location.origin) {
            if ('focus' in client) {
              await client.focus();
            }
            client.postMessage({
              type: 'TAHBEER_OPEN_BELL',
              channel,
              notificationId,
            });
            return;
          }
        } catch {
          // Continue to next client
        }
      }

      if (self.clients.openWindow) {
        await self.clients.openWindow(safeUrl);
      }
    })()
  );
});
