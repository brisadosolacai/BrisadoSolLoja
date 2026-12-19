const CACHE_NAME = "brisa-do-sol-app-v23-flat";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./lojista.html",
  "./manifest.json",
  "./manifest-lojista.json",
  "./app.css",
  "./data.js",
  "./finance-catalog.js",
  "./order-alerts.js",
  "./storage.js",
  "./app.js",
  "./lojista.js",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./hero-acai-splash.jpg",
  "./hero-acai.jpg",
  "./isopor-trad-200.jpg",
  "./isopor-trad-300.jpg",
  "./isopor-trad-500.jpg",
  "./embalagens-tamanhos.jpg",
  "./acai-gourmet.jpg",
  "./acai-garrafa.jpg",
  "./milkshake.jpg",
  "./premium-ferrero.jpg",
  "./premium-maracuja.jpg",
  "./premium-leitinho.jpg",
  "./premium-abacaxi.jpg",
  "./premium-pistache.jpg"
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
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    url.pathname.endsWith("/api-config.js") ||
    url.pathname.endsWith("/cloud-config.js")
  ) {
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && url.origin === self.location.origin) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "./lojista.html";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.includes("lojista.html") && "focus" in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
