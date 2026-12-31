// Rechnen und Regeln der App. Keine Oberfläche, kein Netz.
"use strict";

const WAHL = {
  unterkunft: { hotel: "Hotel", boutique: "Boutique-Hotel", resort: "Resort", lodge: "Lodge", pension: "Pension, B&B", ferienwohnung: "Ferienwohnung", camper: "Camper, Zelt", schiff: "Schiff, Boot" },
  standard: { einfach: "einfach und sauber", gehoben: "gehoben", luxus: "Luxus", gemischt: "gemischt mit Highlights" },
  verpflegung: { egal: "egal", selbst: "Selbstversorger", fruehstueck: "Frühstück", halb: "Halbpension", voll: "Vollpension, All-inclusive" },
  anreiseMit: { flug: "Flug", auto: "Eigenes Auto", bahn: "Bahn" },
  bahnKlasse: { zweite: "2. Klasse", erste: "1. Klasse" },
  unterwegs: { eigenes: "Eigenes Auto", mietwagen: "Mietwagen, ganze Reise", teilweise: "Mietwagen, zeitweise", fahrer: "Fahrer oder Guide", oeffentlich: "Bus, Bahn, Fähre", offen: "noch offen" },
  andereSeite: { ok: "kein Problem", ungern: "nur wenn nötig", nein: "ausgeschlossen" },
  umstiege: { einer: "nonstop, höchstens ein Stopp", direkt: "nur nonstop", egal: "Stopps egal" },
  flugklasse: { economy: "Economy", beinfreiheit: "Economy mit Beinfreiheit", premium: "Premium Economy", business: "Business" },
  tempo: { entspannt: "entspannt, wenige Orte", ausgewogen: "ausgewogen", aktiv: "viel sehen" },
  interessen: { strand: "Strand", natur: "Natur", wandern: "Wandern", tiere: "Tiere", kultur: "Kultur", staedte: "Städte", kulinarik: "Essen, Märkte", schnorcheln: "Schnorcheln", fotografie: "Fotografie", wellness: "Wellness" },
  regeln: { strandnah: "Unterkunft strandnah", klimaanlage: "Klimaanlage", wlan: "Gutes WLAN", keineEineNacht: "Keine Einzelnächte", keinNachtflug: "Kein Nachtflug", keinGolf: "Kein Umstieg am Golf", barrierearm: "Barrierearm", familie: "Familienfreundlich", hund: "Hund reist mit" },
  budgetArt: { gesamt: "alle zusammen", person: "pro Person" },
  waehrung: { EUR: "Euro", CHF: "Franken", USD: "Dollar", GBP: "Pfund" },
  weiter: { offen: "noch offen", eigenes: "Eigenes Auto", mietwagen: "Mietwagen", fahrer: "Fahrer oder Guide", flug: "Flug", faehre: "Fähre, Boot", oeffentlich: "Bus oder Bahn" },
};
const POSTEN = {
  flug: "Flüge", bett: "Übernachtung", essen: "Essen und Trinken", auto: "Mietwagen", fahrer: "Fahrer oder Guide",
  wege: "Inlandsflüge, Fähren, Bus", erlebnis: "Ausflüge und Eintritte", sonstiges: "Versicherung, Visum, Kleinkram", reserve: "Reserve",
};

// Flughäfen mit Linien- oder Ferienflügen, Stand Ende Dezember 2026. Rostock-Laage fehlt, weil er geschlossen ist.
const FLUGHAEFEN = {
  "West": [["DUS", "Düsseldorf"], ["CGN", "Köln/Bonn"], ["DTM", "Dortmund"], ["NRN", "Weeze"], ["FMO", "Münster/Osnabrück"], ["PAD", "Paderborn/Lippstadt"]],
  "Nord": [["HAM", "Hamburg"], ["HAJ", "Hannover"], ["BRE", "Bremen"], ["LBC", "Lübeck"], ["GWT", "Sylt"], ["HDF", "Heringsdorf, Usedom"]],
  "Ost": [["BER", "Berlin Brandenburg"], ["LEJ", "Leipzig/Halle"], ["DRS", "Dresden"], ["ERF", "Erfurt-Weimar"]],
  "Mitte": [["FRA", "Frankfurt am Main"], ["HHN", "Frankfurt-Hahn"], ["KSF", "Kassel"], ["SCN", "Saarbrücken"]],
  "Süd": [["MUC", "München"], ["STR", "Stuttgart"], ["NUE", "Nürnberg"], ["FKB", "Karlsruhe/Baden-Baden"], ["FMM", "Memmingen"], ["FDH", "Friedrichshafen"]],
  "Nachbarländer": [["AMS", "Amsterdam Schiphol"], ["CDG", "Paris Charles de Gaulle"], ["ORY", "Paris Orly"]],
};
const flughafenText = ([code, name]) => `${name} (${code})`;
const ALLE_FLUGHAEFEN = Object.values(FLUGHAEFEN).flat();
const STANDARD_ABREISE = flughafenText(ALLE_FLUGHAEFEN[0]);

