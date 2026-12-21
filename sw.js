/* FDI offline shell, version 0.4.3. Scope stays inside the current deployment. */
"use strict";
const ROOT = new URL(self.registration.scope);
const PREFIX = "fdi-pwa:" + ROOT.href + ":";
const CACHE_NAME = PREFIX + "0.4.3";
const FILES = [
  "index.html",
  "style.css",
  "app.js",
  "data.js",
  "pwa.js",
  "manifest.webmanifest",
  "assets/brand-lockup.webp",
  "assets/brand.webp",
  "assets/esg-0.webp",
  "assets/esg-1.webp",
  "assets/esg-2.webp",
  "assets/hero.webp",
  "assets/intro-0.webp",
  "assets/intro-1.webp",
  "assets/intro-2.webp",
  "assets/intro-3.webp",
  "assets/intro-4.webp",
  "assets/intro-5.webp",
  "assets/lee.webp",
  "assets/park.webp",
  "assets/research-0.webp",
  "assets/research-1.webp",
  "assets/research-2.webp",
  "assets/research-3.webp",
  "assets/research-4.webp",
  "assets/research-5.webp",
  "assets/ryu.webp",
  "assets/topic-0.webp",
  "assets/topic-1.webp",
  "assets/topic-10.webp",
  "assets/topic-11.webp",
  "assets/topic-12.webp",
  "assets/topic-13.webp",
  "assets/topic-14.webp",
  "assets/topic-15.webp",
  "assets/topic-16.webp",
  "assets/topic-17.webp",
  "assets/topic-18.webp",
  "assets/topic-19.webp",
  "assets/topic-2.webp",
  "assets/topic-3.webp",
  "assets/topic-4.webp",
  "assets/topic-5.webp",
  "assets/topic-6.webp",
  "assets/topic-7.webp",
  "assets/topic-8.webp",
  "assets/topic-9.webp",
  "assets/vision-0.webp",
  "assets/vision-1.webp",
  "assets/vision-2.webp",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/icon-maskable-512.png",
  "assets/apple-touch-icon.png"
];
const ASSETS = new Set(FILES.map(file => new URL(file, ROOT).href));
const INDEX = new URL("index.html", ROOT).href;

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Do not cache video, future PDFs, external sites or unlisted resources.
    await cache.addAll([...ASSETS].map(url => new Request(url, {cache: "reload"})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function networkFirst(request, fallbackURL) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request, {cache: "no-cache"});
    if (response.ok) {
      try { await cache.put(fallbackURL, response.clone()); } catch (err) {}
      return response;
    }
    // Explicit HTTP failures should remain visible when there is no stored copy.
    return (await cache.match(fallbackURL)) || response;
  } catch (err) {
    return (await cache.match(fallbackURL)) || Response.error();
  }
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const url = new URL(request.url);
  if (url.origin !== ROOT.origin || !url.pathname.startsWith(ROOT.pathname)) return;
  const normalized = new URL(url.pathname, ROOT.origin).href;
  // This single-page website uses hash routes. Never rewrite unrelated paths.
  if (request.mode === "navigate" && (normalized === ROOT.href || normalized === INDEX)) {
    event.respondWith(networkFirst(request, INDEX));
    return;
  }
  if (ASSETS.has(normalized)) event.respondWith(networkFirst(request, normalized));
});
