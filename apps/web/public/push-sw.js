// Shows messages for games and opens the game when one is tapped. It has no fetch handler, so it never stands between the pages and the server.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let said = {};
  try {
    said = e.data?.json() ?? {};
  } catch {
    // Browsers want something shown for every push, so it goes on with the plain words.
  }
  // Only pages of this site.
  const asked = URL.canParse(String(said.url), self.location.origin) ? new URL(String(said.url), self.location.origin) : null;
  const url = said.url && asked?.origin === self.location.origin ? asked.pathname + asked.hash : '/';
  e.waitUntil(self.registration.showNotification(String(said.title ?? '16bit.ink'), {
    body: String(said.body ?? ''), icon: '/icons/16bitink-192.png', tag: url, renotify: true, data: { url },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const to = new URL(e.notification.data?.url ?? '/', self.location.origin);
  e.waitUntil((async () => {
    const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const page = pages.find((c) => new URL(c.url).pathname === to.pathname);
    if (!page) return self.clients.openWindow(to.href);
    try {
      await page.focus();
      // Only the part after the # changes, so a running game stays and reads the invitation.
      return await page.navigate(to.href);
    } catch {
      return self.clients.openWindow(to.href);
    }
  })());
});