// ---------- Anreise in Europa ----------
// Vom Festland mit dem eigenen Auto erreichbar, teils mit Fähre. Zypern fehlt, dorthin wird geflogen.
const LANDWEG = new Set("AD AL AT BA BE BG CH CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS SE SI SK SM TR VA XK".split(" "));
const OHNE_BAHN = new Set("AD AL IS MT SM XK".split(" "));
const NUR_FAEHRE = new Set("IE IS MT".split(" "));
const SPRIT = 1.95; // Euro je Liter, Mittel aus E10 und Diesel laut ADAC vom 29.12.2026
const BAHN_KM = 0.12; // Euro je Kilometer Luftlinie, 2. Klasse, angelehnt an eine Preisauswertung deutscher Strecken von 2026
const FRANKFURT = { breite: 50.11, laenge: 8.68 };
const mitAuto = r => r.laender.length > 0 && r.laender.every(c => LANDWEG.has(c));
const mitBahn = r => mitAuto(r) && !r.laender.some(c => OHNE_BAHN.has(c));
const anreiseArt = r => ((r.anreiseMit === "auto" && mitAuto(r)) || (r.anreiseMit === "bahn" && mitBahn(r)) ? r.anreiseMit : "flug");
const weitestes = r => Math.max(...r.laender.map(c => landWert(c).km));
const luftlinie = r => { const s = r.stationen.map(lage).find(Boolean); return s ? entfernung(r.start || FRANKFURT, s) : weitestes(r); };
/** Strecke zum Ziel in Straßenkilometern, einfach: eigene Angabe, berechnete Strecke oder Schätzung. */
const autoKm = r => r.anreiseKm || (strecke(r) && strecke(r).hinKm) || Math.max(50, Math.round(luftlinie(r) * 1.3 / 50) * 50);
const rueckKm = r => r.anreiseKm || (strecke(r) && strecke(r).rueckKm) || autoKm(r);
const kmGenau = r => !!r.anreiseKm || (strecke(r) !== null && !strecke(r).ungefaehr);
const anreiseStunden = r => Math.round(!r.anreiseKm && strecke(r) ? strecke(r).hinMin / 60 : autoKm(r) / 90);
const rueckStunden = r => Math.round(!r.anreiseKm && strecke(r) ? strecke(r).rueckMin / 60 : rueckKm(r) / 90);
const kmPreis = r => r.verbrauch / 100 * SPRIT;
const startText = r => (anreiseArt(r) === "flug" ? r.abreiseort : r.start ? r.start.ort : r.startort.trim());
/** Die Anreise in einem Satzstück, für Überblick, Heft und Reiseexperten. */
function anreiseText(r) {
  const art = anreiseArt(r), ab = startText(r) ? ` ab ${startText(r)}` : "";
  if (art === "auto") return `Eigenes Auto${ab}, ${kmGenau(r) ? "" : "ca. "}${zahl(autoKm(r))} km einfach${r.hinNaechte || r.rueckNaechte ? `, Zwischenübernachtungen: hin ${r.hinNaechte}, zurück ${r.rueckNaechte}` : ""}`;
  if (art === "bahn") return `Bahn${ab}, ${WAHL.bahnKlasse[r.bahnKlasse]}, ${umstiegText(r)}`;
  return `Flug${ab}, ${WAHL.flugklasse[r.flugklasse]}, ${umstiegText(r)}`;
}
/** Räumt auf, was zur gewählten Anreise nicht passt. */
function anreiseAufraeumen(r) {
  if (r.laender.length) r.anreiseMit = anreiseArt(r);
  if (r.anreiseMit === "auto") return;
  if (r.unterwegs === "eigenes") r.unterwegs = "offen";
  for (const s of r.stationen) if (s.weiter === "eigenes") s.weiter = "offen";
}
/** Übliche Nächte unterwegs: Fernflug über Nacht, langer Autoweg mit Zwischenstopp. */
function anreiseNaechte(r) {
  const art = anreiseArt(r), n = !mitAuto(r) ? 1 : art === "auto" ? Math.min(2, Math.max(0, Math.ceil(anreiseStunden(r) / 10) - 1)) : art === "bahn" && luftlinie(r) > 1200 ? 1 : 0;
  if (r.hinNaechte === n && r.rueckNaechte === n) return;
  if (!r.stationen.length) return fluegeSetzen(r, n, n);
  // Steht schon eine Route, bleiben die Nächte vor Ort, und die Reise wird länger oder kürzer.
  const start = abfahrt(r);
  r.hinNaechte = n; r.rueckNaechte = n;
  if (r.mitAnreise) r.ankunft = tagPlus(start, n);
}
function anreiseWaehlen(r, art) {
  r.anreiseMit = art;
  if (art !== "flug" && !r.start) r.start = standardStart();
  anreiseAufraeumen(r);
  if (art === "auto") {
    if (["offen", "mietwagen", "teilweise"].includes(r.unterwegs)) r.unterwegs = "eigenes";
    for (const s of r.stationen) if (s.weiter === "mietwagen") s.weiter = "eigenes";
  }
  anreiseNaechte(r);
}
/** Welche Kacheln einer Gruppe zur Reise passen. */
const passendeWahl = (r, gruppe) => Object.entries(WAHL[gruppe]).filter(([k]) => (gruppe === "anreiseMit" ? k !== "bahn" || mitBahn(r) : (gruppe === "unterwegs" || gruppe === "weiter") && k === "eigenes" ? anreiseArt(r) === "auto" : true)).map(([k, t]) => [k, gruppe === "umstiege" ? umstiegText({ ...r, umstiege: k }) : t]);
const postenName = (r, p) => (p === "flug" ? { flug: "Flüge", auto: "Anreise mit dem Auto", bahn: "Anreise mit der Bahn" }[anreiseArt(r)] : p === "auto" && eigenesVorOrt(r) ? "Auto vor Ort" : POSTEN[p]);

// ---------- Grundlagen ----------
const neueId = () => (crypto.randomUUID ? crypto.randomUUID() : "id-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
const zahl = n => new Intl.NumberFormat("de-DE").format(n);
const geld = (n, w = "EUR") => new Intl.NumberFormat("de-DE", { style: "currency", currency: w, maximumFractionDigits: 0 }).format(n);
const mehr = (n, eins, viele) => `${zahl(n)} ${n === 1 ? eins : viele}`;
const naechteText = n => mehr(n, "Nacht", "Nächte");

const laenderNamen = new Intl.DisplayNames(["de"], { type: "region" });
const laenderNamenEn = new Intl.DisplayNames(["en"], { type: "region" });
const landName = c => { try { return laenderNamen.of(c); } catch { return c; } };
const landNameEn = c => { try { return laenderNamenEn.of(c); } catch { return c; } };
const LAENDER = Object.keys(RICHTWERTE).map(c => ({ code: c, name: landName(c) })).sort((a, b) => a.name.localeCompare(b.name, "de"));
const flach = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const kontinentVon = code => KONTINENTE.find(k => k.codes.has(code));
/** Ohne Suchwort alle Länder des Kontinents. Mit Suchwort zuerst dort, sonst weltweit. */
function laenderImKontinent(id, text) {
  const treffer = laenderSuche(text), hier = l => !id || kontinentVon(l.code).id === id;
  const alle = treffer.filter(l => !vollWarnung(l.code)), dort = alle.filter(hier);
  // Ausgeblendete Länder nennt die Liste beim Namen, damit niemand vergeblich sucht.
  const weg = treffer.filter(l => vollWarnung(l.code) && (text.trim() ? text.trim().length >= 3 : hier(l)));
  return { liste: dort.length ? dort : alle, weltweit: !id || !dort.length, weg };
}
function laenderSuche(text) {
  const w = flach(text.trim());
  if (!w) return LAENDER;
  const ueber = new Set(w.length >= 3 ? Object.entries(SUCHWOERTER).filter(([k]) => flach(k).startsWith(w)).map(e => e[1]) : []);
  return LAENDER.filter(l => ueber.has(l.code) || flach(l.name).includes(w));
}

// Tage als Text "2027-02-13", gerechnet ohne Uhrzeit und Zeitzone.
const tagPlus = (tag, n) => { const d = new Date(tag + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const heute = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); };
const datum = (tag, jahr) => new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short", ...(jahr ? { year: "numeric" } : {}), timeZone: "UTC" }).format(new Date(tag + "T00:00:00Z"));
const monat = tag => new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(tag + "T00:00:00Z"));

// ---------- Reise ----------
const LEERE_REISE = {
  name: "", variante: 0, schritt: 0, fertig: false, abreiseort: STANDARD_ABREISE, laender: [], region: "",
  anreiseMit: "flug", startort: "", start: null, strecke: null, anreiseKm: null, anreiseMaut: null, verbrauch: 7, bahnKlasse: "zweite",
  hatDatum: false, datumGesetzt: false, wunschmonat: null, ankunft: "", flexTage: 0, naechte: 14, mitAnreise: true, hinNaechte: 1, rueckNaechte: 1,
  reisende: [{ name: "", alter: null }, { name: "", alter: null }],
  budget: null, budgetArt: "gesamt", budgetMitFlug: true, waehrung: "EUR",
  unterkuenfte: [], standard: "gehoben", verpflegung: "egal", maxProNacht: null,
  unterwegs: "offen", andereSeite: "ok", automatik: false, maxFahrstunden: 4,
  umstiege: "einer", flugklasse: "economy", tempo: "ausgewogen", interessen: [], regeln: [], eigeneRegeln: [],
  stationen: [], eigeneBetraege: {}, bezahlt: [],
  titelfoto: null, heftFuer: "", vorwort: "", heftKosten: true, heftBuero: true, heftBudget: true, heftVorher: true, heftWege: true, heftTagebuch: true, heftStationen: true, verbindungen: null, tagebuch: null,
  packFertig: [], packWeg: [], packEigene: [],
  status: "", regelStufen: {}, tacheles: null, buchungen: {}, buchEigene: [], kasseRahmen: null, kasseKurs: null, ausgaben: [],
};
const LEERE_STATION = {
  ort: "", ortId: "", land: "", naechte: 2, unterkunft: "", haeuser: [], planb: [], notiz: "", kosten: null, bezahlt: false,
  foto: null, heftText: "", tipps: [], weiter: "offen", halbeStunden: 0, geschaetzt: false, breite: null, laenge: null,
};
const klon = x => JSON.parse(JSON.stringify(x));

