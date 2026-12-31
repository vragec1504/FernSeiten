// Fotos: Suche bei Wikimedia Commons (ohne Schlüssel), eigene Fotos und schonendes Laden.
"use strict";

// Feste Bilder der App. Fotograf und Lizenz holt die App beim ersten Laden dazu.
const APP_FOTOS = {
  start: ["198 Granite rock in La Digue Island at sunset Photo by Giles Laurent.jpg", "La Digue, Seychellen", "meer"],
  ziel: ["006 Dune 45 in Sossusvlei at sunrise Photo by Giles Laurent.jpg", "Sossusvlei, Namibia", "wueste"],
  zeit: ["Bali, Rice fields, Rice terraces in East Bali, Indonesia.jpg", "Reisterrassen, Bali", "wald"],
  reisende: ["2016 Prowincja Krabi, Ko Phi Phi Don, Plaża Loh Moo Dee, Łodzie długoogonowe (01).jpg", "Ko Phi Phi Don, Thailand", "meer"],
  budget: ["Alfama, Lisbon (DSC03367).jpg", "Alfama, Lissabon", "stadt"],
  bett: ["Thatched-roof villa in the Maldive Islands.jpg", "Malediven", "meer"],
  unterwegs: ["Milford Sound in Fiordland National Park 01.jpg", "Milford Sound, Neuseeland", "berge"],
  flug: ["Floatplane at Bathala (Maldives).jpg", "Bathala, Malediven", "meer"],
  stil: ["Keel-billed toucan in Costa Rica 01.jpg", "Tukan in Costa Rica", "wald"],
  regeln: ["Kinkaku-ji in November 2016 -02.jpg", "Kinkaku-ji, Kyoto", "wald"],
};
const COMMONS = "https://commons.wikimedia.org/w/api.php";

const ohneHtml = t => { const d = new DOMParser().parseFromString(t || "", "text/html"); return d.body.textContent.replace(/\s+/g, " ").trim(); };

function fotoAusAntwort(seite) {
  const i = seite.imageinfo && seite.imageinfo[0];
  if (!i || i.mime !== "image/jpeg") return null;
  const m = i.extmetadata || {}, w = k => (m[k] ? ohneHtml(String(m[k].value)) : "");
  const foto = fotoLesen({
    url: i.thumburl || i.url, seite: i.descriptionurl, titel: seite.title.replace(/^File:/, "").replace(/\.jpe?g$/i, ""),
    urheber: w("Artist") || "unbekannt", lizenz: w("LicenseShortName"), lizenzUrl: w("LicenseUrl"),
  });
  return foto && { foto, breite: i.width, hoehe: i.height, rang: seite.index || 0 };
}

async function commons(angaben) {
  const q = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", origin: "*", prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata", iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl", iiurlwidth: "1280", ...angaben,
  });
  const a = await fetch(COMMONS + "?" + q);
  if (!a.ok) throw new Error("Commons " + a.status);
  const j = await a.json();
  return ((j.query && j.query.pages) || []).map(fotoAusAntwort).filter(Boolean);
}

/** Sucht erst ausgezeichnete Bilder zum Ort, dann alle. Karten, Wappen und Miniformate fallen raus. */
async function fotosSuchen(begriffe) {
  const gut = ' incategory:"Quality_images|Featured_pictures_on_Wikimedia_Commons"', alle = [];
  const bekannt = new Set();
  for (const begriff of begriffe.filter(Boolean)) {
    for (const zusatz of [gut, " filetype:bitmap filew:>1800"]) {
      const treffer = await commons({ generator: "search", gsrnamespace: "6", gsrlimit: "24", gsrsearch: begriff + zusatz });
      const passend = treffer.filter(t => {
        const v = t.breite / t.hoehe;
        return !bekannt.has(t.foto.url) && t.breite >= 1200 && v > 0.6 && v < 2.3 && !/\b(map|karte|logo|flag|coat of arms|wappen|diagram|stamp|plan|sign|museum|18\d\d|19[0-7]\d)\b/i.test(t.foto.titel);
      });
      passend.sort((a, b) => (a.rang + (a.breite < a.hoehe ? 6 : 0)) - (b.rang + (b.breite < b.hoehe ? 6 : 0)));
      passend.forEach(t => { bekannt.add(t.foto.url); alle.push(t.foto); });
      if (alle.length >= 6) return alle;
    }
  }
  return alle;
}

