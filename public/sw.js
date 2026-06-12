const CACHE_NAME = 'bizincome-cache-v1781298231865';

const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
  '/icon-72x72.png',
  '/icon-96x96.png',
  '/icon-128x128.png',
  '/icon-144x144.png',
  '/icon-152x152.png',
  '/icon-192x192.png',
  '/icon-384x384.png',
  '/icon-512x512.png',
  '/maskable-icon-192x192.png',
  '/maskable-icon-512x512.png',
  '/screenshot-desktop.png',
  '/screenshot-mobile.png'
];

// Offline emergency fallback shell
const OFFLINE_SHELL_HTML = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Bizincome - Offline Mode</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background-color: #0f172a;
            color: #ffffff;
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
            padding: 32px;
            background: #1e293b;
            border-radius: 16px;
            box-shadow: 0 10px 25px -5px rgba(0,0,0,0.3), 0 8px 10px -6px rgba(0,0,0,0.3);
            border: 1px solid #334155;
        }
        .icon {
            font-size: 56px;
            margin-bottom: 20px;
        }
        h1 {
            font-size: 24px;
            margin-bottom: 12px;
            font-weight: 700;
            color: #f8fafc;
        }
        p {
            font-size: 15px;
            color: #94a3b8;
            line-height: 1.6;
            margin-bottom: 24px;
        }
        .btn {
            display: inline-block;
            background-color: #2563eb;
            color: #ffffff;
            padding: 12px 28px;
            font-size: 14px;
            font-weight: 600;
            text-decoration: none;
            border-radius: 8px;
            transition: background-color 0.15s;
        }
        .btn:hover {
            background-color: #1d4ed8;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="icon">🔌</div>
        <h1>Offline Connection Required</h1>
        <p>You are currently offline and this page is not cached yet. Please reconnect to the internet to load Bizincome's local workspace database.</p>
        <a href="javascript:window.location.reload();" class="btn">Retry Loading</a>
    </div>
</body>
</html>
`;

// Install stage: Pack core layout elements instantly
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Precaching initial layout requirements...');
      // Use cache.addAll with a map/catch to prevent a single missing asset from breaking the whole install
      return Promise.all(
        ASSETS_TO_CACHE.map((url) => {
          return cache.add(url).catch((err) => {
            console.warn(`[Service Worker] Failed to seed cache for: ${url}`, err);
          });
        })
      );
    }).then(() => {
      return self.skipWaiting();
    })
  );
});

// Activate stage: Dynamic cache cleanup of previous deployments
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((allCacheNames) => {
      return Promise.all(
        allCacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('[Service Worker] Cleaning deprecated cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      // Force immediate active control of running clients without needing pages reload
      return self.clients.claim();
    })
  );
});

// Interception and caching flow
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Bypass service worker for integrations, state synchronization, and dynamic cloud services
  if (
    request.method !== 'GET' ||
    !url.protocol.startsWith('http') ||
    url.hostname.includes('supabase.co') ||
    url.pathname.includes('/api/') ||
    url.hostname.includes('cloudinary.com')
  ) {
    return; // Let browser make direct network request
  }

  // 1. Navigation / Document Requests (like /, /sales, /inventory, etc.)
  // Strategy: Network-First with direct Cache fallback to '/index.html'
  const isNavigation = request.mode === 'navigate' || 
                       (request.headers.get('accept') && request.headers.get('accept').includes('text/html'));

  if (isNavigation) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              // Cache standard index containers for offline recovery
              cache.put('/', responseToCache.clone());
              cache.put('/index.html', responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // If offline or connection fails, instantly return cached SPA index.html
          return caches.match('/index.html').then((cachedIndex) => {
            if (cachedIndex) {
              return cachedIndex;
            }
            return caches.match('/').then((cachedRoot) => {
              if (cachedRoot) {
                return cachedRoot;
              }
              // Emergency fallback Response if indexing has never completed offline
              return new Response(OFFLINE_SHELL_HTML, {
                status: 200,
                headers: { 'Content-Type': 'text/html; charset=utf-8' }
              });
            });
          });
        })
    );
    return;
  }

  // 2. Static Compiled Assets (Vite bundled hashed files under /assets/)
  // Strategy: Cache-First. Since filenames contain built-in content hashes,
  // once cached, they can be served locally forever. When a new release is built,
  // index.html points to new hash filenames that are fetched and cached instantly.
  const isViteAsset = url.pathname.includes('/assets/');

  if (isViteAsset) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseToCache);
            });
          }
          return networkResponse;
        }).catch((err) => {
          console.error('[Service Worker] Failed to retrieve asset:', url.pathname, err);
          // Return default failed state gracefully
          return new Response('Asset not available offline', { status: 404 });
        });
      })
    );
    return;
  }

  // 3. Simple static public assets (icons, images, configs)
  // Strategy: Stale-While-Revalidate. Return local cached value instantly,
  // then fetch and update the cached content in the background.
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        // Fetch fresh copy in the background
        fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, networkResponse);
              });
            }
          })
          .catch(() => {
            // SWR dynamic network refresh failed, ignore safe to keep stale cache
          });
        return cachedResponse;
      }

      // If missing from cache, populate from live network
      return fetch(request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
        }
        return networkResponse;
      });
    })
  );
});

// Update hook: Instantly update running clients on signal
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