function neueReise() {
  const id = neueId();
  const r = { ...klon(LEERE_REISE), id, gruppe: id, geaendert: Date.now(), ankunft: tagPlus(heute(), 90) };
  return { ...r, ...standardRegeln(), reisende: standardReisende() || r.reisende };
}

// Die übliche Reisegruppe, auf Wunsch gemerkt. Das Alter wächst mit jedem vollen Jahr seit dem Speichern mit.
const GRUPPE_LAGER = "fernseiten.reisegruppe";
function standardReisende() {
  try {
    const x = JSON.parse(localStorage.getItem(GRUPPE_LAGER));
    if (!x || !Array.isArray(x.reisende) || !x.reisende.length || !/^\d{4}-\d\d-\d\d$/.test(x.stand)) return null;
    const h = heute(), jahre = Math.max(0, +h.slice(0, 4) - +x.stand.slice(0, 4) - (h.slice(5) < x.stand.slice(5) ? 1 : 0));
    return x.reisende.slice(0, 12).map(p => ({ name: typeof p.name === "string" ? p.name.slice(0, 40) : "", alter: Number.isFinite(p.alter) ? Math.min(120, p.alter + jahre) : null }));
  } catch { return null; }
}
function standardReisendeMerken(gruppe) {
  try { gruppe ? localStorage.setItem(GRUPPE_LAGER, JSON.stringify({ stand: heute(), reisende: gruppe.map(p => ({ name: p.name.trim(), alter: p.alter })) })) : localStorage.removeItem(GRUPPE_LAGER); return true; } catch { return false; }
}
const gleicheGruppe = (a, b) => a.length === b.length && a.every((p, i) => p.name.trim() === b[i].name.trim() && p.alter === b[i].alter);
const namenText = gruppe => { const n = gruppe.map(p => p.name.trim()).filter(Boolean); return n.length > 1 ? `${n.slice(0, -1).join(", ")} und ${n[n.length - 1]}` : n[0] || ""; };
const heftName = r => r.heftFuer.trim() || namenText(r.reisende);
/** "2 Personen: Anna (41), Tom" */
function gruppenText(r) {
  const l = r.reisende.map(p => p.name.trim() ? p.name.trim() + (p.alter !== null ? ` (${p.alter})` : "") : p.alter !== null ? `${p.alter} Jahre` : "").filter(Boolean);
  return mehr(personen(r), "Person", "Personen") + (l.length ? `: ${l.join(", ")}` : "");
}

/** Bringt gelesene Daten in Form: Fehlendes bekommt den Startwert, Unbekanntes fliegt raus. */
function reiseLesen(roh) {
  if (!roh || typeof roh !== "object") return null;
  const passend = (muster, wert) => {
    if (wert === undefined) return undefined;
    if (muster === null) return wert;
    if (Array.isArray(muster)) return Array.isArray(wert) ? wert : undefined;
    return typeof wert === typeof muster && wert !== null ? wert : undefined;
  };
  const fuellen = (muster, quelle) => {
    const ziel = klon(muster);
    for (const k in muster) { const w = passend(muster[k], quelle[k]); if (w !== undefined) ziel[k] = klon(w); }
    return ziel;
  };
  const gueltig = (gruppe, wert, sonst) => (wert in WAHL[gruppe] ? wert : sonst);
  const ganz = (w, min, max, sonst) => (Number.isFinite(w) ? Math.min(max, Math.max(min, Math.round(w))) : sonst);
  const betrag = w => (Number.isFinite(w) && w >= 0 ? Math.round(w) : null);
  const text = w => (typeof w === "string" ? w : "");

  const r = fuellen(LEERE_REISE, roh);
  const kennung = w => (typeof w === "string" && /^[\w-]{1,60}$/.test(w) ? w : "");
  r.id = kennung(roh.id) || neueId();
  r.gruppe = kennung(roh.gruppe) || r.id;
  r.geaendert = Number.isFinite(roh.geaendert) ? roh.geaendert : Date.now();
  // Früher frei getippte Orte wie "Düsseldorf" dem Flughafen zuordnen, Leeres bekommt den Standard.
  const start = flach(r.abreiseort.trim()), passt = ALLE_FLUGHAEFEN.filter(f => flach(f[1]) === start || flach(f[0]) === start);
  r.abreiseort = !start ? STANDARD_ABREISE : passt.length === 1 ? flughafenText(passt[0]) : r.abreiseort.trim();
  r.laender = r.laender.filter(c => c in RICHTWERTE);
  for (const k of ["anreiseMit", "bahnKlasse", "standard", "verpflegung", "unterwegs", "andereSeite", "umstiege", "flugklasse", "tempo", "budgetArt", "waehrung"]) r[k] = gueltig(k, r[k], LEERE_REISE[k]);
  // Bis Version 2.1 stand hier ohne eigene Auswahl "egal". Gewünscht ist nonstop, höchstens ein Stopp.
  if (roh.verbindungen === undefined && r.umstiege === "egal") r.umstiege = "einer";
  r.unterkuenfte = r.unterkuenfte.filter(k => k in WAHL.unterkunft);
  r.interessen = r.interessen.filter(k => k in WAHL.interessen);
  r.regeln = r.regeln.filter(k => k in WAHL.regeln);
  Object.assign(r, regelnSaeubern(r));
  r.status = Object.hasOwn(STATUS, r.status) ? r.status : "";
  r.kasseRahmen = betrag(r.kasseRahmen);
  r.kasseKurs = Number.isFinite(r.kasseKurs) && r.kasseKurs > 0 ? r.kasseKurs : null;
  const tag = w => typeof w === "string" && /^\d{4}-\d\d-\d\d$/.test(w) && !isNaN(new Date(w));
  r.ausgaben = r.ausgaben.filter(x => x && Number.isFinite(x.betrag) && x.betrag > 0 && tag(x.tag)).slice(0, 2000).map(x => ({ id: kennung(x.id) || neueId(), betrag: x.betrag, fremd: Number.isFinite(x.fremd) ? x.fremd : null, text: text(x.text).slice(0, 80), art: Object.hasOwn(KASSEN_ART, x.art) ? x.art : "sonst", tag: x.tag }));
  r.buchEigene = r.buchEigene.filter(x => x && kennung(x.id) && text(x.text)).slice(0, 60).map(x => ({ id: x.id, text: x.text.slice(0, 160) }));
  const punkte = r.tacheles && tag(r.tacheles.stand) && Array.isArray(r.tacheles.punkte) ? r.tacheles.punkte.filter(p => p && text(p.titel)).slice(0, 8).map(p => ({ titel: p.titel.slice(0, 120), text: text(p.text).slice(0, 600) })) : [];
  r.tacheles = punkte.length ? { stand: r.tacheles.stand, punkte } : null;
  r.ankunft = /^\d{4}-\d\d-\d\d$/.test(r.ankunft) && !isNaN(new Date(r.ankunft)) ? r.ankunft : tagPlus(heute(), 90);
  r.schritt = ganz(r.schritt, 0, 8, 0);
  r.variante = ganz(r.variante, 0, 25, 0);
  r.naechte = ganz(r.naechte, 1, 180, 14);
  r.hinNaechte = ganz(r.hinNaechte, 0, 2, 1);
  r.rueckNaechte = ganz(r.rueckNaechte, 0, 2, 1);
  r.flexTage = ganz(r.flexTage, 0, 14, 0);
  r.wunschmonat = Number.isInteger(r.wunschmonat) && r.wunschmonat >= 1 && r.wunschmonat <= 12 ? r.wunschmonat : null;
  if (r.hatDatum) r.datumGesetzt = true;
  r.maxFahrstunden = ganz(r.maxFahrstunden, 1, 12, 4);
  r.budget = betrag(r.budget);
  r.maxProNacht = betrag(r.maxProNacht);
  r.anreiseKm = r.anreiseKm ? Math.min(betrag(r.anreiseKm) || 0, 9999) || null : null;
  r.anreiseMaut = betrag(r.anreiseMaut);
  r.verbrauch = ganz(r.verbrauch, 3, 25, 7);
  r.startort = r.startort.slice(0, 80);
  r.start = startLesen(roh.start);
  r.strecke = streckeLesen(roh.strecke);
  r.reisende = r.reisende.slice(0, 12).map(p => ({ name: p && typeof p.name === "string" ? p.name.slice(0, 40) : "", alter: p && Number.isFinite(p.alter) ? ganz(p.alter, 0, 120, null) : null }));
  if (!r.reisende.length) r.reisende = [{ name: "", alter: null }];
  r.eigeneBetraege = Object.fromEntries(Object.entries(r.eigeneBetraege).filter(([k, v]) => k in POSTEN && betrag(v) !== null));
  r.bezahlt = r.bezahlt.filter(k => k in POSTEN);
  for (const k of ["packFertig", "packWeg"]) r[k] = [...new Set(r[k].filter(x => typeof x === "string" && x.length < 61))].slice(0, 300);
  r.packEigene = r.packEigene.filter(x => x && kennung(x.id) && text(x.text)).slice(0, 100).map(x => ({ id: x.id, text: x.text.slice(0, 160) }));
  r.titelfoto = fotoLesen(r.titelfoto);
  r.stationen = r.stationen.slice(0, 30).filter(s => s && typeof s === "object").map(q => {
    const s = fuellen(LEERE_STATION, q);
    s.id = kennung(q.id) || neueId();
    if (s.ortId && !ortVon(s.ortId)) s.ortId = "";
    s.naechte = ganz(s.naechte, 1, 180, 2);
    s.weiter = gueltig("weiter", s.weiter, "offen");
    s.halbeStunden = ganz(s.halbeStunden, 0, 60, 0);
    s.kosten = betrag(s.kosten);
    s.tipps = s.tipps.filter(x => typeof x === "string").slice(0, 6);
    s.breite = Number.isFinite(s.breite) && Math.abs(s.breite) <= 90 ? s.breite : null;
    s.laenge = Number.isFinite(s.laenge) && Math.abs(s.laenge) <= 180 ? s.laenge : null;
    s.foto = fotoLesen(s.foto);
    s.haeuser = s.haeuser.filter(h => h && text(h.name)).slice(0, 2).map(h => ({ name: h.name.slice(0, 100), warum: text(h.warum).slice(0, 240), preis: betrag(h.preis) || null }));
    s.planb = s.planb.filter(b => b && text(b.titel)).slice(0, 6).map(b => ({ titel: b.titel.slice(0, 120), text: text(b.text).slice(0, 700) }));
    return s;
  });
  // Buchungen zu Stationen, die es nicht mehr gibt, fallen weg.
  const da = new Set(r.stationen.map(s => s.id));
  r.tagebuch = tagebuchSaeubern(r.tagebuch);
  r.verbindungen = verbindungenSaeubern(r.verbindungen);
  if (r.verbindungen) r.verbindungen.wege = r.verbindungen.wege.filter(w => w.id === "start" || da.has(w.id));
  r.buchungen = Object.fromEntries(Object.entries(r.buchungen).filter(([k, b]) => /^[\w:-]{1,80}$/.test(k) && b && typeof b === "object" && (!/^(bett|weg):/.test(k) || da.has(k.split(":")[1]))).map(([k, b]) => [k, { ok: b.ok === true, nr: text(b.nr).slice(0, 80), stand: text(b.stand).slice(0, 400) }]));
  anreiseAufraeumen(r);
  return r;
}