/** Suchworte für eine Station oder die Titelseite. */
function fotoBegriffe(r, s) {
  if (!s) {
    const land = r.laender[0] ? landNameEn(r.laender[0]) : "";
    return [r.region && land ? `${r.region} ${land}` : "", land && `${land} landscape`, land];
  }
  const o = ortVon(s.ortId), land = landVon(r, s) ? landNameEn(landVon(r, s)) : "";
  const teile = (o ? o.suche : s.ort).split(",").map(t => t.trim()).filter(Boolean);
  return [...teile.reverse().map(t => `${t} ${land}`.trim()), teile[0]];
}

// ---------- Laden: eins nach dem anderen, sonst bremst der Server ----------
const geladen = new Map(); // Adresse -> fertige Bildadresse
const laufend = new Map();
let schlange = Promise.resolve();
let nurAnzeigen = false; // Server gibt die Bilddaten nicht frei: dann direkt anzeigen statt laden.
const warte = ms => new Promise(f => setTimeout(f, ms));

async function bildDatei(url) {
  try { return await bildHolen(url); } catch (f) {
    if (f.status || !navigator.onLine) throw f;
  }
  // Keine Freigabe für die neue Bilderadresse: noch die alte versuchen, sonst nur anzeigen.
  try { return await bildHolen(url.replace("//thumb.wikimedia.org/", "//upload.wikimedia.org/")); } catch (f) {
    if (f.status || !navigator.onLine) throw f;
    nurAnzeigen = true;
    return null;
  }
}
async function bildHolen(url) {
  for (let versuch = 0; ; versuch++) {
    try {
      const a = await fetch(url, { mode: "cors", credentials: "omit" });
      if (!a.ok) throw Object.assign(new Error("Bild " + a.status), { status: a.status });
      return await a.blob();
    } catch (f) {
      if (versuch >= (f.status ? 3 : 1) || f.status === 404 || !navigator.onLine) throw f;
      await warte(f.status === 429 ? 4000 * (versuch + 1) : 1200);
    }
  }
}
function bildAdresse(foto, klein) {
  if (foto.eigen) return klein ? eigenesFoto(foto.eigen + "-k").catch(() => eigenesFoto(foto.eigen)) : eigenesFoto(foto.eigen);
  const url = klein ? foto.url.replace("/1280px-", "/330px-") : foto.url;
  if (geladen.has(url)) return Promise.resolve(geladen.get(url));
  if (!laufend.has(url)) {
    const auftrag = schlange.then(() => (nurAnzeigen ? null : bildDatei(url))).then(b => { const u = b ? URL.createObjectURL(b) : url; geladen.set(url, u); return u; });
    schlange = auftrag.catch(() => {}).then(() => warte(400));
    laufend.set(url, auftrag);
    auftrag.catch(() => {}).then(() => laufend.delete(url));
  }
  return laufend.get(url);
}

/** Füllt alle sichtbaren Bildflächen, deren Foto noch fehlt. */
function bilderFuellen(wurzel) {
  for (const el of wurzel.querySelectorAll("[data-foto]")) {
    const foto = JSON.parse(el.dataset.foto), klein = el.dataset.klein === "1";
    el.removeAttribute("data-foto");
    const zeigen = u => { el.style.backgroundImage = `url("${u}")`; el.classList.add("da"); };
    const fertig = foto.eigen ? (klein && eigeneAdressen.get(foto.eigen + "-k")) || eigeneAdressen.get(foto.eigen) : geladen.get(foto.url) || (klein && geladen.get(foto.url.replace("/1280px-", "/330px-")));
    if (fertig) { el.style.transition = "none"; zeigen(fertig); } else bildAdresse(foto, klein).then(zeigen).catch(() => {});
  }
}

