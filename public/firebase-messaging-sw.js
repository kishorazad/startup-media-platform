/* Firebase Messaging service worker for Startup Media web push. */
importScripts('https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js')
importScripts('/api/push/firebase-config')

if (self.__FIREBASE_CONFIG__) {
  firebase.initializeApp(self.__FIREBASE_CONFIG__)
  const messaging = firebase.messaging()
  messaging.onBackgroundMessage((payload) => {
    const title = payload.notification?.title || 'Startup Media'
    const options = {
      body: payload.notification?.body || 'A new story is available.',
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      data: payload.data || {},
    }
    self.registration.showNotification(title, options)
  })
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = event.notification.data?.url || '/'
  event.waitUntil(self.clients.openWindow(target))
})
