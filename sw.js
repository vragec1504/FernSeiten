// Macht die App ohne Internet nutzbar. Eigene Dateien: erst Netz, bei Funkstille der Vorrat. Fotos: erst der Vorrat.
const VORRAT = "fernseiten-12", FOTOS = "fernseiten-fotos";
const DATEIEN = ["./", "index.html", "stil.css", "daten.js", "rechnen.js", "reisezeit.js", "warnungen.js", "strecke.js", "vorbereitung.js", "fotos.js", "experte.js", "heft.js", "begleiter.js", "verbindungen.js", "tagebuch.js", "seiten.js", "app.js", "jspdf.js", "html2canvas.js",
  "schrift-titel.woff2", "schrift-titel-ext.woff2", "schrift-text.woff2", "schrift-text-ext.woff2", "start-hoch.jpg", "start-breit.jpg", "himmel.jpg", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
const FEST = /(jspdf|html2canvas)\.js$|\.(woff2|png|jpg)$/;

self.addEventListener("install", e => e.waitUntil(caches.open(VORRAT).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("fernseiten-") && n !== VORRAT && n !== FOTOS).map(n => caches.delete(n)))).then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (/^(upload|thumb)\.wikimedia\.org$/.test(url.hostname)) { if (e.request.mode === "cors") e.respondWith(foto(e.request)); return; }
  if (url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  e.respondWith(FEST.test(url.pathname) ? vorratZuerst(e.request) : netzZuerst(e.request));
});

async function foto(anfrage) {
  const c = await caches.open(FOTOS), da = await c.match(anfrage.url);
  if (da) return da;
  const a = await fetch(anfrage);
  if (a.ok) {
    await c.put(anfrage.url, a.clone()).catch(() => {});
    const alle = await c.keys();
    if (alle.length > 300) await c.delete(alle[0]);
  }
  return a;
}
async function vorratZuerst(anfrage) {
  const c = await caches.open(VORRAT);
  return (await c.match(anfrage, { ignoreSearch: true })) || fetch(anfrage);
}
async function netzZuerst(anfrage) {
  const c = await caches.open(VORRAT);
  const netz = fetch(anfrage.url, { cache: "no-cache" }).then(a => { if (a.ok) c.put(anfrage.url.split("#")[0], a.clone()); return a; });
  const vorrat = () => c.match(anfrage, { ignoreSearch: true }).then(a => a || (anfrage.mode === "navigate" ? c.match("index.html") : undefined));
  const zuLangsam = new Promise(f => setTimeout(f, 3500)).then(vorrat);
  try { return (await Promise.race([netz, zuLangsam])) || (await netz); } catch { return (await vorrat()) || Response.error(); }
}