// ---------- Fotos der App selbst ----------
let appFotos = {};
try { appFotos = JSON.parse(localStorage.getItem("fernseiten.appfotos")) || {}; } catch {}
async function appFotosHolen() {
  if (Object.keys(APP_FOTOS).every(k => appFotos[k] && appFotos[k].datei === APP_FOTOS[k][0])) return false;
  const seiten = await commons({ titles: Object.values(APP_FOTOS).map(f => "File:" + f[0]).join("|") });
  const nachTitel = Object.fromEntries(seiten.map(s => [s.foto.titel, s.foto]));
  for (const k in APP_FOTOS) {
    const f = nachTitel[APP_FOTOS[k][0].replace(/\.jpg$/, "")];
    if (f) appFotos[k] = { ...f, datei: APP_FOTOS[k][0] };
  }
  try { localStorage.setItem("fernseiten.appfotos", JSON.stringify(appFotos)); } catch {}
  return true;
}
const appFoto = k => (appFotos[k] ? fotoLesen(appFotos[k]) : null);

// ---------- Eigene Fotos, nur auf diesem Gerät ----------
const eigeneAdressen = new Map();
const speicherbank = () => new Promise((ok, nein) => {
  const a = indexedDB.open("fernseiten", 1);
  a.onupgradeneeded = () => a.result.createObjectStore("fotos");
  a.onsuccess = () => ok(a.result);
  a.onerror = () => nein(a.error);
});
async function bank(art, tun) {
  const db = await speicherbank();
  try {
    return await new Promise((ok, nein) => {
      const t = db.transaction("fotos", art), a = tun(t.objectStore("fotos"));
      t.oncomplete = () => ok(a.result);
      t.onerror = t.onabort = () => nein(t.error);
    });
  } finally { db.close(); }
}
async function eigenesFoto(id) {
  if (eigeneAdressen.has(id)) return eigeneAdressen.get(id);
  const daten = await bank("readonly", s => s.get(id));
  if (!daten) throw new Error("Foto fehlt");
  const u = URL.createObjectURL(new Blob([daten], { type: "image/jpeg" }));
  eigeneAdressen.set(id, u);
  return u;
}
/** Verkleinert ein Foto aus der Mediathek und legt es ab. */
async function eigenesSichern(datei) {
  const u = URL.createObjectURL(datei);
  try {
    const bild = new Image();
    bild.src = u;
    await bild.decode();
    const f = Math.min(1, 1800 / Math.max(bild.naturalWidth, bild.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(bild.naturalWidth * f); c.height = Math.round(bild.naturalHeight * f);
    c.getContext("2d").drawImage(bild, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, "image/jpeg", 0.86));
    const id = neueId(), puffer = await blob.arrayBuffer();
    await bank("readwrite", s => s.put(puffer, id));
    return { eigen: id };
  } finally { URL.revokeObjectURL(u); }
}
/** Löscht eigene Fotos, die keine Reise mehr verwendet. */
async function eigeneAufraeumen(reisen) {
  const gebraucht = new Set(reisen.flatMap(r => [r.titelfoto, ...r.stationen.map(s => s.foto)]).filter(f => f && f.eigen).map(f => f.eigen).concat(reisen.flatMap(r => (r.tagebuch ? r.tagebuch.fotos.map(x => x.id) : []))).flatMap(id => [id, id + "-k"]));
  const alle = await bank("readonly", s => s.getAllKeys());
  for (const id of alle) if (!gebraucht.has(id)) await bank("readwrite", s => s.delete(id));
}

const motivVon = (r, s) => {
  const o = s && ortVon(s.ortId), i = o ? o.interessen : r.interessen;
  for (const [k, m] of [["strand", "meer"], ["schnorcheln", "meer"], ["staedte", "stadt"], ["wandern", "berge"]]) if (i.includes(k)) return m;
  return ["NA", "AE", "OM", "EG", "MA", "JO"].includes(s ? landVon(r, s) : r.laender[0]) ? "wueste" : "wald";
};
const fotoZeile = f => (f && !f.eigen ? `${f.urheber}${f.lizenz ? ", " + f.lizenz : ""}` : "");