/** Fotos dürfen nur von Wikimedia kommen oder aus dem eigenen Bestand. */
function fotoLesen(f) {
  if (!f || typeof f !== "object") return null;
  if (typeof f.eigen === "string") return /^[\w-]{1,60}$/.test(f.eigen) ? { eigen: f.eigen } : null;
  const sicher = u => { try { const x = new URL(u); return x.protocol === "https:" && /(^|\.)wikimedia\.org$/.test(x.hostname) ? x.href : ""; } catch { return ""; } };
  const lizenz = u => { try { const x = new URL(u); return x.protocol === "https:" || x.protocol === "http:" ? x.href : ""; } catch { return ""; } };
  if (!sicher(f.url)) return null;
  const t = w => (typeof w === "string" ? w.slice(0, 200) : "");
  return { url: sicher(f.url), seite: sicher(f.seite), titel: t(f.titel), urheber: t(f.urheber), lizenz: t(f.lizenz), lizenzUrl: lizenz(f.lizenzUrl) };
}

const buchstabe = r => "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[r.variante] || String(r.variante + 1);
const reisetage = r => r.naechte + r.hinNaechte + r.rueckNaechte + 1;
const minReisetage = r => r.hinNaechte + r.rueckNaechte + 2;
const reisetageSetzen = (r, t) => { r.naechte = Math.max(1, t - 1 - r.hinNaechte - r.rueckNaechte); };
const abfahrt = r => tagPlus(r.ankunft, -r.hinNaechte);
const abreiseVorOrt = r => tagPlus(r.ankunft, r.naechte);
const heimkehr = r => tagPlus(abreiseVorOrt(r), r.rueckNaechte);

/** Flugnächte ändern: Reisetage und Abreisetag zu Hause bleiben gleich, wenn die Anreise mitzählt. */
function fluegeSetzen(r, hin, rueck) {
  const tage = reisetage(r), start = abfahrt(r);
  r.hinNaechte = hin; r.rueckNaechte = rueck;
  if (r.mitAnreise) { reisetageSetzen(r, tage); r.ankunft = tagPlus(start, hin); }
}

const personen = r => Math.max(r.reisende.length, 1);
const budgetGesamt = r => (r.budget > 0 ? (r.budgetArt === "gesamt" ? r.budget : r.budget * personen(r)) : null);
const verplant = r => r.stationen.reduce((s, x) => s + x.naechte, 0);
const landVon = (r, s) => (r.laender.includes(s.land) ? s.land : r.laender[0] || "");
const anreise = (r, i) => tagPlus(r.ankunft, r.stationen.slice(0, i).reduce((s, x) => s + x.naechte, 0));
const willMieten = r => r.unterwegs === "mietwagen" || r.unterwegs === "teilweise";
const willFahren = r => willMieten(r) || r.unterwegs === "eigenes";
const mietet = (r, s) => s.weiter === "mietwagen" || (s.weiter === "offen" && willMieten(r));
const faehrtEigen = (r, s) => s.weiter === "eigenes" || (s.weiter === "offen" && r.unterwegs === "eigenes");
const faehrtSelbst = (r, s) => mietet(r, s) || faehrtEigen(r, s);
const jemandMietet = r => (r.stationen.length ? r.stationen.some(s => mietet(r, s)) : willMieten(r));
const eigenesVorOrt = r => (r.stationen.length ? r.stationen.some(s => faehrtEigen(r, s)) : r.unterwegs === "eigenes");
const jemandFaehrt = r => (r.stationen.length ? r.stationen.some(s => faehrtSelbst(r, s)) : willFahren(r));
const fahrLaender = r => (r.stationen.length ? [...new Set(r.stationen.filter(s => faehrtSelbst(r, s)).map(s => landVon(r, s)).filter(Boolean))] : willFahren(r) ? r.laender : []);
const reiseTitel = r => r.name.trim() || r.laender.map(landName).join(" und ") || "Neue Reise";
const dauerText = r => (r.mitAnreise ? mehr(reisetage(r), "Reisetag", "Reisetage") : naechteText(r.naechte));
const zeitraumText = (r, kurz) => (!r.hatDatum ? offenerTermin(r, kurz) : r.mitAnreise ? `${datum(abfahrt(r))} bis ${datum(heimkehr(r), true)}` : `${datum(r.ankunft)} bis ${datum(abreiseVorOrt(r), true)}`);
const stundenText = halbe => `${zahl(halbe / 2)} Std.`;
const ortText = s => s.ort.trim() || "Ort noch offen";

