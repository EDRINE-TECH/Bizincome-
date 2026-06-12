const CACHE_NAME = 'bizincome-cache-v4';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
  '/icon-72x72.png?v=3',
  '/icon-96x96.png?v=3',
  '/icon-128x128.png?v=3',
  '/icon-144x144.png?v=3',
  '/icon-152x152.png?v=3',
  '/icon-192x192.png?v=3',
  '/icon-384x384.png?v=3',
  '/icon-512x512.png?v=3',
  '/maskable-icon-192x192.png?v=3',
  '/maskable-icon-512x512.png?v=3',
  '/screenshot-desktop.png?v=3',
  '/screenshot-mobile.png?v=3'
];

// Inline elegant offline page content
const OFFLINE_HTML = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Bizincome - Offline Mode</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: #ffffff;
            color: #000000;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            padding: 20px;
            box-sizing: border-box;
            text-align: center;
        }
        .container {
            max-width: 450px;
            padding: 30px;
            background: #fafafa;
            border-radius: 12px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.05);
            border: 1px solid #eaeaea;
        }
        .icon {
            font-size: 48px;
            margin-bottom: 16px;
        }
        h1 {
            font-size: 24px;
            margin-bottom: 12px;
            font-weight: 600;
        }
        p {
            font-size: 15px;
            color: #666666;
            line-height: 1.5;
            margin-bottom: 24px;
        }
        .btn {
            display: inline-block;
            background-color: #000000;
            color: #ffffff;
            padding: 12px 24px;
            font-size: 14px;
            font-weight: 500;
            text-decoration: none;
            border-radius: 6px;
            transition: background-color 0.2s;
        }
        .btn:hover {
            background-color: #333333;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="icon">🔌</div>
        <h1>You are Offline</h1>
        <p>It looks like you don't have an active internet connection. Bizincome's offline mode keeps previously visited pages and transactions loaded, but some database operations require sync.</p>
        <a href="javascript:window.location.reload();" class="btn">Retry Connection</a>
    </div>
</body>
</html>
`;

// Install Stage
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Caching core assets...');
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => {
      return self.skipWaiting();
    })
  );
});

// Activate Stage
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('[Service Worker] Clearing old cache:', cache);
            return caches.delete(cache);
          }
        })
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// Fetch Interception Strategy
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Skip caching for:
  // 1. Non-GET requests
  // 2. Database/API sync requests (e.g., Supabase endpoints)
  // 3. Browser extension assets or other external non-http protocols
  if (
    request.method !== 'GET' ||
    !url.protocol.startsWith('http') ||
    url.hostname.includes('supabase.co') ||
    url.pathname.includes('/api/') ||
    url.hostname.includes('cloudinary.com')
  ) {
    // Network-only for dynamic database synchronizations and API calls
    return;
  }

  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        // Fetch new version in background (Stale-While-Revalidate)
        fetch(request)
          .then((networkResponse) => {
            if (networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, networkResponse);
              });
            }
          })
          .catch(() => {
            // Silence network-failure when updating stale caches in background
          });
        return cachedResponse;
      }

      // If not in cache, fallback to live network
      return fetch(request)
        .then((networkResponse) => {
          // Cache successful responses for subsequent visits
          if (networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch((error) => {
          // If offline and request is an HTML page, show custom fallback page
          if (request.headers.get('accept') && request.headers.get('accept').includes('text/html')) {
            return new Response(OFFLINE_HTML, {
              status: 200,
              headers: { 'Content-Type': 'text/html; charset=utf-8' }
            });
          }
          // Otherwise fail gracefully
          throw error;
        });
    })
  );
});

// Allow app to trigger client reload when service worker updates
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
