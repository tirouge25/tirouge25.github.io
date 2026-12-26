// Hors ligne : tout est gardé sur l'appareil à la première visite.
// Le numéro est remplacé par Outils/publier-web.sh à chaque publication ; la nouvelle version sert à l'ouverture suivante.
const CACHE = "flechettes-0.2-20261225204841";
const FICHIERS = ["./", "index.html", "moteur.js", "manifest.webmanifest", "icone-180.png", "icone-192.png", "icone-512.png"];

self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));

self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("flechettes-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