// ---------- Orte und Route ----------
const ORT_NACH_ID = Object.fromEntries(ORTE.map(o => [o.id, o]));
const ortVon = id => ORT_NACH_ID[id] || null;
const lage = s => { const o = ortVon(s.ortId); return o ? { breite: o.breite, laenge: o.laenge } : s.breite !== null && s.laenge !== null ? { breite: s.breite, laenge: s.laenge } : null; };

function entfernung(a, b) {
  const g = Math.PI / 180, s1 = Math.sin((b.breite - a.breite) * g / 2), s2 = Math.sin((b.laenge - a.laenge) * g / 2);
  return 12742 * Math.asin(Math.min(1, Math.sqrt(s1 * s1 + Math.cos(a.breite * g) * Math.cos(b.breite * g) * s2 * s2)));
}

/** Grobe Fahrzeit in halben Stunden. Null, wenn keine Straße dorthin führt. */
function fahrzeit(a, b) {
  const paar = [a.id, b.id].sort().join("+");
  if (UMWEGE[paar]) return UMWEGE[paar];
  if (a.land !== b.land || a.gebiet !== b.gebiet || !TEMPO[a.land]) return null;
  return Math.max(1, Math.round(entfernung(a, b) * 1.35 / TEMPO[a.land] * 2));
}

/** Orte für eine Station, die besten zuerst: Interessen, Regeln, Fahrzeit und was schon auf der Route liegt. */
function vorschlaege(r, stelle) {
  const station = r.stationen[stelle], davor = r.stationen[stelle - 1];
  const belegt = new Set(r.stationen.filter((_, i) => i !== stelle).map(s => s.ortId).filter(Boolean));
  const rest = r.naechte - verplant(r) + station.naechte;
  return ORTE.filter(o => o.land === landVon(r, station))
    .filter(o => !belegt.has(o.id) || (o.tor && stelle >= 2 && rest <= 2 && o.id !== (davor && davor.ortId)))
    .map(ort => {
      const treffer = r.interessen.filter(i => ort.interessen.includes(i));
      let punkte = treffer.length * 3, halbe = null;
      if (r.regeln.includes("strandnah") && ort.interessen.includes("strand")) punkte += 2;
      if (stelle === 0 && ort.tor) punkte += 12;
      if (stelle >= 2 && rest <= 2 && ort.tor) punkte += 9;
      const start = davor && ortVon(davor.ortId);
      if (start) {
        halbe = fahrzeit(start, ort);
        if (halbe !== null) {
          punkte -= halbe * 0.4;
          if (faehrtSelbst(r, davor) && halbe > r.maxFahrstunden * 2) punkte -= 4;
        } else if (start.land === ort.land) punkte -= 4;
      }
      return { ort, treffer, halbe, punkte };
    })
    .sort((a, b) => b.punkte - a.punkte);
}

function stationAnlegen(r) {
  const letzte = r.stationen[r.stationen.length - 1];
  if (letzte) dauerLoeschen(letzte);
  const s = { ...klon(LEERE_STATION), id: neueId() };
  s.naechte = Math.min(Math.max(r.naechte - verplant(r), 1), 3);
  s.land = letzte ? landVon(r, letzte) : r.laender[0] || "";
  s.weiter = ["eigenes", "mietwagen", "fahrer", "oeffentlich"].includes(r.unterwegs) ? r.unterwegs : "offen";
  r.stationen.push(s);
  return s;
}
const dauerLoeschen = s => { if (s) { s.halbeStunden = 0; s.geschaetzt = false; } };

function stationLoeschen(r, i) {
  r.stationen.splice(i, 1);
  dauerLoeschen(r.stationen[i - 1]);
  etappenSchaetzen(r);
}
function stationTauschen(r, i, j) {
  if (!r.stationen[i] || !r.stationen[j]) return;
  [r.stationen[i], r.stationen[j]] = [r.stationen[j], r.stationen[i]];
  for (let k = Math.min(i, j) - 1; k <= Math.max(i, j); k++) dauerLoeschen(r.stationen[k]);
  etappenSchaetzen(r);
}

/** Setzt einen Katalogort in die Station und passt die Anfahrt an. */
function ortUebernehmen(r, stelle, ort, naechteLassen) {
  const s = r.stationen[stelle], rest = r.naechte - verplant(r) + s.naechte;
  if (s.ortId !== ort.id) { s.foto = null; s.heftText = ""; s.tipps = []; s.unterkunft = ""; }
  Object.assign(s, { ortId: ort.id, ort: ort.name, land: ort.land, breite: null, laenge: null });
  if (!naechteLassen) s.naechte = Math.min(ort.naechte, Math.max(rest, 1));
  const davor = r.stationen[stelle - 1], start = davor && ortVon(davor.ortId);
  if (start && start.land === ort.land && start.gebiet !== ort.gebiet && !["flug", "faehre"].includes(davor.weiter)) davor.weiter = entfernung(start, ort) < 200 ? "faehre" : "flug";
  etappenSchaetzen(r);
}

/** Füllt fehlende Fahrzeiten mit einer Schätzung. Eigene Eingaben bleiben unberührt. */
function etappenSchaetzen(r) {
  r.stationen.forEach((s, i) => {
    if (s.halbeStunden !== 0 && !s.geschaetzt) return;
    const a = ortVon(s.ortId), n = r.stationen[i + 1], b = n && ortVon(n.ortId);
    const dauer = a && b && ["eigenes", "mietwagen", "fahrer", "offen"].includes(s.weiter) ? fahrzeit(a, b) : null;
    const e = etappeVon(r, i);
    if (e) { s.halbeStunden = Math.min(60, Math.max(1, Math.round(e.min / 30))); s.geschaetzt = true; return; }
    s.halbeStunden = Math.min(dauer || 0, 60);
    s.geschaetzt = dauer !== null;
  });
}

// ---------- Kosten ----------
const KURS = { EUR: 1, USD: 1.07, CHF: 0.925, GBP: 0.837 }; // EZB, Ende Dezember 2026, gerundet
const landWert = c => RICHTWERTE[c] || { essen: 63, bett: 139, km: 5000 };
const zehner = x => Math.round(x / 10) * 10;
const kinder = r => r.reisende.filter(p => p.alter !== null && p.alter < 12).length;
const erwachsene = r => Math.max(personen(r) - kinder(r), 0);
const zimmer = r => Math.max(1, Math.ceil((erwachsene(r) + kinder(r) * 0.5) / 2));
const koepfe = (r, anteil) => erwachsene(r) + kinder(r) * anteil;

