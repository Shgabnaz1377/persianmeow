/*
 * Web reminders (scripts/send-reminders.mjs sends them). Loaded into the service worker that vite-plugin-pwa
 * generates (workbox.importScripts in vite.config.ts), so caching stays exactly as the plugin writes it.
 * The text arrives in the push, already in the learner's language: { title, body }.
 */
/* global self, clients */
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }
  const scope = self.registration.scope
  const title = data.title || (scope.includes('/begociao/') ? 'Bego Ciao' : 'PersianMeow')
  // iPhone requires every push to show a notification, so one is always shown.
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || '',
    icon: new URL('icon-192.png', scope).href,
    badge: new URL('icon-192.png', scope).href,
    tag: 'daily-reminder',
    data: { url: new URL('./#/', scope).href },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || new URL('./#/', self.registration.scope).href
  event.waitUntil((async () => {
    const open = await clients.matchAll({ type: 'window', includeUncontrolled: true })
    const scope = self.registration.scope
    // Bego Ciao lives in a subfolder of PersianMeow's site: PersianMeow's reminder must not open a Bego Ciao tab.
    const mine = open.find((c) => c.url.startsWith(scope) && (scope.includes('/begociao/') || !c.url.includes('/begociao/')))
    if (mine) {
      await mine.focus()
      if ('navigate' in mine) await mine.navigate(url).catch(() => {})
      return
    }
    await clients.openWindow(url)
  })())
})
