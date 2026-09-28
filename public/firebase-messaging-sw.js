self.addEventListener('push', (event) => {
  const payload = event.data?.json() ?? {};
  const notification = payload.notification ?? {};
  const data = payload.data ?? {};

  event.waitUntil(
    self.registration.showNotification(notification.title ?? 'NUGO 방문 알림', {
      body: notification.body ?? data.body ?? '새로운 현관 방문이 있습니다.',
      icon: '/nugo-icon.svg',
      badge: '/nugo-icon.svg',
      data: { url: data.url ?? '/' },
      tag: data.visitId ?? 'nugo-visit',
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = new URL(event.notification.data?.url ?? '/', self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const openClient = clients.find((client) => client.url === targetUrl);
      return openClient ? openClient.focus() : self.clients.openWindow(targetUrl);
    }),
  );
});