function naechteJeLand(r) {
  if (!r.laender.length) return [];
  const liste = r.laender.map(land => ({ land, tage: 0 }));
  for (const s of r.stationen) { const x = liste.find(t => t.land === landVon(r, s)); if (x) x.tage += s.naechte; }
  const offen = Math.max(r.naechte - verplant(r), 0) / liste.length;
  liste.forEach(x => { x.tage += offen; });
  return liste;
}
const summe = (liste, f) => liste.reduce((s, x) => s + f(x), 0);

const bettPreis = (r, land) => {
  const p = landWert(land).bett * { einfach: 0.6, gehoben: 1, luxus: 2.2, gemischt: 1.15 }[r.standard];
  return r.maxProNacht > 0 ? Math.min(p, r.maxProNacht / KURS[r.waehrung]) : p;
};
const essenPreis = (r, land) => landWert(land).essen * { einfach: 0.7, gehoben: 0.9, luxus: 1.4, gemischt: 1 }[r.standard] * { selbst: 0.5, fruehstueck: 0.8, egal: 1, halb: 1, voll: 1 }[r.verpflegung];
const erlebnisPreis = r => ({ einfach: 12, gehoben: 20, luxus: 45, gemischt: 25 })[r.standard] * { entspannt: 0.8, ausgewogen: 1, aktiv: 1.3 }[r.tempo];
const autoPreis = c => (MIETWAGEN[c] || 45) + 25;
const fahrerPreis = c => Math.min(250, Math.max(90, landWert(c).essen / 36 * 90));
function flugPreis(r) {
  if (!r.laender.length) return 0;
  const km = weitestes(r), grund = km < 300 ? 0 : 150 + 0.085 * km;
  if (!grund) return 0;
  return { economy: grund, beinfreiheit: grund + (km > 3000 ? 160 : 50), premium: grund * 1.8, business: grund * 3.3 }[r.flugklasse];
}
/** Eine Station zählt, wenn man so ankommt oder so weiterfährt. */
const tageMit = (r, passt) => r.stationen.filter((s, i) => passt(s) || (i > 0 && passt(r.stationen[i - 1]))).map(s => ({ land: landVon(r, s), tage: s.naechte }));
function autoTage(r) {
  if (r.stationen.length) return tageMit(r, s => mietet(r, s));
  const teil = { mietwagen: 1, teilweise: 0.5 }[r.unterwegs] || 0;
  return teil ? naechteJeLand(r).map(x => ({ land: x.land, tage: x.tage * teil })) : [];
}
const eigenTage = r => (!eigenesVorOrt(r) ? 0 : r.stationen.length ? summe(tageMit(r, s => faehrtEigen(r, s)), x => x.tage) : r.naechte);
const KM_VOR_ORT = 50, KM_AUSFLUG = 30; // Annahme: Kilometer am Tag mit dem eigenen Auto, ohne und mit bekannten Etappen
const kmVorOrt = r => (!eigenTage(r) ? 0 : etappenKm(r) ? etappenKm(r) + KM_AUSFLUG * eigenTage(r) : KM_VOR_ORT * eigenTage(r));
/** An- und Abreise für alle zusammen. */
function anreisePreis(r) {
  const art = anreiseArt(r), wahl = anreiseWahl(r);
  if (wahl && wahl.preis) return wahl.preis * personen(r);
  if (art === "auto") return (autoKm(r) + rueckKm(r)) * kmPreis(r) + (r.anreiseMaut || 0) / KURS[r.waehrung] + (r.hinNaechte + r.rueckNaechte) * bettPreis(r, "DE") * zimmer(r);
  if (art === "bahn") return luftlinie(r) * 2 * BAHN_KM * (r.bahnKlasse === "erste" ? 1.6 : 1) * koepfe(r, 0.5);
  return flugPreis(r) * koepfe(r, 0.8);
}
const fahrerTage = r => (r.stationen.length ? tageMit(r, s => s.weiter === "fahrer") : r.unterwegs === "fahrer" ? naechteJeLand(r) : []);
const wegeVorschlag = r => ["start", ...buchEtappen(r).map(e => e.s.id)].reduce((n, id) => n + (wegKosten(r, id) || 0), 0);
function wegePreis(r) {
  if (!r.stationen.length) return Math.max(r.laender.length - 1, 0) * 150 + (r.unterwegs === "oeffentlich" ? r.naechte / 3 * 25 : 0);
  return r.stationen.reduce((s, x, i) => {
    if (OEFFENTLICH.has(x.weiter) && wegKosten(r, x.id)) return s; // Dafür gibt es einen Vorschlag mit Preis.
    if (x.weiter === "faehre") return s + 45;
    if (x.weiter === "oeffentlich") return s + 25;
    if (x.weiter !== "flug" || i === r.stationen.length - 1) return s; // Der letzte Flug ist der Rückflug.
    const a = lage(x), b = lage(r.stationen[i + 1]);
    return s + (a && b ? 60 + 0.12 * entfernung(a, b) : 150);
  }, 0);
}
function richtwertEuro(r, p) {
  switch (p) {
    case "flug": return anreisePreis(r);
    case "bett": return summe(naechteJeLand(r), x => x.tage * bettPreis(r, x.land)) * zimmer(r);
    case "essen": return summe(naechteJeLand(r), x => x.tage * essenPreis(r, x.land)) * koepfe(r, 0.5);
    case "auto": return summe(autoTage(r), x => x.tage * autoPreis(x.land)) * (r.standard === "luxus" ? 1.6 : 1) + kmVorOrt(r) * kmPreis(r);
    case "fahrer": return summe(fahrerTage(r), x => x.tage * fahrerPreis(x.land));
    case "wege": return wegePreis(r) * koepfe(r, 0.8) + wegeVorschlag(r) * personen(r);
    case "erlebnis": return erlebnisPreis(r) * r.naechte * koepfe(r, 0.6);
    case "sonstiges": return 50 * personen(r);
    default: return 0;
  }
}
const richtwert = (r, p) => (r.laender.length ? zehner(richtwertEuro(r, p) * KURS[r.waehrung]) : 0);
const richtwertBett = (r, s) => zehner(bettPreis(r, landVon(r, s)) * s.naechte * zimmer(r) * KURS[r.waehrung]);

function postenWert(r, p) {
  if (p === "bett" && r.stationen.length) {
    let echt = 0, gezahlt = 0, offen = 0;
    for (const s of r.stationen) {
      if (s.kosten !== null) { echt += s.kosten; if (s.bezahlt) gezahlt += s.kosten; } else offen += richtwertBett(r, s);
    }
    const rest = Math.max(r.naechte - verplant(r), 0);
    if (rest) offen += zehner(richtwert(r, "bett") * rest / Math.max(r.naechte, verplant(r)));
    return { p, betrag: echt + offen, geschaetzt: offen, bezahlt: gezahlt };
  }
  const eigen = r.eigeneBetraege[p];
  if (eigen !== undefined) return { p, betrag: eigen, geschaetzt: 0, bezahlt: r.bezahlt.includes(p) ? eigen : 0 };
  const w = richtwert(r, p);
  return { p, betrag: w, geschaetzt: w, bezahlt: 0 };
}
function kosten(r) {
  const werte = Object.keys(POSTEN).filter(p => p !== "reserve").map(p => postenWert(r, p));
  const eigen = r.eigeneBetraege.reserve, res = eigen !== undefined ? eigen : zehner(summe(werte, x => x.geschaetzt) * 0.08);
  werte.push({ p: "reserve", betrag: res, geschaetzt: eigen !== undefined ? 0 : res, bezahlt: 0 });
  const gesamt = summe(werte, x => x.betrag), geschaetzt = summe(werte, x => x.geschaetzt), rand = Math.round(geschaetzt * 0.2);
  return { werte, gesamt, geschaetzt, bezahlt: summe(werte, x => x.bezahlt), unten: gesamt - rand, oben: gesamt + rand };
}
const anteilBudget = (r, k) => (r.budgetMitFlug ? k.gesamt : k.gesamt - k.werte.find(x => x.p === "flug").betrag);

