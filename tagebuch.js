// Reisetagebuch: Fotos einlesen, Aufnahmezeit und Ort auswerten, daraus Tage und Route bilden, Texte und Heftseiten.
// Die Fotos bleiben auf dem Gerät. In der Reise stehen nur Kennung, Zeit und Ort.
"use strict";

const NAH = 3.5, HOECHSTENS = 500; // Kilometer, die noch als derselbe Ort gelten; Fotos je Reise
const TAGEBUCH_STIL = { locker: ["Locker und persönlich", "locker, warm und persönlich, wie man es Freunden erzählt"], magazin: ["Wie im Reisemagazin", "bildhaft und elegant wie eine gute Reisereportage"], humor: ["Mit Humor", "mit trockenem Humor und einem Augenzwinkern, nie auf Kosten anderer"], knapp: ["Kurz und knapp", "knapp und klar, höchstens vier Sätze je Tag"] };
const tagebuch = r => r.tagebuch || (r.tagebuch = { fotos: [], tage: {}, orte: [], stil: "locker", bilder: false });
const nurTagebuch = r => r.tagebuch || { fotos: [], tage: {}, orte: [], stil: "locker", bilder: false };
const TAG_MUSTER = /^\d{4}-\d\d-\d\d$/;
const tagGueltig = t => TAG_MUSTER.test(t) && !isNaN(new Date(t)) && new Date(t).toISOString().slice(0, 10) === t;
const wochentag = t => new Intl.DateTimeFormat("de-DE", { weekday: "long", timeZone: "UTC" }).format(new Date(t + "T00:00:00Z"));
const eintrag = (r, tag) => nurTagebuch(r).tage[tag] || { titel: "", text: "", notiz: "", ort: "" };
const eintragVoll = e => !!(e.titel.trim() || e.text.trim() || e.notiz.trim() || e.ort.trim());

function tagebuchSaeubern(t) {
  if (!t || typeof t !== "object") return null;
  const s = (w, n) => (typeof w === "string" ? w.slice(0, n) : ""), lage = x => Number.isFinite(x.breite) && Number.isFinite(x.laenge) && Math.abs(x.breite) <= 90 && Math.abs(x.laenge) <= 180;
  const liste = l => (Array.isArray(l) ? l : []).filter(x => x && typeof x === "object");
  const fotos = liste(t.fotos).filter(f => /^[\w-]{1,60}$/.test(f.id)).slice(0, HOECHSTENS).map(f => {
    const zeit = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(f.zeit) && tagGueltig(f.zeit.slice(0, 10)) ? f.zeit : "";
    return { id: f.id, zeit, tag: !zeit && tagGueltig(f.tag) ? f.tag : "", breite: lage(f) ? f.breite : null, laenge: lage(f) ? f.laenge : null, v: Number.isFinite(f.v) && f.v > 0.1 && f.v < 10 ? f.v : 1.33, merk: s(f.merk, 160), heft: f.heft !== false };
  });
  const tage = Object.fromEntries(Object.entries(t.tage && typeof t.tage === "object" ? t.tage : {}).filter(([k, e]) => tagGueltig(k) && e && typeof e === "object").slice(0, 400).map(([k, e]) => [k, { titel: s(e.titel, 120), text: s(e.text, 8000), notiz: s(e.notiz, 1500), ort: s(e.ort, 80) }]));
  const orte = liste(t.orte).filter(lage).slice(0, 90).map(o => ({ breite: o.breite, laenge: o.laenge, name: s(o.name, 80), land: /^[A-Z]{2}$/.test(o.land) ? o.land : "" }));
  return { fotos, tage, orte, stil: Object.hasOwn(TAGEBUCH_STIL, t.stil) ? t.stil : "locker", bilder: t.bilder === true };
}

