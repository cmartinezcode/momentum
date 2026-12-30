/* Momentum — service worker notification helpers (imported by the Workbox service worker). */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = new URL('/#/hoy', self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) {
        if ('focus' in client) {
          try {
            if ('navigate' in client && client.url !== targetUrl) await client.navigate(targetUrl);
          } catch (_error) {
            /* navigation may be blocked; focusing is still useful */
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
      return undefined;
    })(),
  );
});
