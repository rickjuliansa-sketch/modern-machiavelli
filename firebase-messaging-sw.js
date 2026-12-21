// Shows the "new briefing" alert when the app is closed. Only used once Firebase is set up.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch {}
  const n = d.notification || d.data || {};
  e.waitUntil(self.registration.showNotification(n.title || 'New briefing', {
    body: n.body || 'A new Modern Machiavelli briefing is out.',
    icon: '../icons/icon-192.png', badge: '../icons/favicon-48.png', data: {url: n.url || (d.data && d.data.url) || '../#home'}
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data.url, self.registration.scope).href;
  e.waitUntil(clients.matchAll({type: 'window', includeUncontrolled: true}).then(list => {
    const w = list.find(c => c.url.startsWith(new URL('../', self.registration.scope).href));
    return w ? w.navigate(url).then(c => c && c.focus()) : clients.openWindow(url);
  }));
});
