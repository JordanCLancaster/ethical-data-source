// Ed's Ethical Data Source - service worker (installable app + offline fallback).
// Pages are always fetched fresh when online (counts change); only the shell is cached.
// Nothing a person types (reports, codes, account pages) is ever cached.
const V = "eds-v2"; // bump whenever cached files change
const SHELL = ["/offline", "/app.js", "/manifest.webmanifest", "/brand/ed.svg", "/brand/icon-192.png",
  "/fonts/atkinson-hyperlegible-latin-400-normal.woff2", "/fonts/atkinson-hyperlegible-latin-700-normal.woff2"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (/^\/(account|my|report|search|anonymous)/.test(u.pathname)) {
    if (r.mode === "navigate") e.respondWith(fetch(r).catch(() => caches.match("/offline")));
    return;
  }
  if (r.mode === "navigate") { e.respondWith(fetch(r).catch(() => caches.match("/offline"))); return; }
  // app.js changes with every release: network first, cached copy only when offline.
  if (u.pathname === "/app.js") { e.respondWith(fetch(r).then((res) => { const c = res.clone(); caches.open(V).then((cc) => cc.put(r, c)); return res; }).catch(() => caches.match(r))); return; }
  if (/^\/(fonts|brand)\//.test(u.pathname)) e.respondWith(caches.match(r).then((m) => m || fetch(r).then((res) => { const c = res.clone(); caches.open(V).then((cc) => cc.put(r, c)); return res; })));
});
