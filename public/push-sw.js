/* ═══════════════════════════════════════════════════════════════════════════════
   ADIN PORTAL — ADMIN PUSH NOTIFICATION SERVICE WORKER EXTENSION
   Handles:
   1. Background Web Push events (when app is closed or minimized)
   2. Notification click deep-linking into the exact Admin Console route
   ═══════════════════════════════════════════════════════════════════════════════ */

self.addEventListener('push', (event) => {
  const defaultLogo = new URL('/logo.png', self.location.origin).href;
  let payload = {
    title: 'Labour Platform Admin',
    body: 'A new system update or message has arrived.',
    icon: defaultLogo,
    badge: defaultLogo,
    url: '/platform/operations',
    tag: 'platform-admin-push',
    severity: 'info'
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        ...payload,
        ...parsed,
        body: parsed.body || parsed.message || payload.body,
        url: parsed.url || parsed.actionUrl || payload.url
      };
    } catch (e) {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  const resolvedIcon = payload.icon ? new URL(payload.icon, self.location.origin).href : defaultLogo;
  const resolvedBadge = payload.badge ? new URL(payload.badge, self.location.origin).href : defaultLogo;
  const shortBody = String(payload.body || '').trim();
  const displayBody = shortBody.length > 140 ? `${shortBody.slice(0, 137)}...` : shortBody;

  const options = {
    body: displayBody,
    icon: resolvedIcon,
    badge: resolvedBadge,
    tag: payload.tag || `admin-push-${Date.now()}`,
    renotify: true,
    requireInteraction: payload.severity === 'urgent' || payload.severity === 'error',
    vibrate: payload.severity === 'urgent' ? [200, 100, 200, 100, 200] : [150, 75, 150],
    data: {
      url: payload.url || '/platform/operations',
      notificationId: payload.id || null,
      category: payload.category || 'dashboard'
    }
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetPath = (event.notification.data && event.notification.data.url) || '/platform/operations';
  const targetUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Focus an existing admin tab and ask React Router to navigate cleanly
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          client.postMessage({
            type: 'NAVIGATE_FROM_PUSH',
            url: targetPath,
            notificationId: event.notification.data?.notificationId || null
          });
          return client.focus();
        }
      }
      // Otherwise open a new window at the exact deep link
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return null;
    })
  );
});
