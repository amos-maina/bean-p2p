/**
 * Service Worker for Beam Wallet
 * Handles push notifications and offline functionality
 */

// Listen for push events
self.addEventListener('push', (event: PushEvent) => {
  try {
    const data = event.data?.json() || {};
    const options: NotificationOptions = {
      body: data.body || 'New notification',
      icon: '/beam-icon-192.png',
      badge: '/beam-badge-72.png',
      tag: data.tag || 'beam-notification',
      data: data.data || {},
      requireInteraction: data.requireInteraction || false,
      actions: data.actions || [
        {
          action: 'open',
          title: 'Open',
        },
        {
          action: 'close',
          title: 'Close',
        },
      ],
    };

    event.waitUntil(
      self.registration.showNotification(data.title || 'Beam Wallet', options)
    );
  } catch (error) {
    console.error('Error handling push event:', error);
  }
});

// Listen for notification clicks
self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();

  const action = event.action;
  const data = event.notification.data || {};

  let clientUrl = '/';

  // Route to appropriate page based on notification type
  if (data.action === 'open_transactions') {
    clientUrl = '/transactions';
  } else if (data.action === 'open_settings') {
    clientUrl = '/settings';
  } else if (data.transferId) {
    clientUrl = `/transaction/${data.transferId}`;
  }

  if (action === 'close') {
    return;
  }

  event.waitUntil(
    // Check if there's already a window/tab open
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // If a window is already open, focus it
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if (client.url === clientUrl && 'focus' in client) {
          return client.focus();
        }
      }

      // Otherwise, open a new window
      if (clients.openWindow) {
        return clients.openWindow(clientUrl);
      }
    })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event: ExtendableEvent) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== 'beam-cache-v1') {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Install event - cache essential files
self.addEventListener('install', (event: ExtendableEvent) => {
  event.waitUntil(
    caches.open('beam-cache-v1').then((cache) => {
      return cache.addAll([
        '/',
        '/index.html',
        '/beam-icon-192.png',
        '/beam-badge-72.png',
      ]).catch(() => {
        // Silently fail if offline - it's ok for optional assets
      });
    })
  );
});

// Fetch event - serve from cache if available
self.addEventListener('fetch', (event: FetchEvent) => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // Skip API requests - always fetch fresh
  if (event.request.url.includes('/api/')) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((response) => {
      if (response) {
        return response;
      }

      return fetch(event.request).then((response) => {
        // Don't cache non-successful responses
        if (!response || response.status !== 200 || response.type === 'error') {
          return response;
        }

        // Clone and cache successful responses
        const responseToCache = response.clone();
        caches.open('beam-cache-v1').then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return response;
      });
    })
  );
});

// Sync event for offline transactions
self.addEventListener('sync', (event: any) => {
  if (event.tag === 'sync-transactions') {
    event.waitUntil(
      // Try to sync pending transactions
      fetch('http://localhost:3000/transactions/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      }).catch((error) => {
        console.error('Failed to sync transactions:', error);
      })
    );
  }
});