const CACHE_NAME = "my2027-app-v10";
const STATIC_ASSETS = [
  "/",
  "/dashboard",
  "/more",
  "/offline",
  "/manifest.webmanifest",
  "/audio/adhan.mp3",
  "/icons/ribbon-192.png",
  "/icons/ribbon-512.png",
  "/icons/ribbon-180.png",
  "/illustrations/diary/cover.webp",
  "/illustrations/diary/bow.webp",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;
  if (url.pathname.endsWith(".apk")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, clone));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return (await caches.match("/offline")) || new Response("Offline", { status: 503 });
        })
    );
    return;
  }

  const isImmutable =
    url.pathname.startsWith("/fonts/") ||
    url.pathname.startsWith("/audio/") ||
    url.pathname.startsWith("/illustrations/") ||
    url.pathname.startsWith("/icons/");

  if (isImmutable) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok && res.type === "basic") {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(request, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request)
        .then((res) => {
          if (res.ok && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});

self.addEventListener("push", (event) => {
  const payload = (() => {
    try {
      return event.data ? event.data.json() : {};
    } catch {
      return { title: "MY 2027", body: event.data?.text() || "" };
    }
  })();

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window" });
    const visible = windows.some(client => client.visibilityState === "visible");
    await self.registration.showNotification(payload.title || "MY 2027", {
      body: payload.body || "تذكير لطيف من تطبيقك.",
      icon: "/icons/ribbon-192.png", badge: "/icons/ribbon-192.png",
      dir: "rtl", lang: "ar", silent: visible || !!payload.silent,
      tag: payload.tag, data: { url: payload.url || "/notifications" },
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const url = new URL(event.notification.data?.url || "/notifications", self.location.origin);
    if (url.origin !== self.location.origin) return;
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const match = windows.find(client => client.url === url.href);
    if (match) return match.focus();
    return self.clients.openWindow(url.href);
  })());
});