function begruendung(r, p) {
  const g = e => geld(Math.round(e * KURS[r.waehrung]), r.waehrung), tage = l => summe(l, x => x.tage), nichts = "Nach deiner Route fällt hier nichts an.";
  const n = Math.max(tage(naechteJeLand(r)), 1);
  switch (p) {
    case "flug": if (anreiseWahl(r) && anreiseWahl(r).preis) { const w = anreiseWahl(r); return `Dein ausgesuchter Vorschlag: ${w.titel}, ca. ${g(w.preis)} pro Person hin und zurück, ${w.gefunden ? "gefunden" : "geschätzt"} am ${datum(r.verbindungen.stand, true)}. Trag nach dem Buchen den echten Preis ein.`; }
      if (anreiseArt(r) === "auto") { const z = r.hinNaechte + r.rueckNaechte; return `Richtwert: ${zahl(autoKm(r) + rueckKm(r))} km hin und zurück bei ${r.verbrauch} Litern auf 100 km und ${SPRIT.toFixed(2).replace(".", ",")} € je Liter, das sind ca. ${g((autoKm(r) + rueckKm(r)) * kmPreis(r))} Sprit.${kmGenau(r) ? "" : " Die Strecke ist geschätzt."}${z ? ` Dazu ${z === 1 ? "eine Zwischenübernachtung" : `${z} Zwischenübernachtungen`}.` : ""} ${r.anreiseMaut ? "Maut und Fähre sind nach deiner Angabe drin." : "Maut, Vignetten und Fähre fehlen noch, trag sie bei der Anreise ein."}`; }
      if (anreiseArt(r) === "bahn") return `Richtwert: ca. ${g(anreisePreis(r) / Math.max(koepfe(r, 0.5), 0.5))} pro Erwachsenem hin und zurück, ${WAHL.bahnKlasse[r.bahnKlasse]}. Das ist sehr grob nach Entfernung ${r.start ? "ab deiner Startadresse" : "ab Frankfurt"} gerechnet, Bahnpreise schwanken stark.`;
      return `Richtwert: ca. ${g(flugPreis(r))} pro Erwachsenem hin und zurück, ${WAHL.flugklasse[r.flugklasse]}, geschätzt nach Entfernung ab Frankfurt.`;
    case "bett": return `Richtwert: im Schnitt ca. ${g(richtwertEuro(r, "bett") / zimmer(r) / n)} pro Zimmer und Nacht, ${zimmer(r)} Zimmer. Grundlage sind die amtlichen Auslandspauschalen 2026.`;
    case "essen": return `Richtwert: ca. ${g(richtwertEuro(r, "essen") / Math.max(koepfe(r, 0.5), 0.5) / n)} pro Erwachsenem und Tag. Grundlage sind die amtlichen Auslandspauschalen 2026.`;
    case "auto": { const t = tage(autoTage(r)), e = eigenTage(r), eigen = e ? `Eigenes Auto: ${zahl(Math.round(e))} Tage, ${etappenKm(r) ? `${zahl(etappenKm(r))} km zwischen den Stationen und angenommene ${KM_AUSFLUG} km am Tag für Ausflüge` : `angenommene ${KM_VOR_ORT} km am Tag`}, nur Sprit. Parken und Maut kommen extra.` : ""; return [t ? `Richtwert: ${zahl(Math.round(t))} Tage Mietwagen zu je ca. ${g((richtwertEuro(r, "auto") - kmVorOrt(r) * kmPreis(r)) / t)}, Vollkasko und Sprit eingerechnet.` : "", eigen].filter(Boolean).join(" ") || nichts; }
    case "fahrer": { const t = tage(fahrerTage(r)); return t ? `Richtwert: ${zahl(Math.round(t))} Tage zu je ca. ${g(richtwertEuro(r, "fahrer") / t)}. Das ist eine grobe Annahme, hol dir am besten ein Angebot.` : nichts; }
    case "wege": if (wegeVorschlag(r)) return `Aus den Vorschlägen des Reiseexperten: ca. ${g(wegeVorschlag(r))} pro Person.${wegePreis(r) ? ` Für die übrigen Strecken als Richtwert ca. ${g(wegePreis(r))} pro Erwachsenem.` : ""}`;
      return wegePreis(r) ? `Richtwert: ca. ${g(wegePreis(r))} pro Erwachsenem für alle Strecken der Route.` : nichts;
    case "erlebnis": return `Richtwert: ca. ${g(erlebnisPreis(r))} pro Erwachsenem und Tag, für ${r.naechte} Tage.`;
    case "sonstiges": return `Richtwert: pauschal ${g(50)} pro Person.`;
    default: return "8 Prozent auf alle Richtwerte. Je mehr echte Preise du einträgst, desto kleiner wird sie.";
  }
}

