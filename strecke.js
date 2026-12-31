// Eigene Anreise: Startadresse, Straßenkilometer und Karte.
// Adressen und Orte: Photon von komoot. Strecken: OSRM-Server der FOSSGIS. Karten: OpenStreetMap.
// Die Dienste sind kostenlos und erlauben nur sparsame Nutzung, höchstens eine Anfrage pro Sekunde.
"use strict";

const ROUTEN_SERVER = ["https://routing.openstreetmap.de/routed-car/route/v1/driving/", "https://router.project-osrm.org/route/v1/driving/"];
const KACHELN = "https://tile.openstreetmap.org/";
const START_LAGER = "fernseiten.start";

// ---------- Startadresse ----------
function startLesen(s) {
  if (!s || typeof s !== "object" || !Number.isFinite(s.breite) || !Number.isFinite(s.laenge) || Math.abs(s.breite) > 85 || Math.abs(s.laenge) > 180) return null;
  const t = w => (typeof w === "string" ? w.trim().slice(0, 160) : "");
  return { text: t(s.text) || t(s.ort) || "Startpunkt", ort: t(s.ort), breite: s.breite, laenge: s.laenge };
}
const standardStart = () => { try { return startLesen(JSON.parse(localStorage.getItem(START_LAGER))); } catch { return null; } };
const standardStartMerken = s => { try { s ? localStorage.setItem(START_LAGER, JSON.stringify(s)) : localStorage.removeItem(START_LAGER); } catch {} };
/** Beim Teilen geht nur der Ort mit, nicht die genaue Adresse. */
const startGrob = s => s && { text: s.ort || "Startpunkt", ort: s.ort, breite: Math.round(s.breite * 50) / 50, laenge: Math.round(s.laenge * 50) / 50 };

let letzteAnfrage = 0;
async function holeJson(url) {
  const pause = letzteAnfrage + 1100 - Date.now();
  letzteAnfrage = Math.max(Date.now(), letzteAnfrage + 1100);
  if (pause > 0) await new Promise(f => setTimeout(f, pause));
  const ab = new AbortController(), uhr = setTimeout(() => ab.abort(), 15000);
  try {
    const a = await fetch(url, { signal: ab.signal });
    if (!a.ok && a.status !== 400) throw new Error("Antwort " + a.status);
    return await a.json();
  } finally { clearTimeout(uhr); }
}