// ---------- Aufnahmedaten ----------
/** Sucht den Exif-Block in JPEG, HEIC, PNG oder WebP und liest Zeit und Ort. */
function exifLesen(puffer) {
  const leer = { zeit: "", breite: null, laenge: null }, b = new Uint8Array(puffer), d = new DataView(puffer);
  const tiff = i => i + 8 < b.length && ((b[i] === 0x49 && b[i + 1] === 0x49 && b[i + 2] === 0x2a && b[i + 3] === 0) || (b[i] === 0x4d && b[i + 1] === 0x4d && b[i + 2] === 0 && b[i + 3] === 0x2a));
  let start = -1;
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 10 < b.length && b[i] === 0xff && b[i + 1] !== 0xda; i += 2 + d.getUint16(i + 2)) if (b[i + 1] === 0xe1 && b[i + 4] === 0x45 && b[i + 5] === 0x78 && b[i + 6] === 0x69 && b[i + 7] === 0x66 && tiff(i + 10)) { start = i + 10; break; }
  } else {
    // "Exif", "eXIf" oder "EXIF", danach mit oder ohne zwei Nullen der eigentliche Block
    for (let i = 0; i + 14 < b.length; i++) if ((b[i] | 32) === 0x65 && (b[i + 1] | 32) === 0x78 && (b[i + 2] | 32) === 0x69 && (b[i + 3] | 32) === 0x66) { const j = [4, 6, 8, 10, 14].map(n => i + n).find(tiff); if (j !== undefined) { start = j; break; } }
  }
  if (start < 0) return leer;
  try {
    const le = b[start] === 0x49, u16 = o => d.getUint16(start + o, le), u32 = o => d.getUint32(start + o, le);
    const verzeichnis = o => { const m = new Map(), n = u16(o); for (let k = 0; k < Math.min(n, 400); k++) { const e = o + 2 + k * 12; m.set(u16(e), { art: u16(e + 2), zahl: u32(e + 4), ort: e + 8 }); } return m; };
    const text = e => { if (!e || e.art !== 2) return ""; const o = e.zahl > 4 ? u32(e.ort) : e.ort; let t = ""; for (let k = 0; k < Math.min(e.zahl, 40); k++) { const c = b[start + o + k]; if (!c) break; t += String.fromCharCode(c); } return t.trim(); };
    const brueche = e => { if (!e || e.art !== 5) return []; const o = u32(e.ort); return Array.from({ length: Math.min(e.zahl, 3) }, (_, k) => u32(o + k * 8) / u32(o + k * 8 + 4)); };
    const haupt = verzeichnis(u32(4)), unter = haupt.get(0x8769) ? verzeichnis(u32(haupt.get(0x8769).ort)) : new Map();
    const roh = text(unter.get(0x9003)) || text(unter.get(0x9004)) || text(haupt.get(0x132)), m = roh.match(/^(\d{4})[:\-/](\d\d)[:\-/](\d\d)[ T](\d\d):(\d\d)(?::(\d\d))?/);
    const zeit = m && +m[1] > 1990 && +m[4] < 24 && +m[5] < 60 && tagGueltig(`${m[1]}-${m[2]}-${m[3]}`) ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6] || "00"}` : "";
    let breite = null, laenge = null;
    if (haupt.get(0x8825)) {
      const g = verzeichnis(u32(haupt.get(0x8825).ort)), grad = (w, seite, minus) => { const [a, x = 0, y = 0] = brueche(g.get(w)); const n = a + (x || 0) / 60 + (y || 0) / 3600; return text(g.get(seite)).toUpperCase().startsWith(minus) ? -n : n; };
      const p = grad(2, 1, "S"), q = grad(4, 3, "W");
      if (Number.isFinite(p) && Number.isFinite(q) && Math.abs(p) <= 90 && Math.abs(q) <= 180 && (p || q)) { breite = Math.round(p * 1e5) / 1e5; laenge = Math.round(q * 1e5) / 1e5; }
    }
    return { zeit, breite, laenge };
  } catch { return leer; }
}
/** Viele Handys schreiben das Datum in den Dateinamen, WhatsApp auch. */
function zeitAusName(name) {
  const m = name.match(/(?:^|\D)(20\d\d)[-_.]?(0[1-9]|1[0-2])[-_.]?([0-2]\d|3[01])(?:[-_. T]+(?:at |um )?([01]\d|2[0-3])[-_.:]?([0-5]\d)[-_.:]?([0-5]\d))?(?!\d)/);
  if (!m || !tagGueltig(`${m[1]}-${m[2]}-${m[3]}`)) return { zeit: "", tag: "" };
  const tag = `${m[1]}-${m[2]}-${m[3]}`;
  return m[4] ? { zeit: `${tag}T${m[4]}:${m[5]}:${m[6]}`, tag: "" } : { zeit: "", tag };
}

/** Verkleinert ein Foto und legt es zusammen mit einer kleinen Fassung ab. */
async function tagebuchFotoAblegen(datei) {
  const u = URL.createObjectURL(datei), c = document.createElement("canvas");
  try {
    const bild = new Image(); bild.src = u; await bild.decode();
    const b = bild.naturalWidth, h = bild.naturalHeight, id = neueId();
    if (!b || !h) throw new Error("leer");
    const stufe = async (max, guete, schluessel) => {
      const f = Math.min(1, max / Math.max(b, h));
      c.width = Math.max(1, Math.round(b * f)); c.height = Math.max(1, Math.round(h * f));
      c.getContext("2d").drawImage(bild, 0, 0, c.width, c.height);
      const blob = await new Promise(ok => c.toBlob(ok, "image/jpeg", guete));
      if (!blob) throw new Error("leer");
      const puffer = await blob.arrayBuffer();
      await bank("readwrite", s => s.put(puffer, schluessel));
    };
    await stufe(1700, 0.84, id); await stufe(560, 0.78, id + "-k");
    return { id, v: Math.round(b / h * 100) / 100 };
  } finally { c.width = c.height = 0; URL.revokeObjectURL(u); }
}

let einlesen = null; // { id, fertig, alle, stopp }
async function fotosEinlesen(id, dateien) {
  if (einlesen) return;
  const lauf = einlesen = { id, fertig: 0, alle: dateien.length, stopp: false }, z = { neu: 0, doppelt: 0, kaputt: 0, ohneOrt: 0, ohneTag: 0, voll: false, zuViele: 0 };
  zeigenWennFrei();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  let wach = null; try { wach = await navigator.wakeLock.request("screen"); } catch {}
  try {
    for (const datei of dateien) {
      const r = reiseMit(id);
      if (lauf.stopp || !r) break;
      const t = tagebuch(r);
      if (t.fotos.length >= HOECHSTENS) { z.zuViele = lauf.alle - lauf.fertig; break; }
      try {
        const daten = exifLesen(await datei.arrayBuffer()), name = daten.zeit ? { zeit: "", tag: "" } : zeitAusName(datei.name), zeit = daten.zeit || name.zeit;
        const merk = `${zeit || datei.size}|${datei.name}`.slice(0, 160);
        if (t.fotos.some(f => f.merk === merk)) z.doppelt++;
        else {
          const f = await tagebuchFotoAblegen(datei);
          t.fotos.push({ ...f, zeit, tag: name.tag, breite: daten.breite, laenge: daten.laenge, merk, heft: true });
          z.neu++; if (daten.breite === null) z.ohneOrt++; if (!zeit && !name.tag) z.ohneTag++;
          if (z.neu % 10 === 0) sichern(r);
        }
      } catch (f) { if (f && f.name === "QuotaExceededError") { z.voll = true; break; } z.kaputt++; }
      lauf.fertig++;
      const s = $("#tbStand"); if (s) s.textContent = `Foto ${Math.min(lauf.fertig + 1, lauf.alle)} von ${lauf.alle}`;
    }
  } finally { einlesen = null; if (wach) wach.release().catch(() => {}); }
  const r = reiseMit(id);
  if (!r) return;
  orteErgaenzen(r); sichern(r);
  meldungen.set(id, z);
  if (!r.laender.length && !r.stationen.length) reiseAusFotos(r);
  zeigenWennFrei();
  await orteBenennen(id);
}
const meldungen = new Map(); // Ergebnis des letzten Einlesens je Reise
const benennung = new Set();

// ---------- Orte ----------
const naechster = (l, p, max) => { let best = null, km = max; for (const o of l) { const k = entfernung(o, p); if (k <= km) { km = k; best = o; } } return best; };
function orteErgaenzen(r) {
  const t = tagebuch(r);
  for (const f of t.fotos) if (f.breite !== null && t.orte.length < 90 && !naechster(t.orte, f, NAH)) t.orte.push({ breite: f.breite, laenge: f.laenge, name: "", land: "" });
}
/** Fragt den Kartendienst nach dem Ortsnamen. Der Punkt geht auf etwa 100 Meter gerundet hinaus, nie das Foto. */
async function ortsnameHolen(o) {
  const b = o.breite.toFixed(3), l = o.laenge.toFixed(3);
  try {
    const j = await holeJson(`https://photon.komoot.io/reverse?lat=${b}&lon=${l}&lang=de`), p = ((j.features || [])[0] || {}).properties;
    if (!p) throw new Error("leer");
    return { name: p.city || p.town || p.village || p.locality || p.district || p.county || p.name || "", land: (p.countrycode || "").toUpperCase() };
  } catch {
    const j = await holeJson(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${b}&lon=${l}&zoom=12&accept-language=de`), a = (j && j.address) || {};
    return { name: a.city || a.town || a.village || a.hamlet || a.suburb || a.municipality || a.county || a.state || "", land: (a.country_code || "").toUpperCase() };
  }
}
async function orteBenennen(id) {
  if (benennung.has(id)) return;
  benennung.add(id);
  let fehl = 0;
  try {
    for (;;) {
      const r = reiseMit(id), o = r && nurTagebuch(r).orte.find(x => !x.name && !x.versucht);
      if (!o || fehl > 2 || navigator.onLine === false) break;
      try { const a = await ortsnameHolen(o); if (!a.name) throw new Error("leer"); o.name = a.name.slice(0, 80); if (/^[A-Z]{2}$/.test(a.land)) o.land = a.land; fehl = 0; sichern(reiseMit(id)); } catch { fehl++; Object.defineProperty(o, "versucht", { value: true, enumerable: false, configurable: true }); }
    }
  } finally { benennung.delete(id); }
  const r = reiseMit(id);
  if (!r) return;
  for (const o of nurTagebuch(r).orte) delete o.versucht;
  if (r.ausFotos) reiseAusFotos(r);
  sichern(r); zeigenWennFrei();
}
/** Name eines Fotoorts. Ohne Kartendienst helfen die eigenen Stationen und der Ortskatalog. */
function ortsAngabe(r, o) {
  if (o.name) return { name: o.name, land: o.land };
  const s = r.stationen.find(x => x.ort.trim() && lage(x) && entfernung(lage(x), o) < 15);
  if (s) return { name: ortsName(s), land: landVon(r, s) };
  const k = naechster(ORTE, o, 20);
  return k ? { name: k.name.split(",")[0], land: k.land } : { name: "", land: o.land };
}

// ---------- Auswertung ----------
const fotoTag = f => (f.zeit ? f.zeit.slice(0, 10) : f.tag);
const uhr = f => (f.zeit ? f.zeit.slice(11, 16) : "");
function planStation(r, tag) {
  if (!r.hatDatum || !r.stationen.length || tag < r.ankunft || tag > abreiseVorOrt(r)) return null;
  const i = r.stationen.findIndex((s, k) => anreise(r, k) <= tag && tag < tagPlus(anreise(r, k), s.naechte));
  return r.stationen[i < 0 && tag === abreiseVorOrt(r) ? r.stationen.length - 1 : i] || null;
}
/** Ordnet Fotos nach Tagen und Orten. weg ist die gefahrene Reihenfolge der Orte. */
function auswertung(r) {
  const t = nurTagebuch(r), nach = new Map(), ohneTag = [];
  for (const f of [...t.fotos].sort((a, b) => (a.zeit || a.tag + "T99") < (b.zeit || b.tag + "T99") ? -1 : 1)) { const k = fotoTag(f); if (!k) ohneTag.push(f); else (nach.get(k) || nach.set(k, []).get(k)).push(f); }
  for (const k in t.tage) if (!nach.has(k) && eintragVoll(t.tage[k])) nach.set(k, []);
  const namen = new Map(t.orte.map((o, i) => { const a = ortsAngabe(r, o); return [o, { ...a, kenn: a.name ? `${a.name}|${a.land}` : "#" + i, breite: o.breite, laenge: o.laenge }]; }));
  const alleTage = [...nach.keys()].sort(), ausFotos = new Map(alleTage.map(tag => {
    const stopps = [];
    const fotos = nach.get(tag);
    for (const f of fotos) {
      const o = f.breite !== null && naechster(t.orte, f, NAH + 0.5);
      if (!o) continue;
      const a = namen.get(o), da = stopps[stopps.length - 1];
      if (da && da.kenn === a.kenn) { da.bis = uhr(f) || da.bis; da.anzahl++; } else stopps.push({ ...a, von: uhr(f), bis: uhr(f), anzahl: 1 });
    }
    return [tag, stopps];
  }));
  const weg = [], tage = alleTage.map((tag, n) => {
    const fotos = nach.get(tag), stopps = ausFotos.get(tag), e = eintrag(r, tag), plan = planStation(r, tag);
    // Ohne Ort in den Fotos: War man davor und danach am selben Ort, dann wohl auch dazwischen. Sonst hilft die Route.
    if (!stopps.length) {
      const echt = k => { const l = ausFotos.get(k); return l.length && !l[0].plan ? l : null; };
      const vor = alleTage.slice(0, n).reverse().find(echt), danach = alleTage.slice(n + 1).find(echt);
      if (vor && danach) { const x = echt(vor).at(-1), y = echt(danach)[0]; if (x.kenn === y.kenn && x.name) stopps.push({ ...x, von: "", bis: "", anzahl: 0, plan: true }); }
    }
    if (!stopps.length && plan) { const l = lage(plan); stopps.push({ name: ortsName(plan), land: landVon(r, plan), kenn: `${ortsName(plan)}|${landVon(r, plan)}`, breite: l ? l.breite : null, laenge: l ? l.laenge : null, von: "", bis: "", anzahl: 0, plan: true }); }
    for (const s of stopps) { const da = weg[weg.length - 1]; if (da && da.kenn === s.kenn) { if (da.tage[da.tage.length - 1] !== tag) da.tage.push(tag); } else weg.push({ name: s.name, land: s.land, kenn: s.kenn, breite: s.breite, laenge: s.laenge, plan: !!s.plan, tage: [tag] }); }
    const orte = [...new Set(stopps.map(s => s.name).filter(Boolean))];
    return { tag, fotos, stopps, eintrag: e, plan, ort: e.ort.trim() || orte.slice(0, 4).join(", ") };
  });
  return { tage, weg, ohneTag, mitOrt: t.fotos.filter(f => f.breite !== null).length, anzahl: t.fotos.length, unbenannt: t.orte.filter(o => !ortsAngabe(r, o).name).length };
}
/** Für Karte und Heft: die Orte wie Stationen einer Reise. */
const alsStationen = weg => weg.filter(w => w.breite !== null).map(w => ({ ...klon(LEERE_STATION), ort: w.name || "Ort", land: w.land, breite: w.breite, laenge: w.laenge }));

/** Abflug und Heimkehr: Orte in Deutschland auf einer Auslandsreise oder rund um die Startadresse. */
const istDaheim = (r, weg, s) => (s.land === "DE" && !r.laender.includes("DE") && weg.some(w => w.land && w.land !== "DE")) || !!(r.start && s.breite !== null && entfernung(r.start, s) < 30);
/** Orte für die Karte. Der Heimatort bleibt draußen, sonst schrumpft das Reiseziel zu einem Punkt. */
const kartenOrte = (r, weg) => { const l = weg.map((w, i) => ({ w, i })), fort = l.filter(x => !istDaheim(r, weg, x.w)); return fort.length ? fort : l; };

/** Stationen mit Nächten: Übernachtet wird dort, wo das letzte Foto des Tages entstand. */
function gereisteRoute(r) {
  const a = auswertung(r), daheim = s => istDaheim(r, a.weg, s);
  const echt = a.weg.some(w => !w.plan && w.name), abends = new Map(a.tage.map(t => [t.tag, [...t.stopps].reverse().find(s => s.name && !daheim(s) && !(echt && s.plan)) || null]));
  const da = [...abends].filter(x => x[1]).map(x => x[0]);
  if (!da.length) return null;
  const erster = da[0], letzter = da[da.length - 1], stationen = [];
  let hier = null;
  for (let tag = erster; tag < letzter || (tag === erster && erster === letzter); tag = tagPlus(tag, 1)) {
    hier = abends.get(tag) || hier;
    const s = stationen[stationen.length - 1];
    if (s && s.kenn === hier.kenn) s.naechte++; else stationen.push({ kenn: hier.kenn, name: hier.name, land: hier.land, breite: hier.breite, laenge: hier.laenge, naechte: 1 });
    if (stationen.length > 30) break;
  }
  const ab = a.tage[0].tag, an = a.tage[a.tage.length - 1].tag, grenze = (n) => Math.max(0, Math.min(2, n));
  return { ankunft: erster, stationen: stationen.slice(0, 30), hin: grenze(tageBis(ab, erster)), rueck: grenze(tageBis(letzter, an)) };
}
/** Schreibt die gereiste Route in die Reise. Bekannte Stationen behalten Unterkunft, Foto, Artikel und Buchung. */
function routeEintragen(r, g) {
  const alt = [...r.stationen];
  r.stationen = g.stationen.map(s => {
    const k = alt.findIndex(x => x && (ortsName(x).toLowerCase() === s.name.toLowerCase() || (lage(x) && s.breite !== null && entfernung(lage(x), s) < 12)));
    const land = s.land || r.laender[0] || "";
    if (k >= 0) { const x = alt[k]; alt[k] = null; return { ...x, naechte: s.naechte, land: x.land || land }; }
    return { ...klon(LEERE_STATION), id: neueId(), ort: s.name, land, breite: s.breite, laenge: s.laenge, naechte: s.naechte };
  });
  const laender = [...new Set(r.stationen.map(s => s.land).filter(Boolean))];
  if (laender.length) r.laender = laender;
  r.hatDatum = r.datumGesetzt = true; r.ankunft = g.ankunft; r.naechte = r.stationen.reduce((n, s) => n + s.naechte, 0);
  if (r.verbindungen) { const da = new Set(r.stationen.map(s => s.id)); r.verbindungen.wege = r.verbindungen.wege.filter(w => w.id === "start" || da.has(w.id)); }
  etappenSchaetzen(r);
}
/** Eine leere Reise füllt sich aus den Fotos. Sobald die Ortsnamen da sind, gleich noch einmal. */
function reiseAusFotos(r) {
  const g = gereisteRoute(r);
  if (g) { routeEintragen(r, g); r.hinNaechte = g.hin; r.rueckNaechte = g.rueck; }
  Object.defineProperty(r, "ausFotos", { value: true, enumerable: false, configurable: true });
}

// ---------- Seite ----------
const bildVon = f => ({ eigen: f.id });
const streifen = (l, tag, alle) => `<div class="fotostreifen" data-roll="tb-${tag}">${(alle ? l : l.slice(0, 8)).map(f => `<button data-a="tbFoto" data-w="${f.id}" aria-label="Foto${uhr(f) ? ` von ${uhr(f)} Uhr` : ""} öffnen" class="${f.heft ? "" : "blass"}">${fotoFlaeche(bildVon(f), "berge", { klein: true })}</button>`).join("")}${!alle && l.length > 8 ? `<button class="mehrfotos" data-a="tbAlle" data-w="${tag}">+${l.length - 8}</button>` : ""}</div>`;
let tbOffen = "", tbFotoId = "", tbTag = "";
const fotoWaehler = (text, klasse = "") => `<label class="knopf ${klasse}">${text}<input type="file" accept="image/*" multiple id="tbFotos" hidden></label>`;
const standortHilfe = `<details class="mehr"><summary>Damit der Ort mitkommt</summary><div class="stapel" style="margin-top:10px"><p><b>iPhone und iPad:</b> Tippe in der Fotoauswahl auf „Optionen“ und schalte den Standort ein. Mit „Foto aufnehmen“ kommt kein Ort mit, nimm Bilder aus der Mediathek.</p><p><b>Android:</b> Dort entfernt das System den Ort beim Hochladen meistens. Datum und Uhrzeit bleiben erhalten.</p><p>Fehlt der Ort, nimmt die App die Station aus deiner Route, die an diesem Tag geplant war. Du kannst ihn auch selbst eintragen.</p></div></details>`;

function tagebuchInhalt(r) {
  const a = auswertung(r), laeuft = einlesen && einlesen.id === r.id, m = meldungen.get(r.id), geschrieben = a.tage.filter(t => t.eintrag.text.trim()).length;
  const stand = laeuft ? `<section class="band" role="status"><div class="denkt"><i></i></div><p><b id="tbStand">Foto ${Math.min(einlesen.fertig + 1, einlesen.alle)} von ${einlesen.alle}</b></p><p class="leise klein">Lass die App offen, bis alle Fotos da sind.</p><div>${knopf("tbStopp", "Anhalten")}</div></section>` : "";
  const bericht = !laeuft && m ? [m.neu ? `${mehr(m.neu, "Foto", "Fotos")} dazugekommen.` : "Keine neuen Fotos.", m.doppelt && `${mehr(m.doppelt, "Foto war", "Fotos waren")} schon da.`, m.kaputt && `${mehr(m.kaputt, "Foto ließ", "Fotos ließen")} sich nicht lesen.`, m.zuViele && `Mehr als ${HOECHSTENS} Fotos passen nicht in ein Tagebuch.`, m.voll && "Der Speicher auf dem Gerät ist voll."].filter(Boolean).join(" ") : "";
  if (!a.tage.length && !a.ohneTag.length) return stand || `<section class="stapel"><h2>Reisetagebuch</h2><p>Lade Fotos von unterwegs hoch. Die App liest Datum, Uhrzeit und Ort aus und macht daraus Tage und eine Route. Schreiben kannst du selbst, oder Claude schreibt für dich.</p><div class="reihe">${fotoWaehler("Fotos auswählen", "haupt")}${knopf("tbTagNeu", "Ohne Fotos anfangen")}</div>${bericht ? `<p class="fehler">${bericht}</p>` : ""}${standortHilfe}<p class="leise klein">Die Fotos bleiben auf diesem Gerät und werden dafür verkleinert. Lösch die Originale nicht.</p></section>`;
  const punkte = kartenOrte(r, a.weg).filter(x => x.w.breite !== null), plan = punkte.length > 1 ? kartenBild([], punkte.map(x => ({ i: x.i, l: x.w })), null, 678, 420, "Karte deiner Orte") : "", ohne = a.anzahl - a.mitOrt;
  const wegListe = a.weg.filter(w => w.name);
  return `${stand}<section class="stapel"><div class="b-zahlen tb-zahlen"><div><b>${a.tage.length}</b>${a.tage.length === 1 ? "Tag" : "Tage"}</div><div><b>${a.anzahl}</b>${a.anzahl === 1 ? "Foto" : "Fotos"}</div><div><b>${new Set(wegListe.map(w => w.kenn)).size}</b>Orte</div></div>${bericht ? `<p>${bericht}</p>` : ""}${laeuft ? "" : `<div class="reihe">${fotoWaehler("Fotos dazu")}${knopf("tbTagNeu", "Tag dazu")}</div>`}${ohne && a.anzahl ? `<p class="leise klein">${ohne === a.anzahl ? "Deine Fotos kamen ohne Standort an." : `${mehr(ohne, "Foto kam", "Fotos kamen")} ohne Standort an.`}</p>${standortHilfe}` : ""}</section>
<section class="band"><h2>Keine Lust zu schreiben?</h2><p>${geschrieben ? `${geschrieben} von ${a.tage.length} Tagen haben schon einen Text. ` : ""}Claude macht aus Daten, Orten und deinen Stichworten einen schönen Text für jeden Tag.</p><div>${aufgabeStart("tagebuch", "Schreiben lassen", "knopf haupt")}</div></section>
${wegListe.length ? `<section class="stapel"><h2>Eure Route</h2>${plan}<ol class="weglinie">${a.weg.map((w, i) => `<li><b>${esc(w.name || "Ort ohne Namen")}</b><span class="klein leise">${datum(w.tage[0])}${w.tage.length > 1 ? ` bis ${datum(w.tage[w.tage.length - 1])}` : ""}${w.plan ? ", nach deiner Route" : ""}</span></li>`).join("")}</ol>${plan ? `<p class="leise klein">Die Linien verbinden die Orte in der Reihenfolge der Fotos, nicht entlang der Straße.</p>` : ""}<div class="reihe">${knopf("tbRoute", "Als Route übernehmen")}${a.unbenannt ? knopf("tbNamen", benennung.has(r.id) ? "Namen werden geholt …" : "Ortsnamen holen", { aus: benennung.has(r.id) }) : ""}</div></section>` : a.unbenannt ? `<section class="stapel"><h2>Eure Route</h2>${plan}<p>Die Ortsnamen fehlen noch. Dafür braucht die App Internet.</p><div>${knopf("tbNamen", benennung.has(r.id) ? "Namen werden geholt …" : "Ortsnamen holen", { aus: benennung.has(r.id) })}</div></section>` : ""}
${a.ohneTag.length ? `<section class="stapel"><h2>Ohne Datum</h2><p>${mehr(a.ohneTag.length, "Foto hat", "Fotos haben")} kein Aufnahmedatum. Tippe ein Foto an oder ordne alle einem Tag zu.</p>${streifen(a.ohneTag, "ohne", tbOffen === "ohne")}<label class="feld"><span>Alle diesem Tag zuordnen</span><input type="date" id="tbAlleTag" value=""></label></section>` : ""}
${a.tage.map((t, i) => `<section class="tb-tag"><p class="klein wann2">${wochentag(t.tag)}, ${datum(t.tag, true)}</p><h2>${esc(t.eintrag.titel.trim() || t.ort || `Tag ${i + 1}`)}</h2>${t.ort && t.eintrag.titel.trim() ? `<p class="leise klein">${esc(t.ort)}</p>` : ""}${t.fotos.length ? streifen(t.fotos, t.tag, tbOffen === t.tag) : ""}${t.eintrag.text.trim() ? `<div class="tb-text">${absaetze(t.eintrag.text.trim())}</div>` : t.eintrag.notiz.trim() ? `<p class="leise">Stichworte: ${esc(t.eintrag.notiz)}</p>` : ""}<div class="reihe"><button class="link" data-a="tbTagAuf" data-w="${t.tag}">${t.eintrag.text.trim() ? "Bearbeiten" : "Selbst schreiben"}</button>${t.eintrag.text.trim() ? "" : `<button class="link" data-a="aufgabe" data-w="tagebuch|${t.tag}">Schreiben lassen</button>`}</div></section>`).join("")}
<section class="band"><h2>Als Heft</h2><p>Mach aus deinem Tagebuch ein Erinnerungsheft. Kosten, Packliste und Reisebüro bleiben dann draußen. Unter „Magazin“ kannst du alles einzeln an- und ausschalten.</p><div>${knopf("tbHeft", "Erinnerungsheft machen")}</div></section>
<p class="leise klein">Die Fotos liegen nur in dieser App auf diesem Gerät, auch in der Sicherung sind sie nicht enthalten. Heb die Originale auf.</p>`;
}
function tagBlatt(r) {
  const t = auswertung(r).tage.find(x => x.tag === tbTag), e = eintrag(r, tbTag);
  return blattForm(`${wochentag(tbTag)}, ${datum(tbTag)}`, `${textfeld(r, `t:${tbTag}:titel`, "Überschrift", "z. B. Im Nebel am Vulkan")}${textfeld(r, `t:${tbTag}:ort`, "Ort", (t && t.ort) || "z. B. La Fortuna", { hilfe: t && t.stopps.length && !e.ort ? `Aus ${t.stopps[0].plan ? "deiner Route" : "den Fotos"}: ${esc(t.ort)}` : "" })}${textfeld(r, `t:${tbTag}:notiz`, "Stichworte", "z. B. Regen, Faultier gesehen, abends Fisch am Strand", { lang: true, hilfe: "Damit schreibt Claude genauer. Im Heft stehen sie nicht." })}${textfeld(r, `t:${tbTag}:text`, "Text", "Was habt ihr erlebt?", { lang: true })}<div class="reihe">${knopf("blattZu", "Fertig", { klasse: "haupt" })}<button class="knopf" data-a="aufgabe" data-w="tagebuch|${tbTag}">${e.text.trim() ? "Neu schreiben lassen" : "Schreiben lassen"}</button></div>${eintragVoll(e) ? `<div><button class="link" data-a="tbTagLeeren">Texte dieses Tages löschen</button></div>` : ""}`);
}
function tbFotoBlatt(r) {
  const l = [...auswertung(r).tage.flatMap(t => t.fotos), ...auswertung(r).ohneTag], i = l.findIndex(f => f.id === tbFotoId), f = l[i];
  if (!f) return blattForm("Foto", "<p>Dieses Foto gibt es nicht mehr.</p>");
  const o = f.breite !== null && naechster(nurTagebuch(r).orte, f, NAH + 0.5), name = o ? ortsAngabe(r, o).name : "";
  return blattForm(`Foto ${i + 1} von ${l.length}`, `<div class="tb-gross" style="aspect-ratio:${Math.max(0.6, Math.min(2.2, f.v))}">${fotoFlaeche(bildVon(f), "berge", { stil: "position:absolute;inset:0" })}</div><div class="reihe">${knopf("tbFoto", "Zurück", { w: i ? l[i - 1].id : "", aus: !i })}${knopf("tbFoto", "Weiter", { w: i < l.length - 1 ? l[i + 1].id : "", aus: i === l.length - 1 })}</div><p class="leise">${[f.zeit ? `${uhr(f)} Uhr` : "Uhrzeit unbekannt", name ? esc(name) : f.breite !== null ? "Ort noch ohne Namen" : "ohne Standort"].join(", ")}</p><label class="feld"><span>Tag</span><input type="date" id="tbFotoTag" value="${fotoTag(f)}"></label><label class="schalter"><span>Ins Magazin</span><input type="checkbox" id="tbFotoHeft" ${f.heft ? "checked" : ""}></label><div class="reihe">${knopf("tbTitel", "Als Titelbild")}${knopf("tbFotoWeg", "Foto entfernen")}</div>`);
}

// ---------- Schreiben lassen ----------
/** g.station: leer für alle Tage ohne Text, "alle" für alle, sonst ein Tag. */
function schreibTage(r, g) {
  const tage = auswertung(r).tage;
  return (g.station === "alle" ? tage : g.station ? tage.filter(t => t.tag === g.station) : tage.filter(t => !t.eintrag.text.trim())).slice(0, 24);
}
function tagebuchFrage(r, g) {
  const t = nurTagebuch(r), alle = auswertung(r).tage, tage = schreibTage(r, g), stil = TAGEBUCH_STIL[t.stil][1], allein = personen(r) === 1;
  const zeile = x => {
    const stopps = x.stopps.map(s => `${s.name || "unbenannter Ort"}${s.von ? ` (${s.von}${s.bis !== s.von ? ` bis ${s.bis}` : ""} Uhr)` : ""}`).join(", dann ");
    const zeiten = x.fotos.filter(f => f.zeit);
    return [`[${x.tag}] ${wochentag(x.tag)}, ${datum(x.tag, true)}, Tag ${alle.findIndex(y => y.tag === x.tag) + 1}`, x.eintrag.ort.trim() ? `Ort: ${x.eintrag.ort.trim()}` : "", stopps && (x.stopps[0].plan ? `Vermutlich in: ${stopps}` : `Orte laut Fotos: ${stopps}`), x.fotos.length ? `${mehr(x.fotos.length, "Foto", "Fotos")}${zeiten.length > 1 ? ` zwischen ${uhr(zeiten[0])} und ${uhr(zeiten[zeiten.length - 1])} Uhr` : ""}` : "", x.plan && x.plan.unterkunft && `Unterkunft: ${x.plan.unterkunft}`, x.eintrag.notiz.trim() && `Unsere Stichworte: ${x.eintrag.notiz.trim()}`].filter(Boolean).join("; ");
  };
  return `Du bist der FernSeiten-Reiseexperte. Heute hilfst du beim Reisetagebuch: Du schreibst für uns, was wir selbst nicht schreiben wollen.

Die Reise: ${r.laender.map(landName).join(", ") || "Ziel siehe unten"}, ${mehr(personen(r), "Person", "Personen")}.
Schreib ${allein ? "in der Ich-Form" : "in der Wir-Form"}, ${stil}.

Diese Tage:
${tage.map(zeile).join("\n")}
${g.eigene.trim() ? `\nDas soll unbedingt vorkommen oder beachtet werden: ${g.eigene.trim()}\n` : ""}
So schreibst du:
- Für jeden Tag eine kurze Überschrift und einen Text${t.stil === "knapp" ? " von zwei bis vier Sätzen" : " von etwa 80 bis 160 Wörtern, bei wenig Angaben kürzer"}.
- Halte dich an Orte, Zeiten, Fotos und Stichworte. Erfinde keine Erlebnisse, Begegnungen, Gerichte, Tiere, Gefühle oder Wetter, die nicht daraus hervorgehen. Es ist unser Tagebuch, da darf nichts stehen, was nicht passiert ist.
- Was den Ort ausmacht, darfst du erzählen, wenn es stimmt. Prüf es bei Bedarf mit der Websuche.
- Steht bei einem Tag "Vermutlich in", stammt der Ort nur aus unserer Route. Schreib dann vorsichtig.
- Nenne Uhrzeiten nur, wo sie etwas erzählen. Keine Aufzählung der Fotos, keine Floskeln, jeder Tag beginnt anders.

${NUR_JSON}
{"tage":[{"tag":"${tage[0] ? tage[0].tag : "2027-02-21"}","titel":"kurze Überschrift","text":"Text, Absätze mit \\n\\n getrennt"}]}

Setze Zitate im Text in „deutsche Anführungszeichen“. "tag" ist das Datum in eckigen Klammern.`;
}
function tagebuchAusAntwort(r, j) {
  const da = new Set(auswertung(r).tage.map(t => t.tag)), l = (Array.isArray(j.tage) ? j.tage : []).filter(x => x && da.has(x.tag)).map(x => ({ tag: x.tag, titel: satz(x.titel, 120), text: satz(x.text, 8000).replace(/\n{3,}/g, "\n\n") })).filter((x, i, a) => x.text && a.findIndex(y => y.tag === x.tag) === i);
  if (!l.length) throw new Error("In der Antwort steht kein Text zu deinen Tagen.");
  return l.sort((a, b) => (a.tag < b.tag ? -1 : 1));
}
function tagebuchForm(r, g) {
  const t = nurTagebuch(r), n = schreibTage(r, g).length, mitText = auswertung(r).tage.filter(x => x.eintrag.text.trim()).length, einer = tagGueltig(g.station);
  return `<p>${einer ? `Für ${wochentag(g.station)}, ${datum(g.station, true)}.` : n ? `Für ${mehr(n, "Tag", "Tage")}${n === 24 ? ", mehr gehen nicht auf einmal" : ""}.` : "Alle Tage haben schon einen Text."}</p>${!einer && mitText ? `<label class="schalter"><span>Auch Tage neu schreiben, die schon einen Text haben</span><input type="checkbox" id="tbNeu" ${g.station === "alle" ? "checked" : ""}></label>` : ""}<label class="feld"><span>Stil</span><select id="tbStil">${Object.entries(TAGEBUCH_STIL).map(([k, [name]]) => `<option value="${k}" ${t.stil === k ? "selected" : ""}>${name}</option>`).join("")}</select></label><label class="feld"><span>Was soll unbedingt rein?</span><textarea id="eigeneFrage" maxlength="1500" placeholder="z. B. Am Vulkan hat es geschüttet, abends der beste Fisch der Reise.">${esc(g.eigene)}</textarea></label>${schluessel() ? `<label class="schalter"><span>Claude darf Fotos ansehen</span><input type="checkbox" id="tbBilder" ${t.bilder ? "checked" : ""}></label><p class="leise klein">Dann gehen bis zu 20 verkleinerte Fotos an Anthropic, und der Text passt besser zu den Bildern. Ohne Haken bekommt Claude nur Tage, Orte, Uhrzeiten und deine Stichworte.</p>` : `<p class="leise klein">Tipp: Häng in Claude selbst ein paar Fotos an, dann passt der Text besser zu den Bildern.</p>`}`;
}
/** Hängt höchstens 20 verkleinerte Fotos an die Frage, gleichmäßig über die Tage verteilt. */
async function mitBildern(r, g, frage) {
  const tage = schreibTage(r, g).filter(t => t.fotos.length), je = Math.max(1, Math.min(4, Math.floor(20 / (tage.length || 1)))), teile = [];
  const wahl = tage.flatMap(t => Array.from({ length: Math.min(je, t.fotos.length) }, (_, k) => [t, t.fotos[Math.floor((k + 0.5) * t.fotos.length / Math.min(je, t.fotos.length))]])).slice(0, 20);
  for (const [t, f] of wahl) {
    const daten = await bank("readonly", s => s.get(f.id + "-k")).catch(() => null);
    if (!daten) continue;
    teile.push({ type: "text", text: `Foto zu [${t.tag}]${uhr(f) ? `, ${uhr(f)} Uhr` : ""}:` }, { type: "image", source: { type: "base64", media_type: "image/jpeg", data: b64Bild(new Uint8Array(daten)) } });
  }
  return teile.length ? [...teile, { type: "text", text: frage + "\n\nDie Fotos oben zeigen, was wir gesehen haben. Beschreib nur, was wirklich zu sehen ist, und rate nicht, wer die Personen sind." }] : frage;
}
const b64Bild = b => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const tagebuchErgebnis = (r, e) => `<p><b>${mehr(e.length, "Text", "Texte")}</b> für dein Tagebuch.${e.some(x => eintrag(r, x.tag).text.trim()) ? " Vorhandene Texte dieser Tage werden ersetzt." : ""}</p>${e.map((x, i) => `<details class="mehr" ${i ? "" : "open"}><summary>${datum(x.tag)}: ${esc(x.titel || "ohne Überschrift")}</summary><div class="vorschau">${esc(x.text)}</div></details>`).join("")}<p class="leise klein">Von Claude geschrieben. Lies kurz drüber, ob alles so war.</p>${kostenZeile()}${knopf("tbNehmen", "Ins Tagebuch übernehmen", { klasse: "haupt breit" })}`;

// ---------- Heft ----------
const heftTagebuchDa = r => r.heftTagebuch && auswertung(r).tage.some(t => t.eintrag.text.trim() || t.fotos.some(f => f.heft));
/** Misst, wie hoch ein Textblock auf der Heftseite wird. */
function heftHoehe(html) {
  const p = Object.assign(document.createElement("div"), { className: "blatt", innerHTML: `<div class="b-text">${html}</div>` });
  p.style.cssText = "position:absolute;left:-10000px;top:0;height:auto;overflow:visible"; document.body.append(p);
  const h = p.firstElementChild.getBoundingClientRect().height; p.remove();
  return Math.ceil(h);
}
/** mitTagen: jeder Tag bekommt eine Zeile im Inhalt. */
function heftTagebuch(r, mitTagen) {
  const a = auswertung(r), seiten = [], fort = kartenOrte(r, a.weg).map(x => x.w), stationen = alsStationen(fort).slice(0, 40), plan = stationen.length > 1 ? karte({ ...klon(LEERE_REISE), stationen }, 678, 420) : "";
  const wege = fort.filter(w => w.name), l = wege.slice(0, plan ? 16 : 28);
  seiten.push([`<div class="b-innen"><h2>Unser Reisetagebuch</h2><div class="b-zahlen"><div><b>${a.tage.length}</b>${a.tage.length === 1 ? "Tag" : "Tage"}</div><div><b>${a.anzahl}</b>${a.anzahl === 1 ? "Foto" : "Fotos"}</div><div><b>${new Set(wege.map(w => w.kenn)).size}</b>Orte</div></div>${plan}${plan ? `<p class="grau" style="font-size:13px;margin-top:7px">So waren wir unterwegs, nach den Aufnahmeorten der Fotos. Verbindungen als gerade Linien.</p>` : ""}<div class="b-orte">${l.map((w, i) => `<div><b>${i + 1}</b><div><strong>${esc(w.name)}</strong><span>${datum(w.tage[0])}${w.tage.length > 1 ? ` bis ${datum(w.tage[w.tage.length - 1])}` : ""}</span></div></div>`).join("")}</div>${wege.length > l.length ? `<p class="grau" style="margin-top:14px">und ${mehr(wege.length - l.length, "weiterer Ort", "weitere Orte")}</p>` : ""}</div>`, "Unser Reisetagebuch", `${datum(a.tage[0].tag)} bis ${datum(a.tage[a.tage.length - 1].tag, true)}`]);
  a.tage.forEach((t, i) => {
    const text = t.eintrag.text.trim(), fotos = t.fotos.filter(f => f.heft), titel = t.eintrag.titel.trim() || t.ort || `Tag ${i + 1}`;
    if (!text && !fotos.length) return;
    const kopf = `<p class="rot" style="font-weight:700">${wochentag(t.tag)}, ${datum(t.tag, true)}</p><h2 style="font-size:${titel.length > 24 ? 38 : 48}px">${esc(titel)}</h2>${t.ort && t.ort !== titel ? `<p class="b-lead">${esc(t.ort)}</p>` : ""}`;
    let rest = [...fotos];
    if (text) {
      const quer = rest.findIndex(f => f.v >= 1.1), haupt = rest.length ? rest.splice(quer < 0 ? 0 : quer, 1)[0] : null;
      const [erstes, ...mehrText] = stuecke(text, [haupt ? 1700 : 3000, 3300]), block = kopf + spalten(erstes), hoch = heftHoehe(block);
      const unten = rest.length && !mehrText.length && hoch + (haupt ? 360 : 40) < 825 ? rest.splice(0, Math.min(rest.length, 3)) : [];
      const hoehe = haupt ? Math.max(280, Math.min(560, (unten.length ? 825 : 1035) - hoch)) : 0;
      seiten.push([(haupt ? fotoFlaeche(bildVon(haupt), "berge", { stil: `left:0;right:0;top:0;height:${hoehe}px`, klein: true }) : "") + `<div class="b-text" style="margin-top:${haupt ? hoehe : 30}px">${block}</div>${unten.length ? `<div class="b-fotos" style="grid-template-columns:repeat(${unten.length},1fr)">${unten.map(f => `<div>${fotoFlaeche(bildVon(f), "berge", { stil: "position:absolute;inset:0", klein: true })}</div>`).join("")}</div>` : ""}`, mitTagen ? titel : "", `${wochentag(t.tag)}, ${datum(t.tag)}`]);
      mehrText.forEach(x => seiten.push([`<div class="b-innen"><p class="rot" style="font-weight:700">${datum(t.tag)}, Fortsetzung</p><h2 style="margin:4px 0 22px">${esc(titel)}</h2>${spalten(x)}</div>`]));
    }
    for (let k = 0; k < rest.length && k < 12; k += 6) {
      const s = rest.slice(k, k + 6), reihen = Math.ceil(s.length / 2), h = Math.min(420, Math.floor((text || k ? 960 : 830) / reihen) - 12);
      seiten.push([`<div class="b-innen">${text || k ? "" : kopf}<div class="b-galerie" style="grid-auto-rows:${h}px;margin-top:${text || k ? 0 : 18}px">${s.map((f, n) => `<div ${s.length % 2 && n === s.length - 1 ? 'style="grid-column:1/-1"' : ""}>${fotoFlaeche(bildVon(f), "berge", { stil: "position:absolute;inset:0", klein: true })}</div>`).join("")}</div></div>`, mitTagen && !text && !k ? titel : "", `${wochentag(t.tag)}, ${datum(t.tag)}`]);
    }
  });
  return seiten;
}

const tagebuchAktionen = {
  tagebuchNeu() { const r = neueReise(); r.fertig = true; r.status = "gemacht"; r.anreiseMit = "flug"; reisen.push(r); sichern(r); gehe(`reise/${r.id}/tagebuch`); },
  tbStopp() { if (einlesen) einlesen.stopp = true; },
  tbAlle(t) { tbOffen = t; zeigen(); },
  tbNamen() { orteBenennen(ort.id); zeigen(); },
  tbTagNeu() { const r = hier(), a = auswertung(r).tage, h = heute(); blattAuf(() => blattForm("Tag dazu", `<label class="feld"><span>Welcher Tag?</span><input type="date" id="tbNeuerTag" value="${a.length ? tagPlus(a[a.length - 1].tag, 1) : r.hatDatum && ersterTag(r) <= h ? (h <= letzterTag(r) ? h : ersterTag(r)) : h}"></label><div>${knopf("tbTagAnlegen", "Weiter", { klasse: "haupt" })}</div>`)); },
  tbTagAnlegen() { const t = $("#tbNeuerTag").value; if (!tagGueltig(t)) return melden("Wähle zuerst ein Datum."); aktionen.tbTagAuf(t); },
  tbTagAuf(t) { const r = hier(), b = tagebuch(r); tbTag = t; if (!b.tage[t]) b.tage[t] = { titel: "", text: "", notiz: "", ort: "" }; blattAuf(() => tagBlatt(hier())); },
  tbTagLeeren() { sicherFragen("Texte dieses Tages löschen?", "Überschrift, Text, Ort und Stichworte verschwinden. Die Fotos bleiben.", "Löschen", () => { const r = hier(); delete tagebuch(r).tage[tbTag]; fertigAendern(r); }); },
  tbFoto(id) { if (!id) return; tbFotoId = id; const oben = blatt.open ? blatt.scrollTop : 0; blattAuf(() => tbFotoBlatt(hier())); blatt.scrollTop = oben; },
  tbTitel() { const r = hier(); r.titelfoto = { eigen: tbFotoId }; blattZu(); fertigAendern(r); melden("Titelbild geändert."); },
  tbFotoWeg() { const id = tbFotoId; sicherFragen("Foto entfernen?", "Es verschwindet aus dem Tagebuch. Das Original in deiner Mediathek bleibt.", "Entfernen", () => { const r = hier(), t = tagebuch(r); t.fotos = t.fotos.filter(f => f.id !== id); fertigAendern(r); }); },
  tbRoute() {
    const r = hier(), g = gereisteRoute(r);
    if (!g || !g.stationen.length) return melden("Dafür brauchen die Fotos Datum und Ort.");
    const text = g.stationen.map(s => `${s.name}, ${naechteText(s.naechte)}`).join("; ");
    if (!r.stationen.length) { routeEintragen(r, g); sichern(r); gehe(`reise/${r.id}/route`); return; }
    sicherFragen("Gereiste Route übernehmen?", `${text}. Deine bisherige Planung bleibt als eigene Variante erhalten.`, "Übernehmen", () => {
      const plan = varianteSaeubern(klon(r)); plan.id = neueId(); plan.variante = freieVariante(r.gruppe); reisen.push(plan);
      routeEintragen(r, g); sichern(r); gehe(`reise/${r.id}/route`); melden(`Dein Plan liegt jetzt als Variante ${buchstabe(plan)} daneben.`);
    });
  },
  tbNehmen() { const r = hier(), t = tagebuch(r); for (const x of gem.ergebnis) t.tage[x.tag] = { ...eintrag(r, x.tag), titel: x.titel, text: x.text }; r.heftTagebuch = true; blattZu(); sichern(r); gehe(`reise/${r.id}/tagebuch`); melden("Steht im Tagebuch."); },
  tbHeft() { const r = hier(); Object.assign(r, { heftTagebuch: true, heftStationen: false, heftWege: false, heftKosten: false, heftVorher: false, heftBuero: false }); if (!r.titelfoto) { const f = nurTagebuch(r).fotos.find(x => x.heft && x.v < 1.1) || nurTagebuch(r).fotos.find(x => x.heft); if (f) r.titelfoto = { eigen: f.id }; } sichern(r); gehe(`reise/${r.id}/magazin`); },
};
/** Eingaben dieser Seite. Liefert true, wenn das Feld hierher gehört. */
function tagebuchWahl(el, r) {
  if (!r) return false;
  const t = () => tagebuch(r), foto = () => t().fotos.find(f => f.id === tbFotoId), aufTag = (f, tag) => { if (f.zeit) f.zeit = tag + f.zeit.slice(10); else f.tag = tag; };
  if (el.id === "tbFotos") { const l = [...el.files]; el.value = ""; if (l.length) fotosEinlesen(r.id, l); return true; }
  if (el.id === "tbAlleTag") { if (!tagGueltig(el.value)) return true; for (const f of auswertung(r).ohneTag) aufTag(t().fotos.find(x => x.id === f.id), el.value); }
  else if (el.id === "tbFotoTag") { const f = foto(); if (!f || !tagGueltig(el.value)) return true; aufTag(f, el.value); }
  else if (el.id === "tbFotoHeft") { const f = foto(); if (f) f.heft = el.checked; }
  else if (el.id === "tbStil") t().stil = el.value;
  else if (el.id === "tbBilder") t().bilder = el.checked;
  else if (el.id === "tbNeu") gem.station = el.checked ? "alle" : "";
  else if (el.id === "tbNeuerTag") return true;
  else return false;
  sichern(r); setTimeout(zeigenWennFrei, 180);
  return true;
}