// ---------- Reise-Check ----------
/** art: warnung, tipp oder gut. ziel: Frage, bei der sich der Punkt ändern lässt, oder "route"/"kosten". */
function reiseCheck(r) {
  const l = [], dazu = (art, ziel, text) => l.push({ art, ziel, text });
  if (!r.laender.length) dazu("tipp", "ziel", "Wähle ein Reiseziel, dann prüft die App auch den Links- und Rechtsverkehr.");
  for (const c of r.laender.filter(vollWarnung)) dazu("warnung", "ziel", `Reisewarnung für ${landName(c)}. ${VERSICHERT}`);
  for (const c of r.laender.filter(teilWarnung)) dazu("warnung", "ziel", `Teilreisewarnung für ${landName(c)}: Einzelne Regionen sind betroffen. ${VERSICHERT}`);
  if (r.hatDatum && r.status !== "gemacht" && letzterTag(r) < heute()) dazu("warnung", "zeit", "Der Termin liegt in der Vergangenheit.");
  const schwach = schwacheZeit(r), zeit = besteZeit(r);
  if (schwach) dazu("tipp", "zeit", `${schwach.laender.map(landName).join(" und ")}: ${monateText(schwach.monate)} liegt außerhalb der guten Reisezeit. Besser: ${monateText(schwach.besser)}.`);
  if (zeit && !zeit.monate.length) dazu("tipp", "zeit", `${zeit.laender.map(landName).join(" und ")} haben keine gemeinsame gute Reisezeit. Plane lieber zwei Reisen.`);
  if (anreiseArt(r) === "auto") {
    const std = anreiseStunden(r), proTag = std / (r.hinNaechte + 1), nurFaehre = r.laender.filter(c => NUR_FAEHRE.has(c)).map(landName).join(", ");
    if (proTag > 10) dazu("warnung", "zeit", `Die Anreise ist ${kmGenau(r) ? "" : "ca. "}${zahl(autoKm(r))} km lang, grob ${std} Stunden reine Fahrt. ${r.hinNaechte ? "Plane noch eine Zwischenübernachtung ein." : "Plane eine Zwischenübernachtung ein."}`);
    if (rueckStunden(r) / (r.rueckNaechte + 1) > 10 && proTag <= 10) dazu("warnung", "zeit", `Die Heimreise ist ${kmGenau(r) ? "" : "ca. "}${zahl(rueckKm(r))} km lang, grob ${rueckStunden(r)} Stunden reine Fahrt. Plane dafür eine Zwischenübernachtung ein.`);
    if (!r.start) dazu("tipp", "flug", "Gib deine Startadresse ein, dann rechnet die App die echten Straßenkilometer aus.");
    if (nurFaehre) dazu("tipp", "flug", `Mit dem Auto geht es nur per Fähre nach: ${nurFaehre}. Früh buchen.`);
    if (r.laender.includes("GB")) dazu("tipp", "flug", "Nach Großbritannien geht es mit Fähre oder Eurotunnel. Früh buchen.");
    if (r.anreiseMaut === null && r.eigeneBetraege.flug === undefined && r.laender.some(c => c !== "DE")) dazu("tipp", "flug", "Maut und Vignetten sind noch nicht eingerechnet. Prüfe sie auch für die Länder auf dem Weg, z. B. Österreich oder die Schweiz.");
  }
  if (anreiseArt(r) === "flug" && r.mitAnreise && r.regeln.includes("keinNachtflug") && r.hinNaechte + r.rueckNaechte > 0) dazu("tipp", "zeit", "Du willst keinen Nachtflug, kommst aber nicht am selben Tag an. Prüfe die Flugzeiten.");
  if (r.laender.length > 1 && r.naechte / r.laender.length < 4) dazu("tipp", "zeit", `${r.laender.length} Länder in ${naechteText(r.naechte)} sind sportlich. Plane mehr Zeit oder weniger Länder ein.`);

  const fahrt = fahrLaender(r), links = fahrt.filter(c => LINKSVERKEHR.has(c)), namen = links.map(landName).join(", ");
  if (fahrt.length && !links.length) dazu("gut", "unterwegs", "Du fährst auf der gewohnten Straßenseite.");
  if (links.length) {
    if (r.andereSeite === "nein") dazu("warnung", "unterwegs", `Linksverkehr in: ${namen}. Das hast du ausgeschlossen. Nimm dort einen Fahrer oder Guide, oder wähle ein anderes Ziel.`);
    else if (r.andereSeite === "ungern") dazu("tipp", "unterwegs", `Linksverkehr in: ${namen}. Prüfe, ob ein Fahrer für einzelne Strecken reicht.`);
    else dazu("tipp", "unterwegs", `Linksverkehr in: ${namen}. Plane den ersten Fahrtag kurz.`);
    if (links.length < fahrt.length) dazu("tipp", "unterwegs", `Unterwegs wechselt die Straßenseite.${jemandMietet(r) ? " Kläre auch, ob der Mietwagen über die Grenze darf." : ""}`);
  }
  const alter = r.reisende.map(p => p.alter).filter(a => a !== null), gross = alter.filter(a => a >= 18);
  if ((jemandFaehrt(r) || anreiseArt(r) === "auto") && alter.length === r.reisende.length) {
    if (!gross.length) dazu("warnung", "reisende", "Auto gewählt, aber niemand ist volljährig.");
    else if (!jemandMietet(r)) {}
    else if (gross.every(a => a < 25)) dazu("tipp", "reisende", "Alle Fahrer sind unter 25. Viele Vermieter verlangen dann einen Aufpreis.");
    else if (gross.every(a => a >= 70)) dazu("tipp", "reisende", "Einige Vermieter haben ein Höchstalter für Fahrer. Vor dem Buchen nachfragen.");
  }
  if ((jemandMietet(r) || r.unterwegs === "fahrer" || r.stationen.some(s => s.weiter === "fahrer")) && alter.some(a => a < 12)) dazu("tipp", "reisende", "Kindersitz beim Auto gleich mitbestellen.");

  if (r.stationen.length) {
    const rest = r.naechte - verplant(r);
    if (rest > 0) dazu("tipp", "route", `${naechteText(rest)} ${rest === 1 ? "ist" : "sind"} noch nicht verplant.`);
    else if (rest < 0) dazu("warnung", "route", `Die Route ist ${naechteText(-rest)} länger als deine Reise.`);
    else dazu("gut", "route", "Alle Nächte sind verplant.");
    for (const s of r.stationen) if (faehrtSelbst(r, s) && s.halbeStunden > r.maxFahrstunden * 2) dazu("warnung", "route", `Ab ${ortText(s)} sitzt du ${s.geschaetzt ? "ca. " : ""}${stundenText(s.halbeStunden)} am Steuer, dein Limit sind ${stundenText(r.maxFahrstunden * 2)} Plane einen Zwischenstopp oder flieg die Strecke.`);
    const kurz = r.stationen.filter(s => s.naechte === 1);
    if (r.regeln.includes("keineEineNacht") && kurz.length) dazu(stufeVon(r, "k:keineEineNacht") === "wunsch" ? "tipp" : "warnung", "route", `Nur eine Nacht in: ${kurz.map(ortText).join(", ")}. Du wolltest keine Einzelnächte.`);
    else if (r.tempo === "entspannt" && r.stationen.length > 1 && verplant(r) / r.stationen.length < 3) dazu("tipp", "route", "Du willst es entspannt, bleibst aber im Schnitt keine drei Nächte pro Ort.");
    const fehlt = r.laender.filter(c => !r.stationen.some(s => landVon(r, s) === c));
    if (fehlt.length) dazu("tipp", "route", `Noch keine Station in: ${fehlt.map(landName).join(", ")}.`);
  }
  if (r.laender.length && anreiseArt(r) === "flug" && r.hatDatum && ersterTag(r) >= heute() && !(r.buchungen.flug && r.buchungen.flug.ok)) {
    if (!r.verbindungen) dazu("tipp", "verbindungen", "Der Termin steht. Lass dir jetzt Flüge mit Preisen vorschlagen.");
    else if (r.verbindungen.basis !== verbindungsBasis(r)) dazu("warnung", "verbindungen", "Die Flugvorschläge passen nicht mehr zu deinen Angaben. Lass sie neu suchen.");
    else if (!anreiseWahl(r) && r.verbindungen.anreise.length) dazu("tipp", "verbindungen", "Du hast noch keinen Flug ausgesucht.");
  }
  if (anreiseArt(r) === "flug" && anreiseWahl(r) && anreiseWahl(r).stopps.length > 1) dazu("warnung", "verbindungen", `Dein ausgesuchter Flug hat ${anreiseWahl(r).stopps.length} Stopps.`);
  if (r.hatDatum && r.laender.some(c => !EU.has(c))) {
    const tage = Math.round((new Date(abfahrt(r)) - new Date(heute())) / 864e5);
    if (tage >= 0 && tage < 30) dazu("warnung", "vorher", "Die Reise beginnt in weniger als 30 Tagen. Kläre die Impfungen sofort, auch kurz vorher lohnt sich die Beratung noch.");
    else if (tage >= 30 && tage <= 100) dazu("tipp", "vorher", "Mach jetzt einen Termin zur Impfberatung. Manche Impfungen brauchen mehrere Wochen.");
  }
  const b = budgetGesamt(r);
  if (b && r.laender.length) {
    const k = kosten(r), s = anteilBudget(r, k), diff = geld(Math.abs(b - s), r.waehrung);
    if (s - (k.gesamt - k.unten) > b) dazu("warnung", "kosten", `Die Reise liegt voraussichtlich ${diff} über deinem Budget.`);
    else if (s > b) dazu("tipp", "kosten", `Es wird knapp: grob gerechnet ${diff} über deinem Budget.`);
    else dazu("gut", "kosten", `Grob gerechnet bleiben ${diff} von deinem Budget übrig.`);
  } else if (!b) dazu("tipp", "budget", "Ohne Budget lässt sich nichts gegenrechnen.");
  const rang = { warnung: 0, tipp: 1, gut: 2 };
  return l.sort((x, y) => rang[x.art] - rang[y.art]);
}
