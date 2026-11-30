const CACHE_NAME = "app-assets-v4";
const OFFLINE_URL = "/offline.html";
// The SPA serves the same HTML (the app shell) for every route. The last shell
// loaded online is saved under this key so the app can open offline.
const SHELL_URL = "/";
// Never precache the shell at install. Its HTML embeds Vite-hashed asset URLs,
// and only a shell saved during a real page load has its chunks cached with it.
const urlsToCache = [
  OFFLINE_URL,
  "/icon/icon-192.png",
  "/icon/icon-512.png",
  "/icon/icon-maskable-192.png",
  "/icon/icon-maskable-512.png",
];
const matchCached = (request) => caches.match(request, { cacheName: CACHE_NAME });
const isHtml = (response) => (response.headers.get("content-type") ?? "").includes("text/html");

// Install event - cache the offline page and icons (not the app shell).
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => Promise.allSettled(urlsToCache.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  );
});

// Fetch event - network first, fall back to cache
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  let url;
  try {
    url = new URL(event.request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) {
    return;
  }

  // Never intercept auth paths (OIDC callbacks need their query params).
  if (url.pathname.startsWith("/auth")) {
    return;
  }

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok && isHtml(response)) {
            const shellToCache = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(SHELL_URL, shellToCache));
          }
          return response;
        })
        .catch(() =>
          matchCached(SHELL_URL)
            .then((shell) => shell ?? matchCached(OFFLINE_URL))
            .then((cached) => cached ?? new Response("Offline", { status: 503 })),
        ),
    );
    return;
  }

  if (!url.pathname.startsWith("/assets/") && !urlsToCache.includes(url.pathname)) {
    return;
  }

  // Hercules answers a missing file with the app's HTML (status 200), so treat
  // an HTML answer to a non-page request like a 404.
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (!response.ok || isHtml(response)) {
          return matchCached(event.request).then((cached) => cached ?? response);
        }
        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseToCache));
        return response;
      })
      .catch(() =>
        matchCached(event.request).then(
          (cached) => cached ?? new Response("Offline", { status: 503 }),
        ),
      ),
  );
});

// Activate event - delete this worker's old versioned caches only
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName.startsWith("app-assets-") && cacheName !== CACHE_NAME) {
              return caches.delete(cacheName);
            }
          }),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Every push must show a notification; Safari revokes the subscription after silent pushes
self.addEventListener("push", (event) => {
  const data = event.data?.json() ?? {};
  // Keep the page link so a tap can open the right screen.
  const options = { ...(data.options ?? {}), icon: "/icon/icon-192.png", data: { ...(data.options?.data ?? {}), ...(data.data ?? {}) } };
  event.waitUntil(self.registration.showNotification(data.title ?? "School of Purpose", options));
});

// Opens or focuses the app, going to the page the reminder is about when known.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const raw = event.notification.data?.url;
  const target = typeof raw === "string" && raw.startsWith("/") ? raw : "/";

  event.waitUntil(
    clients.matchAll({ type: "window" }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          if ("navigate" in client && target !== "/") client.navigate(target).catch(() => {});
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(target);
    }),
  );
});