const ausPhoton = f => {
  const p = f.properties || {}, [laenge, breite] = (f.geometry || {}).coordinates || [], land = (p.countrycode || "").toUpperCase();
  const strasse = p.street ? `${p.street}${p.housenumber ? " " + p.housenumber : ""}` : "", ort = p.city || p.town || p.village || p.locality || p.name || "";
  const teile = [strasse || (p.name !== ort ? p.name : ""), [p.postcode, ort].filter(Boolean).join(" "), land && land !== "DE" ? landName(land) : ""];
  return { ...startLesen({ text: teile.filter(Boolean).join(", "), ort, breite, laenge }), land, hausnummer: !!p.housenumber };
};
async function adressenSuchen(text) {
  const da = new Set();
  let j;
  try { j = await holeJson(`https://photon.komoot.io/api/?limit=6&lang=de&q=${encodeURIComponent(text)}`); }
  catch (e) {
    // Ersatz: nur Postleitzahl und Ort nachschlagen, ohne Straße.
    const m = text.match(/\b\d{4,5}\s+\D+$/), l = m && await holeJson(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=de&q=${encodeURIComponent(m[0])}`);
    if (!Array.isArray(l) || !l[0]) throw e;
    return [{ ...startLesen({ text: m[0].trim() + ", Ortsmitte", ort: m[0].replace(/\d+\s+/, "").split(",")[0], breite: +l[0].lat, laenge: +l[0].lon }), land: "", hausnummer: false }];
  }
  return (j.features || []).map(ausPhoton).filter(x => x.text && !da.has(x.text) && da.add(x.text)).slice(0, 5);
}
/** Sucht einen Ort im gewünschten Land. Hier geht nur der Ortsname hinaus, keine Adresse. */
async function ortSuchen(name, land) {
  const frage = [name, landName(land)].filter(Boolean).join(", ");
  try {
    const j = await holeJson(`https://photon.komoot.io/api/?limit=6&lang=de&q=${encodeURIComponent(frage)}`);
    return (j.features || []).map(ausPhoton).find(x => x.text && (!land || x.land === land)) || null;
  } catch {
    const l = await holeJson(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=de${land ? "&countrycodes=" + land.toLowerCase() : ""}&q=${encodeURIComponent(frage)}`);
    return Array.isArray(l) && l[0] ? startLesen({ ort: name, breite: +l[0].lat, laenge: +l[0].lon }) : null;
  }
}

// ---------- Strecke ----------
/** Stationen, die mit dem eigenen Auto am Stück erreicht werden. */
function autoKette(r) {
  const l = [];
  for (const [i, s] of r.stationen.entries()) { l.push(i); if (!faehrtEigen(r, s) && s.weiter !== "faehre") break; }
  return l;
}
const rund5 = l => [l.breite.toFixed(4), l.laenge.toFixed(4)].join(",");
/** Woran die berechnete Strecke hängt. Ändert sich etwas davon, wird neu gerechnet. */
function streckenSchluessel(r) {
  if (!r.start || anreiseArt(r) !== "auto") return "";
  const ziele = autoKette(r).map(i => r.stationen[i]).filter(s => s.ort.trim() || lage(s)).map(s => (lage(s) ? rund5(lage(s)) : "?" + s.ort.trim()));
  return [rund5(r.start), ...(ziele.length ? ziele : [`${r.region.trim()}, ${r.laender[0]}`])].join(";").slice(0, 2000);
}
const strecke = r => (r.strecke && r.strecke.schluessel && r.strecke.schluessel === streckenSchluessel(r) ? r.strecke : null);
function streckeLesen(s) {
  const z = (w, max) => Number.isFinite(w) && w >= 0 && w <= max;
  if (!s || typeof s !== "object" || typeof s.schluessel !== "string" || ![s.hinKm, s.rueckKm].every(w => z(w, 2e4)) || ![s.hinMin, s.rueckMin].every(w => z(w, 6e4)) || typeof s.linie !== "string" || s.linie.length > 60000 || !Array.isArray(s.etappen)) return null;
  const e = s.etappen.slice(0, 30).map(x => (x && z(x.km, 2e4) && z(x.min, 6e4) ? { km: x.km, min: x.min } : null));
  return { schluessel: s.schluessel, hinKm: s.hinKm, hinMin: s.hinMin, rueckKm: s.rueckKm, rueckMin: s.rueckMin, etappen: e, linie: s.linie, ungefaehr: s.ungefaehr === true };
}
/** Fahrt zwischen zwei Stationen aus der berechneten Strecke. */
const etappeVon = (r, i) => { const s = strecke(r); return (s && s.etappen[i]) || null; };
const etappenKm = r => { const s = strecke(r); return s ? s.etappen.reduce((n, e) => n + (e ? e.km : 0), 0) : 0; };

/** Rechnet die Strecke von zu Hause über alle Stationen und zurück. Wirft einen Satz, den man anzeigen kann. */
async function streckeRechnen(r) {
  const kette = autoKette(r).filter(i => r.stationen[i].ort.trim() || lage(r.stationen[i])), punkte = [];
  for (const i of kette) {
    const s = r.stationen[i];
    if (!lage(s)) {
      const name = s.ort.trim(), l = await ortSuchen(name, landVon(r, s));
      if (!l) throw new Error(`„${name}“ hat die Karte nicht gefunden. Schreib den Ort anders, zum Beispiel ohne Zusatz.`);
      if (s.ort.trim() !== name) return null;
      s.breite = l.breite; s.laenge = l.laenge;
    }
    punkte.push(lage(s));
  }
  let ungefaehr = false;
  if (!punkte.length) {
    const l = (r.region.trim() && await ortSuchen(r.region.trim(), r.laender[0])) || await ortSuchen("", r.laender[0]);
    if (!l) throw new Error("Das Reiseziel hat die Karte nicht gefunden. Leg eine erste Station an.");
    punkte.push(l); ungefaehr = true;
  }
  const schluessel = streckenSchluessel(r), alle = [r.start, ...punkte, r.start];
  const weg = alle.map(p => `${p.laenge.toFixed(5)},${p.breite.toFixed(5)}`).join(";") + "?overview=simplified&geometries=polyline";
  let j = null;
  for (const server of ROUTEN_SERVER) { try { j = await holeJson(server + weg); break; } catch {} }
  if (!j) throw new Error("Der Routendienst antwortet gerade nicht. Versuch es später noch mal oder trag die Kilometer von Hand ein.");
  const f = j.code === "Ok" && j.routes && j.routes[0];
  if (!f || f.legs.length !== alle.length - 1) throw new Error("Dorthin führt keine durchgehende Straße. Trag die Kilometer bei der Anreise von Hand ein.");
  const teile = f.legs.map(l => ({ km: Math.round(l.distance / 1000), min: Math.round(l.duration / 60) })), etappen = r.stationen.map(() => null);
  if (!ungefaehr) teile.slice(1, -1).forEach((t, k) => { etappen[kette[k]] = t; });
  const hin = teile[0], rueck = teile[teile.length - 1];
  return streckeLesen({ schluessel, hinKm: hin.km, hinMin: hin.min, rueckKm: rueck.km, rueckMin: rueck.min, etappen, linie: f.geometry, ungefaehr });
}

/** Linie im Kurzformat von OSRM in Koordinaten wandeln. */
function linieLesen(t) {
  const l = []; let i = 0, b = 0, g = 0;
  const zahlLesen = () => { let n = 0, s = 0, c; do { c = t.charCodeAt(i++) - 63; if (!(c >= 0)) return NaN; n |= (c & 31) << s; s += 5; } while (c >= 32); return n & 1 ? ~(n >> 1) : n >> 1; };
  while (i < t.length) { b += zahlLesen(); g += zahlLesen(); if (isNaN(b) || isNaN(g)) break; l.push({ breite: b / 1e5, laenge: g / 1e5 }); }
  return l;
}

// ---------- Karte auf dem Bildschirm ----------
const merkator = l => { const s = Math.sin(l.breite * Math.PI / 180); return [(l.laenge + 180) / 360, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)]; };
function landkarte(r, b, h) {
  const s = strecke(r), linie = s ? linieLesen(s.linie) : [];
  return linie.length < 2 ? "" : kartenBild(linie, autoKette(r).map(i => ({ i, l: lage(r.stationen[i]) })).filter(p => p.l), r.start, b, h, `Karte der Strecke ab ${r.start.ort || "Start"}`);
}
/** Karte mit nummerierten Orten. Ohne Linie werden die Orte der Reihe nach verbunden. */
function kartenBild(weglinie, orte, start, b, h, name) {
  const linie = (weglinie.length ? weglinie : orte.map(p => p.l)).map(merkator);
  const alle = [...linie, ...(start ? [merkator(start)] : []), ...orte.map(p => merkator(p.l))], X = alle.map(p => p[0]), Y = alle.map(p => p[1]);
  const x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
  const z = Math.max(2, Math.min(15, Math.floor(Math.log2(Math.min((b - 50) / (x1 - x0 || 1e-9), (h - 60) / (y1 - y0 || 1e-9)) / 256)))), welt = 256 * 2 ** z;
  const links = (x0 + x1) / 2 * welt - b / 2, oben = (y0 + y1) / 2 * welt - h / 2, xy = p => [p[0] * welt - links, p[1] * welt - oben];
  const bilder = [];
  for (let x = Math.floor(links / 256); x * 256 < links + b; x++) for (let y = Math.floor(oben / 256); y * 256 < oben + h; y++) {
    if (y < 0 || y >= 2 ** z) continue;
    bilder.push(`<img src="${KACHELN}${z}/${((x % 2 ** z) + 2 ** z) % 2 ** z}/${y}.png" alt="" loading="lazy" style="left:${((x * 256 - links) / b * 100).toFixed(3)}%;top:${((y * 256 - oben) / h * 100).toFixed(3)}%;width:${(256.5 / b * 100).toFixed(3)}%">`);
  }
  const gruppen = [];
  for (const p of orte) { const [x, y] = xy(merkator(p.l)), da = gruppen.find(g => Math.hypot(g.x - x, g.y - y) < 20); if (da) da.nr.push(p.i + 1); else gruppen.push({ x, y, nr: [p.i + 1] }); }
  const [sx, sy] = start ? xy(merkator(start)) : [0, 0], weg = linie.map(p => xy(p).map(v => v.toFixed(1)).join(",")).join(" ");
  const marke = g => { const t = g.nr.length > 3 ? `${g.nr[0]}–${g.nr[g.nr.length - 1]}` : g.nr.join("·"), w = Math.max(26, t.length * 8 + 14); return `<rect x="${(g.x - w / 2).toFixed(1)}" y="${(g.y - 13).toFixed(1)}" width="${w}" height="26" rx="13" fill="#b8400f" stroke="#fff" stroke-width="2"/><text x="${g.x.toFixed(1)}" y="${(g.y + 5).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="14" font-weight="700">${t}</text>`; };
  return `<div class="landkarte" style="aspect-ratio:${b}/${h}">${bilder.join("")}<svg viewBox="0 0 ${b} ${h}" role="img" aria-label="${esc(name)}"><polyline points="${weg}" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${weg}" fill="none" stroke="#2b1826" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>${start ? `<g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)})"><circle r="14" fill="#2b1826" stroke="#fff" stroke-width="2"/><path d="M-6.500 1 0-5.500 6.500 1M-4.500-.5V6h9V-.5" fill="none" stroke="#fff" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"/></g>` : ""}${gruppen.map(marke).join("")}</svg><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap-Mitwirkende</a></div>`;
}
